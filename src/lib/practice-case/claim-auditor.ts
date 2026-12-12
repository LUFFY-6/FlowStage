/**
 * Deterministic Claim Auditor, Evidence Matcher & Single-Gap Retake Evaluator
 * Combines rule-based metric/baseline/condition checking with RAG retrieval.
 */

import {
  buildRagDocumentFromPages,
  retrieveRagChunks,
  type RagDocument,
} from "@/lib/algorithms/personal-rag-engine";
import { computeContentHash } from "./demo-cases";
import {
  getRubricVersionForScenario,
  SCENARIO_UI_COPY,
  type Claim,
  type ClaimSupportStatus,
  type JudgeNextAction,
  type PracticeCase,
  type PracticeDocument,
  type PracticeFinding,
  type PracticeScenario,
  type PracticeSlide,
  type PracticeTurn,
  type RetakeComparison,
  type SourceAnchor,
  type TurnDimensionScores,
} from "./types";

const METRIC_RE = /(\d+(?:\.\d+)?)\s*(%|倍|ms|毫秒|秒|s|QPS|TPS|KB|MB|GB|万|人)/i;
const COMPARATIVE_RE = /(降低|提升|提速|快了|缩短|减少|增长|提高|优化了|improved|faster|reduced)\s*\d+(?:\.\d+)?\s*(?:%|倍|x)/i;
const BASELINE_MENTION_RE = /(基线|改进前|优化前|重构前|旧版|对照|原系统|before|baseline|control)/i;
const CONDITION_MENTION_RE = /(并发|样本|容器|4C8G|预热|测试条件|测量条件|环境|节流|构建|数据集|第\s*\d+\s*页|报告|原文|开发模式|生产构建|冷缓存|独立负责|本人|公告|职能|benchmark|paragraph|statement|independently|test conditions)/i;
const HONEST_LIMITATION_RE = /(尚未|还没|未记录|缺少|缺基线|待验证|需要.*对照|暂缺|没做过|未测|不完整|无法确认|还需.*复测|补测|局限|超出权限|not yet|have not|limitation|requires|controlled baseline|need further)/i;
const QUALIFIED_REPORT_RE = /(测试条件|报告第|新版平均耗时|实测|70\s*ms|1\.8\s*秒|420\s*KB|P95|4C8G|200\s*并发|生产构建|冷缓存|独立负责|实验管线|消融|依法依规|分层|paragraph\s*1|benchmark|independently)/i;

export function practiceDocsToRagDocuments(
  docs: PracticeDocument[],
  options?: { excludeDemo?: boolean }
): RagDocument[] {
  return docs
    .filter((d) => !(options?.excludeDemo && d.sourceType === "demo_sample"))
    .map((d) =>
      buildRagDocumentFromPages({
        id: d.docId,
        title: d.title,
        sourceFormat: d.format,
        sourceOrigin: d.sourceType === "demo_sample" ? "demo_sample" : "user_upload",
        updatedAt: d.uploadedAt,
        pages: d.pages.map((p) => ({
          pageNumber: p.pageNumber,
          text: p.heading ? `${p.heading}\n${p.text}` : p.text,
        })),
      })
    );
}

export function buildAnchorsFromDocuments(docs: PracticeDocument[]): SourceAnchor[] {
  const anchors: SourceAnchor[] = [];
  for (const doc of docs) {
    for (const page of doc.pages) {
      const clean = page.text.trim();
      if (!clean) continue;
      anchors.push({
        anchorId: `anc-${doc.docId}-p${page.pageNumber}`,
        docId: doc.docId,
        docTitle: doc.title,
        docVersion: doc.version,
        sourceType: doc.sourceType,
        pageOrSlide: page.pageNumber,
        region: page.heading || `第 ${page.pageNumber} 页`,
        excerpt: clean,
        contentHash: computeContentHash(clean),
        needsConfirmation: page.confirmed === false,
      });
    }
  }
  return anchors;
}

/**
 * Audits slides against uploaded documents to produce prioritized Claims with verifiable SourceAnchors.
 * Demo documents are NEVER used to support a user's own uploaded project.
 */
