/**
 * Genuine Rubric-Aware Content Evaluator (P0-1)
 *
 * Evaluates a candidate's answer against the ACTUAL current question across 3 dimensions:
 *  1) Question Relevance (题目契合度: domain & prompt concept alignment; rejects off-topic filler & unrelated domains like fitness/weather)
 *  2) Argument Structure (论证结构: causal reasoning, concrete actions, trade-offs; rewards sound unquantified answers fairly)
 *  3) Verifiable Evidence (可核验证据: distinguishes "有材料支持" / "用户自述" / "证据不足"; detects negation & admitted fabrication -> 0 evidence score)
 */

export type EvidenceTier =
  | "material_supported"
  | "self_reported"
  | "insufficient";

export const EVIDENCE_TIER_LABEL: Record<EvidenceTier, string> = {
  material_supported: "有材料支持",
  self_reported: "用户自述",
  insufficient: "证据不足",
};

export interface ContentEvaluationAudit {
  relevanceScore: number; // 0..100
  argumentScore: number; // 0..100
  evidenceScore: number; // 0..100
  contentOverall: number; // 0..100
  isOffTopic: boolean;
  isFabricated: boolean;
  evidenceTier: EvidenceTier;
  evidenceTierLabel: string;
  matchedQuote: string | null;
  quoteSupports: string;
  strengths: string[];
  gaps: string[];
  missingEvidence: string[];
  summaryNote: string;
}

const STOP_TOKENS = new Set([
  "今天", "天气", "真好", "你好", "哈哈", "测试", "随便", "不知道", "没有", "就是",
  "然后", "这个", "那个", "我们", "你们", "他们", "可以", "应该", "非常", "比较",
  "一下", "一个", "什么", "怎么", "为什么", "如果", "因为", "所以", "但是", "而且",
  "如何", "哪些", "进行", "通过", "使用", "工作", "问题", "情况", "时候", "自己",
  "以及", "或者", "关于", "对于", "方面", "主要", "核心", "具体", "实际", "过程",
]);

