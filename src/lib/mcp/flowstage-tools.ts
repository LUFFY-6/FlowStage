/**
 * FlowStage Model Context Protocol (MCP) Tool Registry & Executor
 * Conforms to JSON-RPC 2.0 MCP tools/list & tools/call schemas.
 */

import type { ResumeProfile } from "@/data/mocks/resume-mock";
import type { PptDeckTemplate } from "@/data/mocks/ppt-mock";
import {
  rankJobsWithHybridRRF,
  type RankableJobItem,
} from "@/lib/algorithms/hybrid-job-ranker";
import { verifyResumeClaims } from "@/lib/algorithms/fact-verifier";
import { evaluatePptDeck } from "@/lib/algorithms/ppt-evaluator";
import {
  retrieveRagChunks,
  retrieveRagChunksDualMode,
  type RagDocument,
} from "@/lib/algorithms/personal-rag-engine";
import { analyzeJdMatch } from "@/lib/resume-intelligence";
import { KAOYAN_UNIVERSITIES } from "@/data/kaoyan-university-directory";
import { getKaoyanCutoffs } from "@/data/universities-985-211";
import { getKaoyanCoverageStats } from "@/lib/kaoyan-coverage";
import {
  searchSchoolsByMajor,
  type DegreeTypeFilter,
} from "@/lib/kaoyan-major-search";
import {
  SCENARIO_RUBRICS,
  SCENARIO_UI_COPY,
  type PracticeCase,
  type PracticeScenario,
} from "@/lib/practice-case/types";
import { getDemoCaseById } from "@/lib/practice-case/demo-cases";
import {
  evaluateJudgeAnswerDeterministic,
  practiceDocsToRagDocuments,
} from "@/lib/practice-case/claim-auditor";

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, { type: string; description: string }>;
    required?: string[];
  };
}

export interface AgentToolContext {
  resume?: ResumeProfile;
  jdText?: string;
  jobs?: RankableJobItem[];
  ragDocs?: RagDocument[];
  pptDeck?: PptDeckTemplate;
  activeTargetJob?: { company: string; title: string; salary?: string } | null;
  practiceCase?: PracticeCase;
  ownerId?: string;
  apiKey?: string;
  baseUrl?: string;
  embeddingModel?: string;
  allowServerFallback?: boolean;
}

export interface McpToolExecutionResult {
  tool: string;
  label: string;
  ok: boolean;
  summary: string;
  data: Record<string, unknown>;
  citations?: string[];
}

export const FLOWSTAGE_MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "analyze_resume_job_fit",
    description:
      "使用 Okapi BM25 + 12维语义向量 + RRF 倒数排名融合算法，横向评估当前主简历与目标岗位池的适配度并识别核心缺口。",
    inputSchema: {
      type: "object",
      properties: {
        focus: {
          type: "string",
          description: "可选：关注的目标方向或公司关键词",
        },
      },
    },
  },
  {
    name: "retrieve_personal_knowledge",
    description:
      "从用户上传的个人项目文档/实验报告/论文 RAG 知识库中混合检索 Top-K 真实技术证据片段，返回带来源角标的原文佐证。",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "检索问题或目标岗位核心技术关键词",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "audit_resume_faithfulness",
    description:
      "对润色或改写后的简历经历执行原子级事实忠实度核验，检测新增量化数字与未提及技术词，防止面试追问穿帮。",
    inputSchema: {
      type: "object",
      properties: {
        sourceText: { type: "string", description: "原始经历文本" },
        polishedText: { type: "string", description: "待核验的润色文本" },
      },
      required: ["sourceText", "polishedText"],
    },
  },
  {
    name: "evaluate_ppt_quality",
    description:
      "对当前答辩 PPT 课件执行内容密度、版面防溢字与叙事逻辑连贯性三维度体检。",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "propose_resume_upgrade",
    description:
      "结合目标岗位 JD 缺口与个人 RAG 知识库，生成可直接一键写入当前主简历的缺失技能与防穿帮优化建议。",
    inputSchema: {
      type: "object",
      properties: {
        targetRole: { type: "string", description: "目标岗位名称" },
      },
    },
  },
  {
    name: "get_slide_context",
    description:
      "读取指定答辩课件页或简历项目页的标题、要点主张、高亮指标与待确认图表元数据，支持公开示例或当前练习场次。",
    inputSchema: {
      type: "object",
      properties: {
        slidePage: {
          type: "number",
          description: "幻灯片或项目页码（从 1 开始）",
        },
        caseId: {
          type: "string",
          description: "可选：练习场次 ID，未提供时默认读取当前场次或公开答辩示例",
        },
      },
      required: ["slidePage"],
    },
  },
  {
    name: "retrieve_evidence",
    description:
      "在当前场次授权材料范围内执行双模混合检索（BM25 + 向量 RRF），返回带可解析 SourceAnchor ID、页码与原文摘录的白名单证据。",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "待核查的指标、测试条件或技术关键词",
        },
        caseId: {
          type: "string",
          description: "可选：练习场次 ID",
        },
        topK: {
          type: "number",
          description: "可选：返回证据条数，默认 5",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "verify_claim",
    description:
      "对照检索到的原文锚点，按规则核验课件主张与用户本轮回答的数值、基线、测试条件及边界交代情况，输出受支持状态、缺口字段与下一步追问建议。",
    inputSchema: {
      type: "object",
      properties: {
        claimId: {
          type: "string",
          description: "主张 ID（如 claim-p5-30pct）",
        },
        userAnswer: {
          type: "string",
          description: "可选：用户本轮回答原文，用于判断应追问条件、换题还是进入补证复练",
        },
        caseId: {
          type: "string",
          description: "可选：练习场次 ID",
        },
      },
      required: ["claimId"],
    },
  },
  {
    name: "get_rubric",
    description:
      "获取当前角色场景（技术评委 defense / 岗位面试官 interview）的评分量表维度、满分口径与追问判定规则。",
    inputSchema: {
      type: "object",
      properties: {
        scenario: {
          type: "string",
          description: "场景标识：defense 或 interview",
        },
      },
    },
  },
  {
    name: "lookup_kaoyan_scores",
    description:
      "查询站内考研院校库（支持按院校、专业、院系与显式年份如 2024/2025/2026 精确过滤），回显生效条件并区分院系复试线、学校基本线、国家线与第三方参考来源。",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "院校名称、专业/方向与可选年份查询词，如：西南大学 计算机科学与技术 只看 2024",
        },
        year: {
          type: "number",
          description: "可选：显式指定单个查询年份（2022-2026）",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "configure_stage_rehearsal",
    description:
      "根据当前目标岗位或答辩作品，智能推荐演练舞台的考官风格、控时赛制与重点深挖方向。",
    inputSchema: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          description: "演练模式：interview 或 defense",
        },
      },
    },
  },
  {
    name: "verify_github_project_claims",
    description:
      "【外部数据源】实时调用 GitHub Public REST API 核验候选人简历或答辩 PPT 中引用的开源仓库真实语言栈、活跃度、Star/Fork 与技术栈声明一致性，防止开源项目经历夸大穿帮。",
    inputSchema: {
      type: "object",
      properties: {
        repoUrl: {
          type: "string",
          description: "GitHub 仓库 URL 或 owner/repo，例如 https://github.com/vercel/next.js",
        },
        claimedTechs: {
          type: "string",
          description: "可选：简历/PPT 中宣称使用的技术栈，逗号分隔",
        },
      },
      required: ["repoUrl"],
    },
  },
  {
    name: "search_academic_literature",
    description:
      "【外部数据源】实时调用 OpenAlex 开放学术知识图谱 API 检索权威期刊/顶会论文（标题、年份、被引频次、DOI 链接），用于保研科研对齐与竞赛答辩的学术基线对比。",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "论文关键词或研究主题，如 RAG retrieval augmented generation faithfulness",
        },
        limit: {
          type: "number",
          description: "可选：返回论文篇数（1-5，默认 4）",
        },
      },
      required: ["query"],
    },
  },
];