export function auditSlidesAgainstDocuments(params: {
  slides: PracticeSlide[];
  documents: PracticeDocument[];
  anchors: SourceAnchor[];
  isUserProject: boolean;
  scenario: PracticeScenario;
}): Claim[] {
  const { slides, documents, anchors, isUserProject, scenario } = params;
  const ragDocs = practiceDocsToRagDocuments(documents, {
    excludeDemo: isUserProject,
  });

  const claims: Claim[] = [];

  for (const slide of slides) {
    const candidates = [
      ...(slide.highlightMetric ? [`${slide.title}：${slide.highlightMetric}`] : []),
      ...slide.bullets,
    ];

    const prioritizedBullet =
      candidates.find((b) => COMPARATIVE_RE.test(b)) ||
      candidates.find((b) => METRIC_RE.test(b)) ||
      slide.bullets[0];

    if (!prioritizedBullet || prioritizedBullet.length < 6) continue;

    const metricMatch = prioritizedBullet.match(METRIC_RE);
    const hasComparative = COMPARATIVE_RE.test(prioritizedBullet);
    const hits = retrieveRagChunks(ragDocs, `${slide.title} ${prioritizedBullet}`, 2);

    const matchedAnchors = hits
      .map((h) =>
        anchors.find(
          (a) =>
            a.docId === h.docId &&
            a.pageOrSlide === (h.pageNumber || 1) &&
            !(isUserProject && a.sourceType === "demo_sample")
        )
      )
      .filter((a): a is SourceAnchor => Boolean(a));

    const evidenceText = matchedAnchors.map((a) => a.excerpt).join("\n");
    const missingFields: string[] = [];
    let supportStatus: ClaimSupportStatus = "uncovered";
    let conflictNote: string | undefined;

    if (matchedAnchors.length === 0) {
      supportStatus = "uncovered";
      missingFields.push("对应原文材料依据（当前材料未覆盖该页主张）");
    } else {
      const docHasMetricVal = metricMatch
        ? evidenceText.includes(metricMatch[1])
        : true;
      const docAdmitsMissingBaseline = /(尚未记录|缺少.*基线|未包含.*基线|口径不一致|待补测)/.test(
        evidenceText
      );
      const docHasCondition = CONDITION_MENTION_RE.test(evidenceText);

      if (hasComparative && docAdmitsMissingBaseline) {
        supportStatus = "partial";
        missingFields.push("改进前同条件基线耗时", "降幅比例对照口径");
      } else if (metricMatch && !docHasMetricVal) {
        // Check if document cites a conflicting number with same unit
        const docMetric = evidenceText.match(METRIC_RE);
        if (docMetric && docMetric[2].toLowerCase() === metricMatch[2].toLowerCase()) {
          supportStatus = "conflict";
          conflictNote = `课件写「${metricMatch[0]}」，但原文记录为「${docMetric[0]}」`;
          missingFields.push("确认采用的版本口径或修正冲突数值");
        } else {
          supportStatus = "partial";
          missingFields.push(`数值「${metricMatch[0]}」在原文中的测量出处`);
        }
      } else if (hasComparative && !docHasCondition) {
        supportStatus = "partial";
        missingFields.push("测试环境、样本量与对比基线条件");
      } else {
        supportStatus = "supported";
      }
    }

    const priority: "P0" | "P1" | "P2" =
      supportStatus === "conflict" || (supportStatus === "partial" && hasComparative)
        ? "P0"
        : supportStatus === "uncovered" || supportStatus === "partial"
        ? "P1"
        : "P2";

    const likelyJudgeQuestion =
      supportStatus === "conflict"
        ? `第 ${slide.page} 页的数值与报告原文存在出入（${conflictNote}），请问以哪个口径为准？`
        : supportStatus === "partial" && hasComparative
        ? `你们验证了什么效果？第 ${slide.page} 页提到「${prioritizedBullet.slice(0, 32)}」，基线和测量条件是什么？`
        : supportStatus === "uncovered"
        ? `第 ${slide.page} 页的结论「${prioritizedBullet.slice(0, 28)}」在附带材料里找不到对应出处，能否给出可验证依据？`
        : `关于第 ${slide.page} 页「${slide.title.slice(0, 24)}」，实验边界条件和极端场景下的表现如何？`;

    claims.push({
      claimId: `claim-p${slide.page}-${claims.length + 1}`,
      slidePage: slide.page,
      originalText: prioritizedBullet,
      metricValue: metricMatch?.[1],
      metricUnit: metricMatch?.[2],
      comparisonCondition: matchedAnchors[0]
        ? `已关联《${matchedAnchors[0].docTitle}》第 ${matchedAnchors[0].pageOrSlide} 页`
        : "尚未匹配到支撑原文",
      evidenceIds: matchedAnchors.map((a) => a.anchorId),
      supportStatus,
      missingFields,
      conflictNote,
      likelyJudgeQuestion,
      rubricKey:
        scenario === "defense" ? "evidence_traceability" : "jd_evidence_fit",
      priority,
    });
  }

  // Sort P0 -> P1 -> P2
  const rank = { P0: 0, P1: 1, P2: 2 };
  return claims.sort((a, b) => rank[a.priority] - rank[b.priority] || a.slidePage - b.slidePage);
}