function extractKeyTokens(text: string): string[] {
  const lower = text.toLowerCase();
  const out = new Set<string>();
  const eng = lower.match(/[a-z][a-z0-9.+#_-]{1,20}/g) ?? [];
  for (const w of eng) {
    if (w.length >= 2) out.add(w);
  }
  const cnRuns = lower.match(/[\u4e00-\u9fa5]{2,}/g) ?? [];
  for (const run of cnRuns) {
    for (let i = 0; i < run.length - 1; i++) {
      const bg = run.slice(i, i + 2);
      if (!STOP_TOKENS.has(bg)) out.add(bg);
    }
  }
  return Array.from(out);
}

function computeRepetitionRatio(text: string): number {
  const clean = text.replace(/[\s，。！？、,.!?;；：:]/g, "");
  if (clean.length < 12) return 0;
  const bigrams: string[] = [];
  for (let i = 0; i < clean.length - 1; i++) {
    bigrams.push(clean.slice(i, i + 2));
  }
  const unique = new Set(bigrams).size;
  return 1 - unique / Math.max(1, bigrams.length);
}

// Explicit fabrication / unmeasured admission patterns
const FABRICATION_RE =
  /(随手编|瞎编|编造|编出来|是编的|编的|胡编|胡说|拍脑袋|假数据|造假|杜撰|虚构|蒙的|猜的|随便填|随便写|没测过|没有测过|从未测|未实测|没压测|没有压测|根本没测|我没做过|没实际做|凭空|假的)/i;

// Unrelated everyday / lifestyle domains that frequently contain numbers & action words ("跑步5公里减重5%")
const OFF_TOPIC_LIFESTYLE_RE =
  /(健身|跑步|深蹲|卧推|撸铁|减肥|减重|体脂|增肌|胸肌|腹肌|哑铃|有氧|无氧|蛋白粉|饮食|食谱|做饭|炒菜|天气|旅游|打游戏|王者荣耀|吃鸡|追剧|看电影|逛街|养猫|养狗|星座)/i;

// Question domain clusters so relevance checks whether the answer actually stays in the question's domain
const DOMAIN_CLUSTERS: { id: string; qRe: RegExp; aRe: RegExp }[] = [
  {
    id: "frontend_perf",
    qRe: /(前端|首屏|lcp|fcp|inp|cls|渲染|白屏|包体积|懒加载|虚拟滚动|react|vue|next|浏览器|hydration|性能|卡顿|帧率|fps|缓存|sendbeacon|crdt|yjs)/i,
    aRe: /(前端|首屏|lcp|fcp|inp|cls|ttfb|dom|渲染|白屏|拆包|分包|tree.?shaking|懒加载|预加载|preload|prefetch|虚拟滚动|骨架屏|ssr|csr|cdn|gzip|brotli|webp|avif|缓存|http|react|vue|fiber|memo|usememo|lighthouse|performance|devtools|长任务|回流|重绘|内存泄漏|卡顿|帧率|fps|接口|网络|请求|弱网|3g|4g|p95|p99|ms|毫秒|延迟|耗时|sendbeacon|yjs|crdt)/i,
  },
  {
    id: "backend_system",
    qRe: /(后端|高并发|吞吐|qps|tps|mysql|redis|kafka|微服务|分布式|jvm|gc|锁|事务|缓存穿透|击穿|雪崩|接口|延迟|数据库|索引)/i,
    aRe: /(后端|并发|吞吐|qps|tps|mysql|innodb|mvcc|索引|慢查询|redis|缓存|布隆|互斥锁|kafka|mq|队列|限流|熔断|降级|分库分表|线程池|jvm|gc|锁|事务|压测|jmeter|wrk|p95|p99|延迟|耗时|错误率|可用性|sla)/i,
  },
  {
    id: "ai_rag",
    qRe: /(大模型|llm|rag|agent|向量|召回|重排|rerank|幻觉|prompt|微调|lora|transformer|kv.?cache|算法|模型|消融|准确率|f1)/i,
    aRe: /(模型|llm|rag|检索|分块|chunk|bm25|向量|embedding|rerank|重排|幻觉|引用|prompt|微调|lora|sft|评测|recall|precision|f1|消融|基线|baseline|对照组|样本|token|延迟|推理|kv.?cache|量化|数据集)/i,
  },
  {
    id: "design_ux",
    qRe: /(视觉|设计|版式|品牌|规范|动效|交互|ui|ux|figma|走查|组件库|色彩|排版|海报|作品集)/i,
    aRe: /(视觉|设计|版式|栅格|网格|字体|层级|留白|色彩|对比度|品牌|规范|design.?system|token|组件库|动效|交互|可用性|figma|走查|还原度|交付|切图|标注|评审|迭代|受众|用户反馈|点击率|转化)/i,
  },
  {
    id: "product_biz",
    qRe: /(产品|需求|留存|转化|增长|商业化|prd|优先级|用户痛点|ab.?test|北极星|护栏指标|竞品|mvp)/i,
    aRe: /(产品|需求|场景|痛点|用户|留存|转化|活跃|dau|mau|漏斗|ab.?测试|灰度|北极星|护栏指标|优先级|排期|mvp|迭代|复盘|访谈|问卷|埋点|商业化|roi)/i,
  },
  {
    id: "kaogong",
    qRe: /(公务员|报考|动机|基层|群众|窗口|投诉|舆情|应急|组织|调研|政策|窗口服务|突发|履职|政府|部门|执法|政务)/i,
    aRe: /(群众|基层|服务|政务|政策|履职|岗位|职责|担当|为民|调研|走访|沟通|安抚|核实|上报|联动|预案|处置|舆情|公开|透明|长效机制|法规|流程|合规|窗口|投诉|责任|初心|价值)/i,
  },
  {
    id: "academic_defense",
    qRe: /(论文|科研|课题|实验|答辩|创新点|消融|对照组|导师|研究|保研|考研|留学|motivation|research|methodology|limitation)/i,
    aRe: /(论文|科研|课题|实验|方法|假设|变量|对照组|消融|基线|数据集|样本|显著性|指标|误差|局限|改进|架构|系统|模块|复现|专利|开源|research|method|baseline|ablation|dataset|evaluation|limitation|contribution|motivation|professor|lab)/i,
  },
];

const ACTION_REASONING_RE =
  /(负责|主导|设计|实现|优化|搭建|引入|采用|对比|权衡|定位|排查|重构|解决|拆解|制定|推动|协调|验证|分析|通过|因此|从而|导致|首先|其次|最后|第一|第二|先.*再|针对|为了|避免|保证|提升|降低|安抚|核实|上报|联动|designed|built|implemented|compared|reduced|improved|analyzed|because|therefore|first|second)/i;

const QUANT_METRIC_RE =
  /(\d+(?:\.\d+)?\s*(?:%|ms|毫秒|秒|s\b|倍|万|千|人|次|个|帧|页|qps|tps|fps|mb|gb|kb|条|例|组)|p95|p99|lcp|fcp|inp)/i;

const TEST_CONDITION_RE =
  /(lighthouse|chrome\s*devtools|performance|devtools|弱网|fast\s*3g|4g|压测|jmeter|wrk|ab\s*测试|对照组|消融|样本量|\d+\s*(?:次|个|组|份|人|并发).*?(?:采|测|压|样本|请求)|测试环境|真实线上|灰度|监控|埋点|统计口径|p95|p99|报告|第\s*\d+\s*页|日志|benchmark|evaluation\s*set)/i;

const BEFORE_AFTER_RE =
  /(从\s*\d+(?:\.\d+)?\s*(?:ms|毫秒|秒|s|%|mb|kb|fps)?\s*(?:降到|降至|降为|降低到|提升到|提至|缩短到|优化到|压缩到|->|→|到|至)\s*\d+|优化前.*优化后|改造前.*改造后|上线前.*上线后|对比.*基线|原方案.*新方案|before.*after)/i;

export function evaluateAnswerContent(params: {
  questionPrompt: string;
  answerText: string;
  referenceKeywords?: string[];
  rubricPoints?: string[];
  track?: string;
}): ContentEvaluationAudit {
  const raw = (params.answerText || "").trim();
  const cleanLen = raw.replace(/\s+/g, "").length;
  const promptCombined = [
    params.questionPrompt || "",
    ...(params.referenceKeywords || []),
    ...(params.rubricPoints || []),
  ].join(" ");

  const promptTokens = extractKeyTokens(promptCombined);
  const answerTokens = extractKeyTokens(raw);
  const answerSet = new Set(answerTokens);
  const overlapTokens = promptTokens.filter((t) => answerSet.has(t));

  const repRatio = computeRepetitionRatio(raw);
  const isFabricated = FABRICATION_RE.test(raw);

  // Detect question's active domain clusters
  const matchedClusters = DOMAIN_CLUSTERS.filter((c) =>
    c.qRe.test(promptCombined)
  );
  const answerHitsQuestionDomain =
    matchedClusters.length > 0
      ? matchedClusters.some((c) => c.aRe.test(raw))
      : DOMAIN_CLUSTERS.some((c) => c.aRe.test(raw));

  // Off-topic lifestyle check: if answer talks about gym/running/weather/etc. while question does not
  const promptMentionsLifestyle = OFF_TOPIC_LIFESTYLE_RE.test(promptCombined);
  const answerMentionsLifestyle = OFF_TOPIC_LIFESTYLE_RE.test(raw);
  const lifestyleOffTopic =
    answerMentionsLifestyle &&
    !promptMentionsLifestyle &&
    !answerHitsQuestionDomain &&
    overlapTokens.length < 2;

  const isOffTopic =
    lifestyleOffTopic ||
    (overlapTokens.length === 0 && !answerHitsQuestionDomain) ||
    (repRatio > 0.55 && !answerHitsQuestionDomain);

  const hasActionReasoning = ACTION_REASONING_RE.test(raw);
  const hasQuantMetric = !isFabricated && QUANT_METRIC_RE.test(raw);
  const hasTestCondition = !isFabricated && TEST_CONDITION_RE.test(raw);
  const hasBeforeAfter = !isFabricated && BEFORE_AFTER_RE.test(raw);

  // Extract the most illustrative verbatim quote from the user's answer
  const sentences = raw
    .split(/[。！？\n.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
  const pickSentence = (): string => {
    if (isFabricated) {
      return (
        sentences.find((s) => FABRICATION_RE.test(s)) ||
        sentences[0] ||
        raw.slice(0, 64)
      );
    }
    if (isOffTopic) {
      return (
        sentences.find((s) => OFF_TOPIC_LIFESTYLE_RE.test(s)) ||
        sentences[0] ||
        raw.slice(0, 64)
      );
    }
    return (
      sentences.find((s) => BEFORE_AFTER_RE.test(s) || TEST_CONDITION_RE.test(s)) ||
      sentences.find((s) => QUANT_METRIC_RE.test(s)) ||
      sentences.find((s) => ACTION_REASONING_RE.test(s)) ||
      sentences[0] ||
      raw.slice(0, 64)
    );
  };
  const matchedQuote = pickSentence().slice(0, 72) || null;

  // Compute scores cleanly for all 4 cases:
  // Case A: Admitted fabrication / unmeasured ("我没测过，P95是随手编的") -> evidenceScore = 0
  // Case B: Off-topic ("健身跑步5公里减重5%" / "今天天气真好") -> all 3 scores low (~12..24)
  // Case C: Sound unquantified answer -> good relevance & argument (~74..85), modest evidence (~36..44)
  // Case D: Sound answer with test conditions & before/after metrics -> high across all 3 (~85..95)
  let relevanceScore = 20;
  let argumentScore = 20;
  let evidenceScore = 0;
  let evidenceTier: EvidenceTier = "insufficient";
  let quoteSupports = "";

  const strengths: string[] = [];
  const gaps: string[] = [];
  const missingEvidence: string[] = [];

  if (isFabricated) {
    relevanceScore = answerHitsQuestionDomain || overlapTokens.length > 0 ? 32 : 18;
    argumentScore = 18;
    evidenceScore = 0;
    evidenceTier = "insufficient";
    quoteSupports =
      "该原话自述未实测或指标系编造，不构成有效事实支撑（证据分计 0 分）";
    gaps.push(
      `检测到未实测或自述编造数据（原话：「${matchedQuote}」），编造的指标不计入证据分`
    );
    missingEvidence.push(
      "严禁编造指标；请改为陈述真实做过的排查动作、测试环境与实测数据，未测过的项应如实说明待验证方案"
    );
  } else if (isOffTopic) {
    relevanceScore = Math.max(12, 22 - Math.round(repRatio * 14));
    argumentScore = Math.max(14, 24 - Math.round(repRatio * 12));
    evidenceScore = 10;
    evidenceTier = "insufficient";
    quoteSupports = lifestyleOffTopic
      ? "该原话属于与当前题目无关的生活/健身话题，不支持任何专业结论"
      : "该原话未命中当前题目考察领域，不支持有效论证";
    gaps.push(
      `回答偏离当前题目考察点（原话：「${matchedQuote}」），未回应题目核心问题`
    );
    if (repRatio > 0.45) {
      gaps.push("检测到高比例重复表达，缺少有效信息增量");
    }
    missingEvidence.push(
      "请紧扣当前题干重新作答：说明对应专业场景、个人采取的具体方案与可复核结果"
    );
  } else {
    // On-topic professional answer
    const domainBonus = answerHitsQuestionDomain ? 28 : 10;
    const overlapBonus = Math.min(24, overlapTokens.length * 6);
    relevanceScore = Math.min(
      96,
      44 + domainBonus + overlapBonus - (repRatio > 0.4 ? 14 : 0)
    );

    const hasMultiStep = /(首先|其次|最后|第一|第二|一方面|另一方面|同时|并且|从而|因此)/.test(
      raw
    );
    argumentScore = Math.min(
      94,
      42 +
        (hasActionReasoning ? 26 : 0) +
        (hasMultiStep ? 12 : 0) +
        (answerHitsQuestionDomain ? 10 : 0) +
        (cleanLen >= 40 ? 4 : 0) -
        (repRatio > 0.4 ? 14 : 0)
    );

    if (hasQuantMetric && hasTestCondition && hasBeforeAfter) {
      evidenceScore = Math.min(96, 86 + (overlapTokens.length >= 2 ? 8 : 4));
      evidenceTier = "material_supported";
      quoteSupports =
        "该原话同时包含测试条件与优化前后对比数据，支持「有材料/实测口径支撑」结论";
      strengths.push(
        `提供了带测试条件与前后基线对比的可核验证据（原话：「${matchedQuote}」 → 支持方案收益结论）`
      );
    } else if (hasQuantMetric && (hasTestCondition || hasBeforeAfter)) {
      evidenceScore = 76;
      evidenceTier = hasTestCondition ? "material_supported" : "self_reported";
      quoteSupports = hasTestCondition
        ? "该原话给出了测试口径或工具，支持当前结论，补充优化前后双端数据可进一步增强说服力"
        : "该原话为用户自述的前后量化变化，支持初步结果结论，但尚缺测试环境与样本量口径";
      strengths.push(
        `包含量化结果或测试口径（原话：「${matchedQuote}」 → ${
          hasTestCondition ? "支持实测方法可信度" : "属于用户自述收益"
        }）`
      );
      if (!hasTestCondition) {
        missingEvidence.push("补充测试条件、工具（如 Lighthouse/压测脚本）与样本量口径");
      }
      if (!hasBeforeAfter) {
        missingEvidence.push("补充优化前后的基准值对比（例如从 X 降至 Y）");
      }
    } else if (hasQuantMetric) {
      evidenceScore = 58;
      evidenceTier = "self_reported";
      quoteSupports =
        "该原话仅为用户自述的单一数字指标，缺少测试条件与优化前基线";
      strengths.push(`提及了量化数字（原话：「${matchedQuote}」，属于用户自述）`);
      missingEvidence.push("补充优化前基线值、测试环境与统计口径（均值/P95）");
    } else {
      // Valid, reasonable, unquantified answer: still gets good relevance & argument, honest evidence feedback
      evidenceScore = 36;
      evidenceTier = "insufficient";
      quoteSupports =
        "该原话支持「切题且方案思路合理」的论证结论，但未提供量化指标或实测材料";
      strengths.push(
        `思路切题且具体方案合理（原话：「${matchedQuote}」 → 支持题目契合与论证结构）`
      );
      gaps.push("当前回答合理但未量化，缺少可核验的测试条件与优化前后数据支撑");
      missingEvidence.push(
        "补充具体测试条件（如设备/网络/样本量）及优化前后的对比数据或真实案例结果"
      );
    }

    if (hasActionReasoning) {
      strengths.push("包含清晰的执行动作或方案权衡链路");
    } else {
      gaps.push("缺少个人主导的具体执行动作或方案对比权衡");
      missingEvidence.push("补充「对比了哪些备选方案、为何采用当前方案」的论证过程");
    }
  }

  // Weighted overall: fabricated or off-topic answers stay unmistakably low
  const contentOverall = isFabricated
    ? Math.round(relevanceScore * 0.25 + argumentScore * 0.25 + evidenceScore * 0.5)
    : Math.round(relevanceScore * 0.35 + argumentScore * 0.3 + evidenceScore * 0.35);

  const evidenceTierLabel = EVIDENCE_TIER_LABEL[evidenceTier];

  const summaryNote = isFabricated
    ? `检测到自述编造/未实测数据（证据分 0 · 契合 ${relevanceScore} · 论证 ${argumentScore}）`
    : isOffTopic
    ? `判定为偏题/无关回答（契合 ${relevanceScore} · 论证 ${argumentScore} · 证据 ${evidenceScore}）`
    : `内容三维评估（${evidenceTierLabel}）：契合 ${relevanceScore} · 论证 ${argumentScore} · 证据 ${evidenceScore}`;

  return {
    relevanceScore,
    argumentScore,
    evidenceScore,
    contentOverall,
    isOffTopic,
    isFabricated,
    evidenceTier,
    evidenceTierLabel,
    matchedQuote,
    quoteSupports,
    strengths:
      strengths.length > 0
        ? strengths
        : isFabricated || isOffTopic
        ? []
        : ["已提交作答文本，可进一步补充具体做法与验证口径"],
    gaps,
    missingEvidence,
    summaryNote,
  };
}