export interface McpResourceDefinition {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

export const FLOWSTAGE_MCP_RESOURCES: McpResourceDefinition[] = [
  {
    uri: "flowstage://case/defense-demo/summary",
    name: "公开答辩示例场次摘要与主张清单",
    description: "返回 CampusCache 公开答辩示例的课件页、高风险主张与白名单原文锚点。",
    mimeType: "application/json",
  },
  {
    uri: "flowstage://case/interview-demo/summary",
    name: "公开校招面试示例场次摘要",
    description: "返回前端校招性能重构示例的简历主张、JD 对齐与原文锚点。",
    mimeType: "application/json",
  },
  {
    uri: "flowstage://rubrics/all",
    name: "FlowStage 全场景评分量表规范",
    description: "返回答辩/求职/保研/考研/考公/留学六大场景的评分维度与追问判定规则。",
    mimeType: "application/json",
  },
  {
    uri: "flowstage://kaoyan/coverage",
    name: "985/211 考研复试线库覆盖统计",
    description: "返回站内 116 所 985/211 院校 2024-2026 三年复试线库覆盖与溯源统计。",
    mimeType: "application/json",
  },
];

export function readFlowStageMcpResource(
  uri: string,
  ctx: AgentToolContext = {}
): { ok: boolean; uri: string; mimeType: string; text: string } {
  if (uri === "flowstage://case/defense-demo/summary") {
    const pCase = ctx.practiceCase ?? getDemoCaseById("defense");
    return {
      ok: true,
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          id: pCase.id,
          title: pCase.title,
          scenario: pCase.scenario,
          slidesCount: pCase.slides.length,
          claims: pCase.claims,
          anchors: pCase.anchors,
        },
        null,
        2
      ),
    };
  }
  if (uri === "flowstage://case/interview-demo/summary") {
    const pCase = getDemoCaseById("interview");
    return {
      ok: true,
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          id: pCase.id,
          title: pCase.title,
          scenario: pCase.scenario,
          claims: pCase.claims,
          anchors: pCase.anchors,
        },
        null,
        2
      ),
    };
  }
  if (uri === "flowstage://rubrics/all") {
    return {
      ok: true,
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          rubrics: SCENARIO_RUBRICS,
          uiCopy: Object.fromEntries(
            Object.entries(SCENARIO_UI_COPY).map(([k, v]) => [k, { roleTitle: v.roleTitle }])
          ),
        },
        null,
        2
      ),
    };
  }
  if (uri === "flowstage://kaoyan/coverage") {
    return {
      ok: true,
      uri,
      mimeType: "application/json",
      text: JSON.stringify(getKaoyanCoverageStats(), null, 2),
    };
  }
  return {
    ok: false,
    uri,
    mimeType: "text/plain",
    text: `Resource not found: ${uri}`,
  };
}

export interface McpPromptDefinition {
  name: string;
  description: string;
  arguments?: { name: string; description: string; required?: boolean }[];
}

export const FLOWSTAGE_MCP_PROMPTS: McpPromptDefinition[] = [
  {
    name: "defense_strict_judge",
    description: "严苛国赛技术评委证据追问提示词模板（要求调用 retrieve_evidence 与 verify_claim）",
    arguments: [
      { name: "projectTitle", description: "答辩项目名称", required: true },
      { name: "claimText", description: "待核查的 PPT 核心数值主张", required: true },
    ],
  },
  {
    name: "resume_anti_bluff_audit",
    description: "简历两阶段防穿帮事实忠实度审计提示词模板",
    arguments: [
      { name: "targetRole", description: "目标求职岗位", required: false },
    ],
  },
  {
    name: "academic_baseline_alignment",
    description: "保研/科研答辩文献对比与实验消融核查提示词模板",
    arguments: [
      { name: "researchTopic", description: "研究方向或课题主题", required: true },
    ],
  },
];

export function getFlowStageMcpPrompt(
  name: string,
  args: Record<string, string> = {}
): {
  ok: boolean;
  description: string;
  messages: { role: "user" | "assistant"; content: { type: "text"; text: string } }[];
} {
  if (name === "defense_strict_judge") {
    const title = args.projectTitle || "参赛项目";
    const claim = args.claimText || "系统核心延迟降低 30%";
    return {
      ok: true,
      description: "严苛国赛技术评委证据追问提示词",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `你正在评审项目《${title}》。请先调用 MCP 工具 retrieve_evidence 和 verify_claim 核查主张「${claim}」的测试条件、改进前同口径基线与样本量；严禁引用未检索到的锚点 ID；如发现缺少基线，请给出一条犀利且可落地的追问与诚实改述建议。`,
          },
        },
      ],
    };
  }
  if (name === "resume_anti_bluff_audit") {
    const role = args.targetRole || "研发工程师";
    return {
      ok: true,
      description: "简历防穿帮核验提示词",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `请以「${role}」大厂技术面试官身份，先调用 audit_resume_faithfulness 与 verify_github_project_claims 工具，核查简历中新增的量化指标、技术栈与开源代码仓库是否一致，标出最高穿帮风险并给出诚实可控的改写方案。`,
          },
        },
      ],
    };
  }
  if (name === "academic_baseline_alignment") {
    const topic = args.researchTopic || "Retrieval Augmented Generation";
    return {
      ok: true,
      description: "科研文献基线对齐提示词",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `请先调用 search_academic_literature 工具检索「${topic}」领域近三年高引代表论文，并与候选人上传实验报告中的指标与消融设计进行逐项对比，指出缺少的对比基线与导师可能深挖的方法论追问。`,
          },
        },
      ],
    };
  }
  return {
    ok: false,
    description: `Prompt not found: ${name}`,
    messages: [],
  };
}

function resolvePracticeCase(
  args: Record<string, unknown>,
  ctx: AgentToolContext
): PracticeCase {
  if (ctx.practiceCase) return ctx.practiceCase;
  const caseId = typeof args.caseId === "string" ? args.caseId : null;
  return getDemoCaseById(caseId);
}

function extractRequestedYears(rawQuery: string, explicitYearArg?: unknown): number[] {
  const years = new Set<number>();
  if (typeof explicitYearArg === "number" && explicitYearArg >= 2020 && explicitYearArg <= 2030) {
    years.add(explicitYearArg);
  } else if (typeof explicitYearArg === "string") {
    const parsed = Number(explicitYearArg);
    if (parsed >= 2020 && parsed <= 2030) years.add(parsed);
  }

  // Match explicit ranges like 2024-2025 or 2024至2026
  const rangeMatch = rawQuery.match(/(202[0-6])\s*[-~至到—]\s*(202[0-6])/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    for (let y = Math.min(start, end); y <= Math.max(start, end); y++) {
      years.add(y);
    }
  }

  const singleMatches = rawQuery.match(/202[0-6]/g) ?? [];
  for (const m of singleMatches) {
    years.add(Number(m));
  }

  return Array.from(years).sort((a, b) => a - b);
}