/**
 * Deterministic Judge Branch Classifier & Scoring Engine
 * Used both as server-side verification guardrail and offline/local-bank judge engine.
 */
export function evaluateJudgeAnswerDeterministic(params: {
  claim: Claim | null;
  anchors: SourceAnchor[];
  userAnswer: string;
  scenario: PracticeScenario;
  nextClaim?: Claim | null;
}): {
  nextAction: JudgeNextAction;
  reasonCode: string;
  businessSummary: string;
  followUpQuestion: string;
  scores: TurnDimensionScores;
  missingFields: string[];
  recommendedRewrite: string;
  validEvidenceIds: string[];
} {
  const { claim, anchors, userAnswer, scenario, nextClaim } = params;
  const answer = userAnswer.trim();
  const evidenceText = anchors.map((a) => a.excerpt).join("\n");
  const validEvidenceIds = anchors.map((a) => a.anchorId);
  const uiCopy = SCENARIO_UI_COPY[scenario];
  const isEnglish = Boolean(uiCopy.isEnglish);

  const reportLacksBaseline = /(尚未记录|缺少.*基线|未包含.*基线|口径不一致|待补测|开发模式|缺对照|have not|limitation|controlled baseline)/i.test(
    evidenceText
  );
  const answerMentionsCondition =
    CONDITION_MENTION_RE.test(answer) || QUALIFIED_REPORT_RE.test(answer);
  const answerMentionsBaseline = BASELINE_MENTION_RE.test(answer);
  const answerAdmitsLimitation = HONEST_LIMITATION_RE.test(answer);
  const answerRepeatsUnqualifiedClaim =
    COMPARATIVE_RE.test(answer) && !answerAdmitsLimitation;
  const answerIsVeryShort = answer.replace(/\s+/g, "").length < 14;
  const anchorLabel = anchors[0]
    ? `《${anchors[0].docTitle}》第 ${anchors[0].pageOrSlide} 页`
    : "本场提交材料";

  // English Admissions Mock Interview Branching (abroad)
  if (isEnglish) {
    if (
      answerAdmitsLimitation &&
      !QUALIFIED_REPORT_RE.test(answer) &&
      /(have not|haven't|not run|unverified|no baseline)/i.test(answer)
    ) {
      return {
        nextAction: "record_gap_and_retake",
        reasonCode: "CANDID_UNVERIFIED_RECORD_GAP",
        businessSummary:
          "Candidate candidly acknowledged the missing controlled baseline instead of overclaiming; logged evidence gap for a 60-second statement-grounded retake.",
        followUpQuestion:
          "Thank you for being transparent about the missing baseline. Please rephrase your answer in 60 seconds: state what you personally built and verified, then clearly frame the missing baseline as your next research goal.",
        scores: { evidence: 1, accuracy: 3, expression: answerIsVeryShort ? 2 : 3 },
        missingFields: ["Controlled baseline comparison & explicit personal contribution scope"],
        recommendedRewrite: uiCopy.retakeExampleText,
        validEvidenceIds,
      };
    }

    if (answerMentionsCondition && answerAdmitsLimitation) {
      return {
        nextAction: "switch_topic",
        reasonCode: "QUALIFIED_EVIDENCE_ACCEPTED_SWITCH_TOPIC",
        businessSummary:
          "Verified alignment with Paragraph 1 of the Personal Statement; candidate clearly distinguished personal ownership from unverified cross-domain baselines. Switching to next admissions topic.",
        followUpQuestion:
          "That boundary is very clear and aligns with your Personal Statement. Let's move on: why specifically does our curriculum fit the empirical gap you just described?",
        scores: { evidence: 2, accuracy: 4, expression: 4 },
        missingFields: ["Controlled baseline on external datasets (still pending validation)"],
        recommendedRewrite: answer,
        validEvidenceIds,
      };
    }

    return {
      nextAction: "probe_condition",
      reasonCode: "MISSING_OWNERSHIP_AND_BASELINE",
      businessSummary:
        "Response repeated a headline metric from the Personal Statement without specifying personal ownership, evaluation setup, or baseline limitations.",
      followUpQuestion:
        "You cited a headline improvement from your Personal Statement, but could you specify which part of the pipeline you personally built, what test conditions you used, and whether you ran a controlled baseline?",
      scores: { evidence: 1, accuracy: 1, expression: answerIsVeryShort ? 1 : 2 },
      missingFields: ["Personal ownership boundary", "Evaluation setup & controlled baseline"],
      recommendedRewrite: uiCopy.retakeExampleText,
      validEvidenceIds,
    };
  }

  // Branch 3: User candidly admits unverified / never ran baseline control (without giving measured numbers)
  if (
    answerAdmitsLimitation &&
    !QUALIFIED_REPORT_RE.test(answer) &&
    /(还没做过|没做过对照|没测过|未验证|没有基线|还没测|没在生产构建|没做过实地)/.test(answer)
  ) {
    return {
      nextAction: "record_gap_and_retake",
      reasonCode: "CANDID_UNVERIFIED_RECORD_GAP",
      businessSummary:
        "候选人坦诚说明尚未完成同条件对照，避免了虚假夸大；已记录「基线对照缺口」并转入诚实改述与补证练习。",
      followUpQuestion:
        scenario === "interview"
          ? "感谢你如实说明重构前未在生产构建下测过同口径基线。请按「本人独立完成的改造 + 当前生产环境实测值 + 口径边界与补测计划」重新表述，准备进入 60 秒复练。"
          : scenario === "baoyan"
          ? "感谢你如实说明尚未完成消融对照。请按「本人独立完成模块 + 已有实验记录 + 后续消融验证计划」重新组织回答。"
          : "感谢你如实说明尚未做过对照。请按「当前实际已测到的结果 + 尚未验证的边界 + 下一步同条件补测方案」重新表述一遍，准备进入 60 秒复练。",
      scores: {
        evidence: 1,
        accuracy: 3,
        expression: answerIsVeryShort ? 2 : 3,
      },
      missingFields:
        scenario === "interview"
          ? ["同一生产构建条件下的重构前 LCP 基线", "本人独立贡献与口径边界表述"]
          : scenario === "baoyan"
          ? ["个人贡献边界与消融对照实验依据"]
          : ["改进前同条件基线测量数据", "已验证结果与待补测计划的清晰边界表述"],
      recommendedRewrite: uiCopy.retakeExampleText,
      validEvidenceIds,
    };
  }

  // Branch 2: User provides specific conditions & honest qualification (or full baseline when doc supports it)
  if (
    answerMentionsCondition &&
    (answerAdmitsLimitation || (!reportLacksBaseline && answerMentionsBaseline))
  ) {
    const stillMissingBaseline = reportLacksBaseline;
    const nextTopicHint = nextClaim
      ? `依据与口径交代清晰。下面换到第 ${nextClaim.slidePage} 页：「${nextClaim.likelyJudgeQuestion}」`
      : scenario === "defense"
      ? "证据边界交代清楚。我们切换下一题：请说明系统在 Redis 节点断连 30 秒故障注入下是如何保证零宕机与 1.8 秒恢复的？"
      : scenario === "interview"
      ? "测试口径与本人贡献交代清楚。我们换到下一题：在流式接口超时或用户连续重试提交时，你是如何保证状态一致且不产生重复写入的？"
      : scenario === "baoyan"
      ? "个人贡献与实验边界清晰。我们换下一题：如果你进入本课题组，计划如何针对你刚才提到的局限设计第一步对照实验？"
      : scenario === "kaoyan"
      ? "专业原理解释清楚且边界客观。我们换下一题：请用 1 分钟简述你研究生阶段最想深入的方向和前三个月的文献阅读计划。"
      : "立场清晰、举措贴合机关职能。我们换下一题：如果跨部门协同推进中出现职责交叉推诿，你会如何推动落地？";

    return {
      nextAction: "switch_topic",
      reasonCode: stillMissingBaseline
        ? "QUALIFIED_EVIDENCE_ACCEPTED_SWITCH_TOPIC"
        : "COMPLETE_EVIDENCE_VERIFIED_SWITCH_TOPIC",
      businessSummary: stillMissingBaseline
        ? `已核验${anchorLabel}实测条件与原文依据，候选人准确区分了已验证结果与待补测基线（表达准确性改善，基线证据仍标记为待补测），切换至下一问题。`
        : `已核验${anchorLabel}完整测量条件与依据，回答闭环，切换至下一问题。`,
      followUpQuestion: nextTopicHint,
      scores: {
        evidence: stillMissingBaseline ? 2 : 4,
        accuracy: 4,
        expression: 4,
      },
      missingFields: stillMissingBaseline
        ? [
            scenario === "interview"
              ? "同一生产构建条件下的重构前基线（提速比例仍待同口径复测）"
              : "改进前同条件基线耗时（降幅证据仍待补测）",
          ]
        : [],
      recommendedRewrite: answer,
      validEvidenceIds,
    };
  }

  // Branch 1: User only reports headline result without conditions/baseline/ownership
  if (answerRepeatsUnqualifiedClaim || answerIsVeryShort || !answerMentionsCondition) {
    const followUp =
      scenario === "interview"
        ? `你只报了性能优化结果，但核对${anchorLabel}发现重构前后并非同一构建与网络节流口径。请问具体测试环境是什么、旧版基线怎么测的，以及哪些改造是你本人独立完成的？`
        : scenario === "baoyan"
        ? `你提到了团队整体成果，但核对${anchorLabel}尚无法分辨个人分工。请具体说明哪些实验和代码是你本人独立完成的，以及消融基线数据出处？`
        : scenario === "kaogong"
        ? `你的回答偏于原则性表态，尚未紧扣${anchorLabel}中的机关职能和报考岗位实务。请按「核查事实 → 依法分层处置 → 建立长效机制」补充具体落地举措。`
        : scenario === "kaoyan"
        ? `你的回答尚未结合${anchorLabel}所报考专业的核心课程原理与个人项目实测依据，请具体展开原理推导或实操细节。`
        : reportLacksBaseline
        ? `你提到了性能提升结果，但对照${anchorLabel}来看，报告中只记录了新版实测数据与测试条件、缺少改进前基线。请问你的测量环境、样本口径是什么，降幅是否有同条件对照？`
        : `请补充说明这一结论对应的具体测试环境、样本规模以及改进前的对照基线数据。`;

    return {
      nextAction: "probe_condition",
      reasonCode: "MISSING_BASELINE_AND_TEST_CONDITIONS",
      businessSummary:
        scenario === "interview"
          ? `仅陈述「提速结果」而未说明测试环境、口径差异与本人独立贡献；核对${anchorLabel}发现缺少同口径旧版基线。`
          : scenario === "baoyan"
          ? `回答未清晰区分个人独立贡献与课题组工作，且缺少实验基线条件说明。`
          : reportLacksBaseline
          ? `仅陈述结果而未交代测试条件；核对${anchorLabel}发现仅记录了新版实测值，缺少改进前同条件基线。`
          : `回答缺少具体条件、依据来源或个人职责界定，需追问核验。`,
      followUpQuestion: followUp,
      scores: {
        evidence: 1,
        accuracy: answerRepeatsUnqualifiedClaim ? 1 : 2,
        expression: answerIsVeryShort ? 1 : 2,
      },
      missingFields: claim?.missingFields.length
        ? claim.missingFields
        : scenario === "interview"
        ? ["同一生产构建条件下的重构前基线", "测试环境与本人独立贡献说明"]
        : ["改进前同条件基线耗时", "测试环境与测量口径"],
      recommendedRewrite: uiCopy.retakeExampleText,
      validEvidenceIds,
    };
  }

  // Fallback clarify branch
  return {
    nextAction: "clarify",
    reasonCode: "PARTIAL_CONDITION_CLARIFY",
    businessSummary: `回答包含了部分细节，但与${anchorLabel}的对照边界仍需进一步明确。`,
    followUpQuestion:
      scenario === "interview"
        ? "你提到了部分优化背景，能否明确区分生产环境实测指标、个人独立贡献以及还缺少的同口径旧版基线？"
        : "你提到了部分测试背景，能否明确区分哪些指标已在材料中实测、哪些结论还缺少同条件对照？",
    scores: { evidence: 2, accuracy: 2, expression: 3 },
    missingFields: claim?.missingFields ?? ["对比基线口径"],
    recommendedRewrite: uiCopy.retakeExampleText,
    validEvidenceIds,
  };
}

/**
 * Compares a single-gap Retake Turn against its Base Turn under strict comparability guards:
 * - Same question, same materialVersion, same rubricVersion
 * - Explicitly separates improved dimensions (e.g. 表达准确性) from remaining evidence gaps (e.g. 降幅证据)
 */
export function buildRetakeComparison(params: {
  finding: PracticeFinding;
  baseTurn: PracticeTurn;
  retakeTurn: PracticeTurn;
}): RetakeComparison {
  const { finding, baseTurn, retakeTurn } = params;
  const sameMaterialVersion = baseTurn.materialVersion === retakeTurn.materialVersion;
  const sameRubricVersion = baseTurn.rubricVersion === retakeTurn.rubricVersion;

  const improvedDimensions: string[] = [];
  const unchangedGapDimensions: string[] = [];

  if (retakeTurn.scores.accuracy > baseTurn.scores.accuracy) {
    improvedDimensions.push(
      `表达准确性（${baseTurn.scores.accuracy} → ${retakeTurn.scores.accuracy}/4）`
    );
  }
  if (retakeTurn.scores.expression > baseTurn.scores.expression) {
    improvedDimensions.push(
      `答辩结构（${baseTurn.scores.expression} → ${retakeTurn.scores.expression}/4）`
    );
  }
  if (retakeTurn.scores.evidence > baseTurn.scores.evidence && retakeTurn.missingFields.length === 0) {
    improvedDimensions.push(
      `实测证据完备度（${baseTurn.scores.evidence} → ${retakeTurn.scores.evidence}/4）`
    );
  } else if (retakeTurn.missingFields.length > 0) {
    unchangedGapDimensions.push(
      `降幅证据仍不足（${retakeTurn.missingFields[0]}）`
    );
  } else if (retakeTurn.scores.evidence <= baseTurn.scores.evidence) {
    unchangedGapDimensions.push("核心实测证据未新增");
  }

  const verdictSummary =
    improvedDimensions.length > 0 && unchangedGapDimensions.length > 0
      ? `已改善：${improvedDimensions.join("、")}；仍需补证：${unchangedGapDimensions.join("、")}（避免把诚实改述误判为基线已补齐）。`
      : improvedDimensions.length > 0
      ? `复练显著改善：${improvedDimensions.join("、")}。`
      : `两次回答在核心证据缺口上尚无实质变化，建议对照原文补充条件或修改过强措辞。`;

  return {
    retakeId: `retake-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    findingId: finding.findingId,
    claimId: finding.claimId,
    baseTurnId: baseTurn.turnId,
    retakeTurnId: retakeTurn.turnId,
    question: baseTurn.question,
    rubricKey: baseTurn.rubricKey,
    sameMaterialVersion,
    sameRubricVersion,
    beforeScores: baseTurn.scores,
    afterScores: retakeTurn.scores,
    beforeAnswer: baseTurn.userAnswer,
    afterAnswer: retakeTurn.userAnswer,
    improvedDimensions,
    unchangedGapDimensions,
    verdictSummary,
    createdAt: new Date().toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}

/**
 * Helper to create a brand-new User PracticeCase from uploaded slides/docs
 */
export function createUserPracticeCase(params: {
  owner: string;
  title: string;
  scenario: PracticeScenario;
  slides: PracticeSlide[];
  documents: PracticeDocument[];
}): PracticeCase {
  const anchors = buildAnchorsFromDocuments(params.documents);
  const claims = auditSlidesAgainstDocuments({
    slides: params.slides,
    documents: params.documents,
    anchors,
    isUserProject: true,
    scenario: params.scenario,
  });
  const copy = SCENARIO_UI_COPY[params.scenario];

  return {
    id: `user-${params.scenario}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    owner: params.owner,
    scenario: params.scenario,
    roleTitle: copy.roleTitle,
    title: params.title,
    subtitle: `本人上传材料 · ${params.slides.length} 页主材料 / ${params.documents.length} 份佐证原文`,
    isDemoSample: false,
    materialVersion: `mat-${computeContentHash(
      JSON.stringify(params.slides) + JSON.stringify(params.documents)
    ).slice(0, 12)}`,
    rubricVersion: getRubricVersionForScenario(params.scenario),
    currentProgress: "audit",
    slides: params.slides,
    documents: params.documents,
    anchors,
    charts: [],
    claims,
    turns: [],
    findings: [],
    retakes: [],
    updatedAt: new Date().toISOString(),
  };
}