export function executeFlowStageMcpTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: AgentToolContext
): McpToolExecutionResult {
  if (toolName === "get_slide_context") {
    const pCase = resolvePracticeCase(args, ctx);
    const pageNum = Math.max(1, Number(args.slidePage || 1));
    const slide = pCase.slides.find((s) => s.page === pageNum) ?? pCase.slides[0];
    if (!slide) {
      return {
        tool: toolName,
        label: "读取课件页面主张",
        ok: false,
        summary: `未在场次「${pCase.title}」中找到第 ${pageNum} 页课件`,
        data: { caseId: pCase.id, slidePage: pageNum },
      };
    }
    const pageClaims = pCase.claims.filter((c) => c.slidePage === slide.page);
    const pageCharts = pCase.charts.filter((c) => c.slidePage === slide.page);
    return {
      tool: toolName,
      label: `读取课件第 ${slide.page} 页`,
      ok: true,
      summary: `已读取《${pCase.title}》第 ${slide.page} 页「${slide.title}」，含 ${pageClaims.length} 条核验主张${pageCharts.length > 0 ? `及 ${pageCharts.length} 张图表` : ""}`,
      data: {
        caseId: pCase.id,
        isDemoSample: pCase.isDemoSample,
        materialVersion: pCase.materialVersion,
        slide,
        claims: pageClaims,
        charts: pageCharts,
      },
      citations: pageClaims.flatMap((c) => c.evidenceIds),
    };
  }

  if (toolName === "retrieve_evidence") {
    const pCase = resolvePracticeCase(args, ctx);
    const query = String(args.query || "").trim();
    const topK = Math.max(1, Math.min(8, Number(args.topK || 5)));
    const ragDocs = practiceDocsToRagDocuments(pCase.documents, {
      excludeDemo: !pCase.isDemoSample,
    });
    const hits = retrieveRagChunks(ragDocs, query || pCase.title, topK);
    const matchedAnchors = hits
      .map((h) => {
        const existing = pCase.anchors.find(
          (a) => a.docId === h.docId && a.pageOrSlide === (h.pageNumber || 1)
        );
        return (
          existing ?? {
            anchorId: h.chunkId,
            docId: h.docId,
            docTitle: h.docTitle,
            docVersion: pCase.materialVersion,
            sourceType: h.sourceOrigin === "demo_sample" ? "demo_sample" : "user_doc",
            pageOrSlide: h.pageNumber || 1,
            region: h.heading || `第 ${h.pageNumber || 1} 页`,
            excerpt: h.content,
            contentHash: h.chunkId,
          }
        );
      })
      .filter((a, idx, arr) => arr.findIndex((x) => x.anchorId === a.anchorId) === idx);

    const whitelistIds = matchedAnchors.map((a) => a.anchorId);
    return {
      tool: toolName,
      label: "检索授权材料原文证据",
      ok: true,
      summary:
        matchedAnchors.length > 0
          ? `在授权材料范围内命中 ${matchedAnchors.length} 条可解析原文锚点（稀疏 BM25 模式）`
          : `在授权材料范围内未找到与「${query.slice(0, 24)}」匹配的原文依据`,
      data: {
        caseId: pCase.id,
        isDemoSample: pCase.isDemoSample,
        retrievalMode: "offline_sparse_bm25",
        whitelistIds,
        anchors: matchedAnchors,
        hits,
      },
      citations: matchedAnchors.map(
        (a) => `${a.anchorId} (${a.docTitle} P${a.pageOrSlide})`
      ),
    };
  }

  if (toolName === "verify_claim") {
    const pCase = resolvePracticeCase(args, ctx);
    const claimId = String(args.claimId || "");
    const claim =
      pCase.claims.find((c) => c.claimId === claimId) ?? pCase.claims[0] ?? null;
    if (!claim) {
      return {
        tool: toolName,
        label: "核验主张与证据缺口",
        ok: false,
        summary: `未找到主张 ID：${claimId}`,
        data: { claimId },
      };
    }
    const anchors = pCase.anchors.filter((a) => claim.evidenceIds.includes(a.anchorId));
    const userAnswer = typeof args.userAnswer === "string" ? args.userAnswer.trim() : "";
    const nextClaim =
      pCase.claims.find((c) => c.claimId !== claim.claimId && c.priority !== "P0") ??
      pCase.claims.find((c) => c.claimId !== claim.claimId) ??
      null;

    if (userAnswer) {
      const verdict = evaluateJudgeAnswerDeterministic({
        claim,
        anchors,
        userAnswer,
        scenario: pCase.scenario,
        nextClaim,
      });
      return {
        tool: toolName,
        label: "规则核验主张与本轮回答",
        ok: true,
        summary: `${verdict.businessSummary}（动作：${verdict.nextAction}）`,
        data: {
          claimId: claim.claimId,
          supportStatus: claim.supportStatus,
          ...verdict,
          anchors,
        },
        citations: verdict.validEvidenceIds,
      };
    }

    return {
      tool: toolName,
      label: "规则核验课件主张",
      ok: true,
      summary: `第 ${claim.slidePage} 页主张状态「${claim.supportStatus}」，缺失字段 ${claim.missingFields.length} 项`,
      data: {
        claim,
        anchors,
        missingFields: claim.missingFields,
      },
      citations: anchors.map((a) => a.anchorId),
    };
  }

  if (toolName === "get_rubric") {
    const rawScenario = String(
      args.scenario || ctx.practiceCase?.scenario || "defense"
    ) as PracticeScenario;
    const scenario: PracticeScenario =
      rawScenario in SCENARIO_RUBRICS ? rawScenario : "defense";
    const dimensions = SCENARIO_RUBRICS[scenario];
    const roleTitle = SCENARIO_UI_COPY[scenario].roleTitle;
    return {
      tool: toolName,
      label: "读取场景评分量表",
      ok: true,
      summary: `已加载「${roleTitle}」${dimensions.length} 维评分规则（满分 4 分/维）`,
      data: {
        scenario,
        roleTitle,
        dimensions,
      },
    };
  }

  if (toolName === "analyze_resume_job_fit") {
    if (!ctx.resume) {
      return {
        tool: toolName,
        label: "RRF 混合人岗匹配",
        ok: false,
        summary: "未提供当前主简历上下文",
        data: {},
      };
    }
    const jobs = ctx.jobs ?? [];
    if (jobs.length > 0) {
      const rankedMap = rankJobsWithHybridRRF(ctx.resume, jobs);
      const sorted = [...jobs]
        .map((j) => ({
          id: j.id,
          title: j.title,
          company: j.company,
          ...rankedMap[j.id],
        }))
        .sort((a, b) => (b.finalMatchPercent ?? 0) - (a.finalMatchPercent ?? 0));
      const best = sorted[0];
      const diag = analyzeJdMatch(ctx.resume, `${best.title} ${jobs.find((j) => j.id === best.id)?.jd || ""}`);
      return {
        tool: toolName,
        label: "RRF 多岗位混合排序",
        ok: true,
        summary: `已评估 ${jobs.length} 个岗位，最优推荐「${best.company} · ${best.title}」（匹配度 ${best.finalMatchPercent}%）`,
        data: {
          bestJob: best,
          top3: sorted.slice(0, 3),
          missingKeywords: diag.missingKeywords.slice(0, 6).map((m) => m.keyword),
        },
      };
    }

    const diag = analyzeJdMatch(ctx.resume, ctx.jdText || ctx.resume.targetRole);
    return {
      tool: toolName,
      label: "单岗 JD 深度诊断",
      ok: true,
      summary: `当前简历与目标岗位匹配度 ${diag.matchScore}%（命中 ${diag.matchedCount}/${diag.totalExtracted} 词）`,
      data: {
        matchScore: diag.matchScore,
        missingKeywords: diag.missingKeywords.slice(0, 6).map((m) => m.keyword),
      },
    };
  }

  if (toolName === "retrieve_personal_knowledge") {
    const query =
      typeof args.query === "string" && args.query.trim()
        ? args.query.trim()
        : ctx.activeTargetJob?.title || ctx.jdText?.slice(0, 120) || "核心项目 性能优化";
    const docs = ctx.ragDocs ?? [];
    const hits = retrieveRagChunks(docs, query, 3);
    if (hits.length === 0) {
      return {
        tool: toolName,
        label: "个人知识库 RAG 检索",
        ok: true,
        summary:
          docs.length === 0
            ? "知识库暂无文档（可在工作台「项目知识库」上传实验报告或项目 README）"
            : "当前知识库未命中强相关片段",
        data: { hits: [] },
        citations: [],
      };
    }
    const demoHits = hits.filter((h) => h.sourceOrigin === "demo_sample");
    const userHits = hits.filter((h) => h.sourceOrigin === "user_upload");
    const summary =
      userHits.length === 0
        ? `找到 ${demoHits.length} 条演示材料，最高相关度 ${hits[0].score}%`
        : demoHits.length > 0
        ? `命中 ${userHits.length} 条用户上传材料 + ${demoHits.length} 条内置演示材料（最高相关度 ${hits[0].score}%）`
        : `召回 ${userHits.length} 条用户上传材料证据（最高相关度 ${hits[0].score}%）`;
    return {
      tool: toolName,
      label: "个人知识库 RAG 检索",
      ok: true,
      summary,
      data: {
        hits,
        userHitCount: userHits.length,
        demoHitCount: demoHits.length,
      },
      citations: hits.map((h) => h.citation),
    };
  }

  if (toolName === "audit_resume_faithfulness") {
    const sourceText = String(args.sourceText || "");
    const polishedText = String(args.polishedText || "");
    const report = verifyResumeClaims(sourceText, polishedText);
    return {
      tool: toolName,
      label: "事实忠实度防穿帮核验",
      ok: true,
      summary: report.summaryText,
      data: { ...report },
    };
  }

  if (toolName === "evaluate_ppt_quality") {
    if (!ctx.pptDeck) {
      return {
        tool: toolName,
        label: "PPT 三维质检",
        ok: false,
        summary: "未检测到当前答辩 PPT 课件",
        data: {},
      };
    }
    const evalRes = evaluatePptDeck(ctx.pptDeck);
    return {
      tool: toolName,
      label: "PPT 三维质检",
      ok: true,
      summary: `《${ctx.pptDeck.name}》综合 ${evalRes.overallScore} 分（内容 ${evalRes.contentScore} · 防溢字 ${evalRes.designScore} · 逻辑 ${evalRes.coherenceScore}）`,
      data: { ...evalRes, deckName: ctx.pptDeck.name, slideCount: ctx.pptDeck.slides.length },
    };
  }

  if (toolName === "propose_resume_upgrade") {
    if (!ctx.resume) {
      return {
        tool: toolName,
        label: "生成简历优化补丁",
        ok: false,
        summary: "未读取到主简历",
        data: {},
      };
    }
    const diag = analyzeJdMatch(ctx.resume, ctx.jdText || String(args.targetRole || ""));
    const suggestedSkills = diag.missingKeywords
      .slice(0, 4)
      .map((m) => m.keyword);
    const userOnlyDocs = (ctx.ragDocs ?? []).filter(
      (d) =>
        d.sourceOrigin !== "demo_sample" &&
        !d.id.startsWith("rag-sample-") &&
        d.updatedAt !== "内置示例"
    );
    const ragHits = retrieveRagChunks(
      userOnlyDocs,
      `${ctx.activeTargetJob?.title || ctx.resume.targetRole} ${suggestedSkills.join(" ")}`,
      2
    );
    return {
      tool: toolName,
      label: "生成简历优化补丁",
      ok: true,
      summary:
        suggestedSkills.length > 0
          ? `识别出 ${suggestedSkills.length} 项高优缺失词（${suggestedSkills.join("、")}），已准备一键补齐动作`
          : "当前简历技能覆盖度良好，建议聚焦量化成果打磨",
      data: {
        suggestedSkills,
        ragEvidence: ragHits,
      },
      citations: ragHits.map((h) => h.citation),
    };
  }

  if (toolName === "lookup_kaoyan_scores") {
    const rawQuery = String(args.query || "").trim();
    const qLower = rawQuery.toLowerCase();
    const coverage = getKaoyanCoverageStats();
    const requestedYears = extractRequestedYears(rawQuery, args.year);
    const excludeNationalOnly = /(排除国家线|不含国家线|只看官方|只看院线|只看校线)/.test(rawQuery);
    const nationalOnly = /(只看国家线|国家基本线|国家线)/.test(rawQuery) && !excludeNationalOnly;
    const requestedDegree: DegreeTypeFilter = /(专硕|专业硕士|专业学位)/.test(rawQuery)
      ? "专业硕士"
      : /(学硕|学术硕士|学术学位)/.test(rawQuery)
      ? "学术硕士"
      : "all";

    const UNI_ALIASES: Record<string, string> = {
      中科大: "ustc",
      科大: "ustc",
      清华: "tsinghua",
      北大: "pku",
      复旦: "fudan",
      上交: "sjtu",
      浙大: "zju",
      南大: "nju",
      哈工大: "hit",
      西交: "xjtu",
      北航: "buaa",
      北理: "bit",
      华科: "hust",
      武大: "whu",
      成电: "uestc",
      上财: "sufe",
      北邮: "bupt",
      西电: "xidian",
    };

    const aliasMatchedIds = new Set<string>();
    for (const [alias, uid] of Object.entries(UNI_ALIASES)) {
      if (rawQuery.includes(alias)) aliasMatchedIds.add(uid);
    }

    // Match university by full name, unambiguous short name, or common abbreviation
    const matchedUnis = [...KAOYAN_UNIVERSITIES]
      .sort((a, b) => b.name.length - a.name.length)
      .filter(
        (u) =>
          rawQuery.includes(u.name) ||
          aliasMatchedIds.has(u.id) ||
          (u.name.endsWith("大学") &&
            u.name.length >= 4 &&
            rawQuery.includes(u.name.slice(0, -2)))
      );

    // Avoid matching e.g. both "西南大学" and "西南财经大学" when user specifically typed one
    const exactFullUnis = matchedUnis.filter(
      (u) => rawQuery.includes(u.name) || aliasMatchedIds.has(u.id)
    );
    const targetUnis = (exactFullUnis.length > 0 ? exactFullUnis : matchedUnis).slice(0, 2);

    const appliedFilters = {
      universities: targetUnis.map((u) => u.name),
      years: requestedYears.length > 0 ? requestedYears : "全部已收录年份",
      degreeType: requestedDegree === "all" ? "全部学位" : requestedDegree,
      lineFilter: nationalOnly
        ? "仅国家基本线"
        : excludeNationalOnly
        ? "仅高校/院系非国家线"
        : "全部线型（分组列示）",
      departmentHint: "",
      majorHint: "",
      lastVerifiedDate: coverage.lastVerifiedDate,
    };

    if (targetUnis.length === 0) {
      // Reverse major-to-schools search when user asks by major/code (e.g. "985 软件工程专硕复试线")
      const tierHint = rawQuery.includes("985")
        ? "985"
        : rawQuery.includes("211")
        ? "211"
        : "all";
      const yrHint =
        requestedYears.length === 1 &&
        (requestedYears[0] === 2026 || requestedYears[0] === 2025 || requestedYears[0] === 2024)
          ? requestedYears[0]
          : "all";
      const cleanedMajorQuery = rawQuery
        .replace(/985|211|20[12]\d年?|复试线|分数线|考研|专硕|专业硕士|学硕|学术硕士|有哪些学校|推荐|查一下|帮我查/g, " ")
        .trim();
      const reverseRes = cleanedMajorQuery
        ? searchSchoolsByMajor({
            query: cleanedMajorQuery,
            tier: tierHint,
            degreeType: requestedDegree,
            year: yrHint,
            deptLineOnly: true,
            limit: 10,
          })
        : null;

      if (reverseRes && reverseRes.rows.length > 0) {
        const lines = reverseRes.rows.map(
          (r) =>
            `- **${r.universityName}（${r.tier}）· ${[r.departmentCode, r.department].filter(Boolean).join(" ")}** · \`${r.majorCode}\` ${r.majorName}（${r.degreeType}）：**${r.latestYear} 年 ${r.latestScore} 分**${r.latestRecord.sourceUrl ? ` · [${r.latestRecord.sourceTitle}](${r.latestRecord.sourceUrl})` : ""}`
        );
        return {
          tool: toolName,
          label: "按专业跨校查询考研复试线",
          ok: true,
          summary: `按专业「${cleanedMajorQuery}」跨校命中 ${reverseRes.totalMatchedCount} 个 985/211 院系专业项目（已展示前 ${reverseRes.rows.length} 条）。`,
          data: {
            appliedFilters: { ...appliedFilters, majorHint: cleanedMajorQuery, tier: tierHint },
            coverage,
            matchedUniversities: Array.from(new Set(reverseRes.rows.map((r) => r.universityName))),
            records: reverseRes.rows.map((r) => r.latestRecord),
            formattedMarkdown: [
              `> **已生效查询条件（按专业查学校）**：专业关键词：${cleanedMajorQuery} ｜ 层次：${tierHint === "all" ? "985/211" : tierHint} ｜ 学位：${appliedFilters.degreeType} ｜ 共命中 ${reverseRes.totalMatchedCount} 项`,
              "",
              ...lines,
              "",
              `如需按分差排序或查看更多院校，可前往 [考研择校页 → 按专业查学校](/kaoyan)。`,
            ].join("\n"),
          },
        };
      }

      return {
        tool: toolName,
        label: "查询站内考研复试线库",
        ok: true,
        summary: `站内 ${coverage.directorySchoolCount} 所院校目录中未直接匹配到「${rawQuery.slice(0, 28)}」对应的高校名称（其中 ${coverage.threeYearNonNationalOfficialCount} 所含 2024–2026 三年非国家线官方记录）。`,
        data: {
          appliedFilters,
          coverage,
          matchedUniversities: [],
          records: [],
          formattedMarkdown: `**已生效查询条件**：高校=未匹配 · 年份=${Array.isArray(appliedFilters.years) ? appliedFilters.years.join("、") : appliedFilters.years}\n\n站内 ${coverage.directorySchoolCount} 所院校目录中未直接匹配到「${rawQuery.slice(0, 28)}」对应的高校名称（剔除国家线后共 ${coverage.threeYearNonNationalOfficialCount} 所高校满足 2024–2026 每年存在官方记录，最后核验：${coverage.lastVerifiedDate}）。\n\n可前往 [考研择校页](/kaoyan) 浏览全部院校与口径说明。`,
        },
      };
    }

    type FormattedRecord = {
      university: string;
      tier: string;
      city: string;
      year: number;
      departmentCode: string;
      department: string;
      majorCode: string;
      majorName: string;
      direction: string;
      degreeType: string;
      lineType: string;
      sourceType: string;
      cutoffScore: number;
      singleSubjectNote: string;
      sourceName: string;
      sourceUrl: string;
      lastVerifiedDate: string;
    };

    const allHits: FormattedRecord[] = [];
    const missingYearNotices: string[] = [];
    const mdBlocks: string[] = [];

    for (const uni of targetUnis) {
      const cutoffs = getKaoyanCutoffs(uni.id, "全部专业", false);
      if (cutoffs.length === 0) continue;

      // Priority 1: Exact or code-stripped department filter if user explicitly named a department (e.g. 软件学院 -> 225 软件学院)
      const distinctDepts = Array.from(
        new Set(cutoffs.map((c) => c.department).filter(Boolean))
      ).sort((a, b) => b.length - a.length);
      const matchedDepts = distinctDepts.filter((d) => {
        const strippedCode = d.replace(/^\d+\s*/, "").trim();
        const strippedParen = strippedCode.replace(/[（(].*?[）)]/g, "").trim();
        return (
          rawQuery.includes(d) ||
          (strippedCode.length >= 3 && rawQuery.includes(strippedCode)) ||
          (strippedParen.length >= 3 && rawQuery.includes(strippedParen))
        );
      });
      let deptScoped = cutoffs;
      if (matchedDepts.length > 0) {
        appliedFilters.departmentHint = matchedDepts.join("、");
        deptScoped = cutoffs.filter((c) => matchedDepts.includes(c.department));
      }

      // Priority 2: Exact majorCode (4-6 char code like 081200/085404, never matching 2-digit codes inside years like 2026!) or exact majorName
      const qWithoutYears = qLower.replace(/20[12]\d/g, " ");
      const distinctMajors = Array.from(
        new Set(deptScoped.map((c) => c.majorName).filter(Boolean))
      ).sort((a, b) => b.length - a.length);
      const exactMajorNames = distinctMajors.filter(
        (mn) => mn.length >= 2 && rawQuery.includes(mn)
      );
      const exactMajorCodes = Array.from(
        new Set(deptScoped.map((c) => c.majorCode).filter(Boolean))
      ).filter((code) => {
        const cleanCode = code.trim().toLowerCase();
        if (cleanCode.length < 4) return false;
        const escaped = cleanCode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`(?<!\\d)${escaped}(?!\\d)`).test(qWithoutYears);
      });

      let matchedCutoffs = deptScoped;
      let matchMode: "exact_major" | "fuzzy_major" | "all" = "all";

      if (exactMajorNames.length > 0 || exactMajorCodes.length > 0) {
        matchMode = "exact_major";
        appliedFilters.majorHint = (
          exactMajorNames.length > 0 ? exactMajorNames : exactMajorCodes
        ).join("、");
        matchedCutoffs = deptScoped.filter(
          (c) =>
            exactMajorNames.includes(c.majorName) ||
            exactMajorCodes.includes(c.majorCode)
        );
      } else {
        const majorKeywords = [
          "计算机科学与技术",
          "计算机技术",
          "计算机",
          "软件工程",
          "智能科学与技术",
          "人工智能",
          "电子信息",
          "网络安全",
          "网络空间安全",
          "数据科学",
          "控制科学与工程",
          "控制",
          "自动化",
          "信息与通信工程",
          "通信",
          "金融",
          "法学",
          "机械",
          "电气",
          "数学",
        ].filter((kw) => qLower.includes(kw.toLowerCase()));

        if (majorKeywords.length > 0) {
          const fuzzy = deptScoped.filter((c) => {
            const hay = `${c.majorName} ${c.direction || ""}`.toLowerCase();
            return majorKeywords.some((kw) => hay.includes(kw.toLowerCase()));
          });
          if (fuzzy.length > 0) {
            matchMode = "fuzzy_major";
            appliedFilters.majorHint = majorKeywords.join("、");
            matchedCutoffs = fuzzy;
          }
        }
      }

      // Apply degree-type filter if explicitly requested (学硕 / 专硕)
      if (requestedDegree !== "all") {
        const degreeFiltered = matchedCutoffs.filter(
          (c) => c.degreeType === requestedDegree
        );
        if (degreeFiltered.length > 0) {
          matchedCutoffs = degreeFiltered;
        }
      }

      // Apply line-type filter if explicitly requested
      if (nationalOnly) {
        matchedCutoffs = matchedCutoffs.filter((c) => c.lineType === "national");
      } else if (excludeNationalOnly) {
        matchedCutoffs = matchedCutoffs.filter((c) => c.lineType !== "national");
      }

      // Strict explicit year filter with missing-year disclosure & available alternatives
      const availableYearsBeforeFilter = Array.from(
        new Set(matchedCutoffs.map((c) => c.year))
      ).sort((a, b) => a - b);
      const nationalAlternatives = matchedCutoffs.filter(
        (c) => c.lineType === "national"
      );

      if (requestedYears.length > 0) {
        const yearFiltered = matchedCutoffs.filter((c) =>
          requestedYears.includes(c.year)
        );
        const foundYears = new Set(yearFiltered.map((c) => c.year));
        const missingYears = requestedYears.filter((y) => !foundYears.has(y));
        if (missingYears.length > 0) {
          const altStr =
            availableYearsBeforeFilter.length > 0
              ? `该校此口径下可查看的其他年份：${availableYearsBeforeFilter.join("、")} 年`
              : "该校此口径下暂无其他年份记录";
          const natStr =
            nationalAlternatives.length > 0
              ? `；另有国家基本线记录（${Array.from(
                  new Set(nationalAlternatives.map((n) => n.year))
                ).join("、")} 年）可供参考`
              : "";
          missingYearNotices.push(
            `${uni.name} 缺少 ${missingYears.join("、")} 年对应记录（${altStr}${natStr}）。`
          );
        }
        matchedCutoffs = yearFiltered;
      }

      const filterEcho = [
        `院校：${uni.name}`,
        appliedFilters.departmentHint ? `院系：${appliedFilters.departmentHint}` : null,
        appliedFilters.majorHint ? `专业：${appliedFilters.majorHint}` : null,
        requestedYears.length > 0 ? `显式年份过滤：仅 ${requestedYears.join("、")} 年` : "年份：全部已收录年份",
        `最后核验：${coverage.lastVerifiedDate}`,
      ]
        .filter(Boolean)
        .join(" ｜ ");

      mdBlocks.push(`> **已生效查询条件**：${filterEcho}`);

      if (matchedCutoffs.length === 0) {
        mdBlocks.push(
          `\n### ${uni.name}（在当前显式过滤条件下无匹配记录）`
        );
        if (availableYearsBeforeFilter.length > 0) {
          mdBlocks.push(
            `- **缺失说明**：未收录所选年份（${requestedYears.join("、")} 年）的对应记录。\n- **可查看的其他年份**：${availableYearsBeforeFilter.join("、")} 年（可取消年份限定或在 [考研择校页](/kaoyan) 查看）。`
          );
        }
        continue;
      }

      // Group strictly by (department + majorCode + majorName + degreeType), then sort years ascending
      const groupMap = new Map<string, FormattedRecord[]>();
      for (const c of matchedCutoffs) {
        const rec: FormattedRecord = {
          university: uni.name,
          tier: uni.tier,
          city: uni.city,
          year: c.year,
          departmentCode: c.departmentCode || "",
          department: c.department,
          majorCode: c.majorCode,
          majorName: c.majorName,
          direction: c.direction || "",
          degreeType: c.degreeType,
          lineType:
            c.lineType === "national"
              ? "国家基本线"
              : c.lineType === "university_basic"
              ? "学校基本线"
              : "院系复试线",
          sourceType:
            c.lineType === "national"
              ? "国家线"
              : c.sourceType === "official"
              ? "高校官方公告"
              : "第三方汇总参考",
          cutoffScore: c.cutoffScore,
          singleSubjectNote:
            c.subjectThresholdNote ||
            (c.subjectCutoffs
              ? `政治 ${c.subjectCutoffs[0]} / 外语 ${c.subjectCutoffs[1]} / 业务一 ${c.subjectCutoffs[2]} / 业务二 ${c.subjectCutoffs[3]}`
              : ""),
          sourceName: c.sourceTitle || `${uni.name}研究生院官方公告`,
          sourceUrl: c.sourceUrl || "",
          lastVerifiedDate: coverage.lastVerifiedDate,
        };
        allHits.push(rec);
        const gk = `${rec.departmentCode}|${rec.department}|${rec.majorCode}|${rec.majorName}|${rec.degreeType}`;
        const list = groupMap.get(gk) ?? [];
        list.push(rec);
        groupMap.set(gk, list);
      }

      const matchTag =
        matchMode === "exact_major"
          ? `精确匹配专业「${(exactMajorNames.length > 0 ? exactMajorNames : exactMajorCodes).join("、")}」`
          : matchMode === "fuzzy_major"
          ? "按专业关键词匹配"
          : "该校站内已收录记录";

      mdBlocks.push(
        `### ${uni.name}（${matchTag} · 共 ${matchedCutoffs.length} 条记录）`
      );

      for (const [, rows] of groupMap.entries()) {
        rows.sort((a, b) => a.year - b.year);
        const head = rows[0];
        const deptLabel = head.departmentCode
          ? `${head.departmentCode} ${head.department}`
          : head.department;
        mdBlocks.push(
          `\n**${deptLabel}** · \`${head.majorCode}\` ${head.majorName}（${head.degreeType}）`
        );
        for (const r of rows) {
          const singleNote = r.singleSubjectNote ? `（单科要求：${r.singleSubjectNote}）` : "";
          const linkPart = r.sourceUrl
            ? ` · [${r.sourceName}](${r.sourceUrl})`
            : "";
          mdBlocks.push(
            `- **${r.year} 年**：**${r.cutoffScore} 分**（${r.lineType} · 来源：${r.sourceType} · 核验日期 ${r.lastVerifiedDate}）${singleNote}${linkPart}`
          );
        }
      }
    }

    const uniNames = targetUnis.map((u) => u.name).join("、");
    if (missingYearNotices.length > 0) {
      mdBlocks.push(`\n> **年份缺口提示**：${missingYearNotices.join(" ")}`);
    }
    mdBlocks.push(
      `\n> **库覆盖口径说明**：站内目录共 ${coverage.directorySchoolCount} 所高校（剔除国家线后 ${coverage.threeYearNonNationalOfficialCount} 所满足 2024–2026 每年存在官方来源记录，国家线与第三方参考均单独标注）。数据与 [考研详情页](/kaoyan) 逐条一致。`
    );

    const formattedMarkdown = mdBlocks.join("\n");
    const summaryList = allHits
      .map((h) => `${h.department} ${h.majorName} ${h.year}年 ${h.cutoffScore}分(${h.lineType})`)
      .slice(0, 6)
      .join("；");

    return {
      tool: toolName,
      label: "查询站内考研复试线库",
      ok: true,
      summary:
        allHits.length > 0
          ? `按生效条件查到「${uniNames}」共 ${allHits.length} 条记录：${summaryList}`
          : `「${uniNames}」在所选年份/条件下暂无对应记录（${missingYearNotices.join(" ") || "请放宽年份或专业筛选"}）`,
      data: {
        appliedFilters,
        coverage,
        missingYearNotices,
        matchedUniversities: targetUnis.map((u) => u.name),
        records: allHits,
        formattedMarkdown,
        nextStepRoute: "/studio?track=kaoyan",
      },
      citations: Array.from(
        new Set(
          allHits
            .filter((h) => h.sourceUrl)
            .map((h) => `${h.sourceName} (${h.sourceUrl})`)
        )
      ),
    };
  }

  if (toolName === "configure_stage_rehearsal") {
    const mode = String(args.mode || "interview");
    const isDefense = mode === "defense";
    return {
      tool: toolName,
      label: "配置演练舞台策略",
      ok: true,
      summary: isDefense
        ? "已规划 5 分钟竞赛答辩控时方案（评委追问 + 画中画镜头）"
        : `已规划 15 分钟「${ctx.activeTargetJob?.company || "大厂"}」模拟压力面（STAR 深挖 + 实时视线追踪）`,
      data: {
        route: isDefense ? "/studio?mode=defense" : "/studio",
        recommendedPreset: isDefense ? "5 分钟竞赛答辩" : "15 分钟大厂一面",
        recommendedStyle: isDefense ? "竞赛答辩评委" : "大厂技术压力官",
      },
    };
  }

  return {
    tool: toolName,
    label: "未知工具",
    ok: false,
    summary: `工具 ${toolName} 未注册`,
    data: {},
  };
}

/**
 * Production Async MCP Tool Executor:
 * Uses Dual-Mode Hybrid RAG (BM25 + Dense Embedding RRF with caching & strict whitelist)
 * on retrieval tools, gracefully degrading to offline sparse BM25 with explicit mode metadata.
 */
export async function executeFlowStageMcpToolAsync(
  toolName: string,
  args: Record<string, unknown>,
  ctx: AgentToolContext
): Promise<McpToolExecutionResult> {
  if (toolName === "retrieve_evidence") {
    const pCase = resolvePracticeCase(args, ctx);
    const query = String(args.query || "").trim() || pCase.title;
    const topK = Math.max(1, Math.min(8, Number(args.topK || 5)));
    const ragDocs = practiceDocsToRagDocuments(pCase.documents, {
      excludeDemo: !pCase.isDemoSample,
    });

    const dual = await retrieveRagChunksDualMode(ragDocs, query, {
      topK,
      apiKey: ctx.apiKey,
      baseUrl: ctx.baseUrl,
      embeddingModel: ctx.embeddingModel,
      allowServerFallback: ctx.allowServerFallback,
      excludeDemo: !pCase.isDemoSample,
      ownerId: ctx.ownerId,
    });

    const matchedAnchors = dual.results
      .map((h) => {
        const existing = pCase.anchors.find(
          (a) => a.docId === h.docId && a.pageOrSlide === (h.pageNumber || 1)
        );
        return (
          existing ?? {
            anchorId: h.chunkId,
            docId: h.docId,
            docTitle: h.docTitle,
            docVersion: pCase.materialVersion,
            sourceType: h.sourceOrigin === "demo_sample" ? "demo_sample" : "user_doc",
            pageOrSlide: h.pageNumber || 1,
            region: h.heading || `第 ${h.pageNumber || 1} 页`,
            excerpt: h.content,
            contentHash: h.chunkId,
          }
        );
      })
      .filter((a, idx, arr) => arr.findIndex((x) => x.anchorId === a.anchorId) === idx);

    const whitelistIds = matchedAnchors.map((a) => a.anchorId);
    const modeLabel =
      dual.mode === "hybrid_dense_bm25"
        ? "双模混合检索（向量+BM25 RRF）"
        : "稀疏 BM25 回退检索";

    return {
      tool: toolName,
      label: "检索授权材料原文证据",
      ok: true,
      summary:
        matchedAnchors.length > 0
          ? `命中 ${matchedAnchors.length} 条可解析原文锚点（${modeLabel}）`
          : `在授权材料范围内未找到与「${query.slice(0, 24)}」匹配的原文依据（${modeLabel}）`,
      data: {
        caseId: pCase.id,
        isDemoSample: pCase.isDemoSample,
        retrievalMode: dual.mode,
        fallbackReason: dual.fallbackReason,
        whitelistIds,
        anchors: matchedAnchors,
        hits: dual.results,
      },
      citations: matchedAnchors.map(
        (a) => `${a.anchorId} (${a.docTitle} P${a.pageOrSlide})`
      ),
    };
  }

  if (toolName === "retrieve_personal_knowledge") {
    const query =
      typeof args.query === "string" && args.query.trim()
        ? args.query.trim()
        : ctx.activeTargetJob?.title || ctx.jdText?.slice(0, 120) || "核心项目 性能优化";
    const docs = ctx.ragDocs ?? [];
    const dual = await retrieveRagChunksDualMode(docs, query, {
      topK: 5,
      apiKey: ctx.apiKey,
      baseUrl: ctx.baseUrl,
      embeddingModel: ctx.embeddingModel,
      allowServerFallback: ctx.allowServerFallback,
      ownerId: ctx.ownerId,
    });

    if (dual.results.length === 0) {
      return {
        tool: toolName,
        label: "个人知识库混合 RAG 检索",
        ok: true,
        summary:
          docs.length === 0
            ? "知识库暂无文档（可上传实验报告或项目 README）"
            : "当前知识库未命中强相关片段",
        data: {
          hits: [],
          retrievalMode: dual.mode,
          fallbackReason: dual.fallbackReason,
          whitelistIds: [],
        },
        citations: [],
      };
    }

    const demoHits = dual.results.filter((h) => h.sourceOrigin === "demo_sample");
    const userHits = dual.results.filter((h) => h.sourceOrigin === "user_upload");
    const modeTag =
      dual.mode === "hybrid_dense_bm25" ? "双模向量+BM25" : "稀疏 BM25 回退";
    const summary =
      userHits.length === 0
        ? `[${modeTag}] 找到 ${demoHits.length} 条演示材料，最高相关度 ${dual.results[0].score}%`
        : demoHits.length > 0
        ? `[${modeTag}] 命中 ${userHits.length} 条用户材料 + ${demoHits.length} 条演示材料（最高 ${dual.results[0].score}%）`
        : `[${modeTag}] 召回 ${userHits.length} 条用户上传材料证据（最高 ${dual.results[0].score}%）`;

    return {
      tool: toolName,
      label: "个人知识库混合 RAG 检索",
      ok: true,
      summary,
      data: {
        hits: dual.results,
        userHitCount: userHits.length,
        demoHitCount: demoHits.length,
        retrievalMode: dual.mode,
        rerankMethod: dual.rerankMethod,
        queryRewrite: dual.queryRewrite,
        fallbackReason: dual.fallbackReason,
        whitelistIds: dual.whitelistIds,
      },
      citations: dual.results.map((h) => h.citation),
    };
  }

  // External MCP Tool 1: Real GitHub Public REST API Project Claim Verifier
  if (toolName === "verify_github_project_claims") {
    const rawRepo = String(args.repoUrl || ctx.resume?.github || "").trim();
    const match = rawRepo.match(
      /(?:github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?(?:[/?#\s)]|$)/i
    );
    if (!match) {
      return {
        tool: toolName,
        label: "GitHub 仓库真实性核验",
        ok: false,
        summary: "请提供有效的 GitHub 仓库路径（如 github.com/owner/repo）",
        data: { rawInput: rawRepo },
      };
    }

    const owner = match[1];
    const repo = match[2];
    const claimedList = String(args.claimedTechs || "")
      .split(/[,，、/\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "User-Agent": "FlowStage-MCP-Verifier/1.0",
      };
      if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      }

      const [repoResp, langResp] = await Promise.all([
        fetch(`https://api.github.com/repos/${owner}/${repo}`, {
          headers,
          signal: controller.signal,
        }),
        fetch(`https://api.github.com/repos/${owner}/${repo}/languages`, {
          headers,
          signal: controller.signal,
        }),
      ]);

      if (!repoResp.ok) {
        return {
          tool: toolName,
          label: "GitHub 仓库真实性核验",
          ok: false,
          summary: `无法访问仓库 ${owner}/${repo}（GitHub HTTP ${repoResp.status}，可能为私有仓库、拼写有误或触发匿名限流）`,
          data: { owner, repo, status: repoResp.status, externalSource: "api.github.com" },
        };
      }

      const repoJson = (await repoResp.json()) as {
        full_name?: string;
        html_url?: string;
        description?: string;
        stargazers_count?: number;
        forks_count?: number;
        language?: string;
        pushed_at?: string;
        license?: { spdx_id?: string };
      };
      const langJson = langResp.ok
        ? ((await langResp.json()) as Record<string, number>)
        : {};
      const totalBytes = Object.values(langJson).reduce((a, b) => a + b, 0) || 1;
      const languages = Object.entries(langJson)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([lang, bytes]) => ({
          language: lang,
          sharePct: Number(((bytes / totalBytes) * 100).toFixed(1)),
        }));

      const repoLangNames = languages.map((l) => l.language.toLowerCase());
      const unverifiedClaimed = claimedList.filter(
        (tech) => !repoLangNames.some((rl) => rl.includes(tech.toLowerCase()) || tech.toLowerCase().includes(rl))
      );

      const url = repoJson.html_url || `https://github.com/${owner}/${repo}`;
      return {
        tool: toolName,
        label: "GitHub 仓库真实性核验",
        ok: true,
        summary: `已实时核验 ${repoJson.full_name || `${owner}/${repo}`}：主语言 ${
          languages.map((l) => `${l.language}(${l.sharePct}%)`).slice(0, 3).join(" / ") ||
          repoJson.language ||
          "未知"
        }，Stars ${repoJson.stargazers_count ?? 0}，最近提交 ${(repoJson.pushed_at || "").slice(0, 10) || "未知"}`,
        data: {
          externalSource: "api.github.com",
          fullName: repoJson.full_name,
          url,
          description: repoJson.description || "",
          stars: repoJson.stargazers_count ?? 0,
          forks: repoJson.forks_count ?? 0,
          license: repoJson.license?.spdx_id || "未声明",
          pushedAt: repoJson.pushed_at || "",
          languages,
          unverifiedClaimedTechs: unverifiedClaimed,
        },
        citations: [`GitHub 实测仓库 (${url})`],
      };
    } catch {
      return {
        tool: toolName,
        label: "GitHub 仓库真实性核验",
        ok: false,
        summary: `当前网络环境无法直连 api.github.com 核验 ${owner}/${repo}（已优雅降级，建议答辩前核对仓库语言占比与近期 Commit 记录）。`,
        data: { owner, repo, externalSource: "api.github.com", offlineFallback: true },
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // External MCP Tool 2: Real OpenAlex Open Academic Literature Search
  if (toolName === "search_academic_literature") {
    const query = String(args.query || "").trim();
    const limit = Math.max(1, Math.min(5, Number(args.limit || 4)));
    if (!query) {
      return {
        tool: toolName,
        label: "OpenAlex 学术文献检索",
        ok: false,
        summary: "请提供需要检索的论文主题或英文关键词",
        data: {},
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const apiUrl = `https://api.openalex.org/works?search=${encodeURIComponent(
        query
      )}&per-page=${limit}&sort=cited_by_count:desc&select=id,title,publication_year,cited_by_count,doi,primary_location`;
      const resp = await fetch(apiUrl, {
        headers: {
          Accept: "application/json",
          "User-Agent": "FlowStage-MCP-Academic/1.0 (mailto:flowstage@edu.example)",
        },
        signal: controller.signal,
      });

      if (!resp.ok) {
        return {
          tool: toolName,
          label: "OpenAlex 学术文献检索",
          ok: false,
          summary: `OpenAlex 学术接口返回 HTTP ${resp.status}，请稍后重试或换用英文专业术语检索。`,
          data: { externalSource: "api.openalex.org", status: resp.status },
        };
      }

      const payload = (await resp.json()) as {
        results?: {
          id?: string;
          title?: string;
          publication_year?: number;
          cited_by_count?: number;
          doi?: string;
          primary_location?: { source?: { display_name?: string } };
        }[];
      };
      const papers = (payload.results ?? []).slice(0, limit).map((w) => ({
        title: w.title || "Untitled",
        year: w.publication_year ?? null,
        citedBy: w.cited_by_count ?? 0,
        venue: w.primary_location?.source?.display_name || "Academic Venue",
        url: w.doi || w.id || "",
      }));

      return {
        tool: toolName,
        label: "OpenAlex 学术文献检索",
        ok: true,
        summary:
          papers.length > 0
            ? `已从 OpenAlex 检索到 ${papers.length} 篇高引学术文献（最高被引 ${papers[0].citedBy} 次：${papers[0].title.slice(0, 48)}）`
            : `未在 OpenAlex 命中与「${query.slice(0, 30)}」直接匹配的文献，建议使用更精准的英文检索词。`,
        data: {
          externalSource: "api.openalex.org",
          query,
          papers,
        },
        citations: papers
          .filter((p) => p.url)
          .map((p) => `${p.title.slice(0, 36)} (${p.year ?? ""}) (${p.url})`),
      };
    } catch {
      return {
        tool: toolName,
        label: "OpenAlex 学术文献检索",
        ok: false,
        summary: `当前网络环境无法直连 api.openalex.org（离线降级，建议在联网环境下自动拉取顶会基线文献对照）。`,
        data: { externalSource: "api.openalex.org", query, offlineFallback: true },
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return executeFlowStageMcpTool(toolName, args, ctx);
}
