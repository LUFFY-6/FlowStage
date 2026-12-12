/**
 * Unified Data Model for FlowStage Six-Track Evidence-Driven Practice Loop
 * Supports: defense, interview (career), kaoyan, baoyan, kaogong, abroad
 */

export type PracticeScenario =
  | "defense"
  | "interview"
  | "kaoyan"
  | "baoyan"
  | "kaogong"
  | "abroad";

export type EvidenceSourceType =
  | "user_doc"
  | "user_statement"
  | "demo_sample"
  | "site_public";

export type ClaimSupportStatus =
  | "supported"
  | "partial"
  | "uncovered"
  | "conflict";

export type JudgeNextAction =
  | "probe_condition"
  | "switch_topic"
  | "record_gap_and_retake"
  | "clarify"
  | "conclude";

export type JudgeSourceMode = "online_llm" | "site_data" | "local_bank";

export type InputDeviceMode = "voice_cam" | "voice_only" | "text_only";

export interface SourceAnchor {
  anchorId: string;
  docId: string;
  docTitle: string;
  docVersion: string;
  sourceType: EvidenceSourceType;
  pageOrSlide: number;
  region?: string;
  excerpt: string;
  contentHash: string;
  needsConfirmation?: boolean;
  externalUrl?: string;
}

export interface PracticeSlide {
  page: number;
  title: string;
  subtitle?: string;
  bullets: string[];
  highlightMetric?: string;
  speakerNotes?: string;
  accentColor?: string;
}

export interface PracticeDocument {
  docId: string;
  title: string;
  format: "PDF" | "MD" | "TXT" | "PPTX";
  version: string;
  contentHash: string;
  sourceType: EvidenceSourceType;
  uploadedAt: string;
  isScanned?: boolean;
  needsConfirmationPages?: number[];
  pages: {
    pageNumber: number;
    heading?: string;
    text: string;
    confirmed?: boolean;
  }[];
}

export interface ChartEvidence {
  chartId: string;
  slidePage: number;
  title: string;
  objectName: string;
  xAxis: string;
  yAxis: string;
  unit: string;
  dataSource: string;
  points: { label: string; value: number; note?: string }[];
  confirmedByUser: boolean;
}

export interface Claim {
  claimId: string;
  slidePage: number;
  originalText: string;
  metricValue?: string;
  metricUnit?: string;
  comparisonCondition?: string;
  evidenceIds: string[];
  supportStatus: ClaimSupportStatus;
  missingFields: string[];
  conflictNote?: string;
  likelyJudgeQuestion: string;
  rubricKey: string;
  priority: "P0" | "P1" | "P2";
  manualOverride?: boolean;
}

export interface RubricDimension {
  key: string;
  label: string;
  maxScore: number;
  description: string;
}

export interface ToolTraceItem {
  tool: string;
  label: string;
  args: Record<string, unknown>;
  status: "started" | "finished" | "error" | "reused";
  durationMs: number;
  summary: string;
  evidenceIds?: string[];
}

export interface TurnDimensionScores {
  evidence: number; // 0..4
  accuracy: number; // 0..4
  expression: number; // 0..4
}

export interface PracticeTurn {
  turnId: string;
  caseId: string;
  roundIndex: number;
  claimId?: string;
  question: string;
  rubricKey: string;
  userAnswer: string;
  draftRewrite?: string;
  rewriteConfirmed?: boolean;
  startTimeSec: number;
  endTimeSec: number;
  slidePage: number;
  slideDwellSec?: number;
  nextAction: JudgeNextAction;
  reasonCode: string;
  businessSummary: string;
  followUpQuestion: string;
  evidenceIds: string[];
  missingFields: string[];
  scores: TurnDimensionScores;
  toolTrace: ToolTraceItem[];
  sourceMode: JudgeSourceMode;
  sourceLabel: string;
  inputMode: InputDeviceMode;
  cameraMeasured: boolean;
  voiceMeasured: boolean;
  wpm?: number | null;
  eyeContactPct?: number | null;
  materialVersion: string;
  rubricVersion: string;
  createdAt: string;
  isDemoRecord?: boolean;
}

export interface PracticeFinding {
  findingId: string;
  caseId: string;
  claimId: string;
  turnId: string;
  title: string;
  category:
    | "missing_baseline"
    | "missing_condition"
    | "conflict"
    | "overclaim"
    | "expression";
  severity: "high" | "medium" | "low";
  slidePage: number;
  startTimeSec: number;
  endTimeSec: number;
  evidenceIds: string[];
  missingFields: string[];
  businessSummary: string;
  recommendedRewrite: string;
  status: "open" | "partially_improved" | "resolved";
}

export interface RetakeComparison {
  retakeId: string;
  findingId: string;
  claimId: string;
  baseTurnId: string;
  retakeTurnId: string;
  question: string;
  rubricKey: string;
  sameMaterialVersion: boolean;
  sameRubricVersion: boolean;
  beforeScores: TurnDimensionScores;
  afterScores: TurnDimensionScores;
  beforeAnswer: string;
  afterAnswer: string;
  improvedDimensions: string[];
  unchangedGapDimensions: string[];
  verdictSummary: string;
  createdAt: string;
}

export interface PracticeCase {
  id: string;
  owner: string;
  scenario: PracticeScenario;
  roleTitle: string;
  title: string;
  subtitle: string;
  isDemoSample: boolean;
  sampleKey?: "defense" | "interview" | "kaoyan";
  materialVersion: string;
  rubricVersion: string;
  currentProgress: "audit" | "stage" | "replay" | "retake_done";
  slides: PracticeSlide[];
  documents: PracticeDocument[];
  anchors: SourceAnchor[];
  charts: ChartEvidence[];
  claims: Claim[];
  turns: PracticeTurn[];
  findings: PracticeFinding[];
  retakes: RetakeComparison[];
  updatedAt: string;
}

export const DEFENSE_RUBRIC_VERSION = "rubric-defense-v2.0";
export const INTERVIEW_RUBRIC_VERSION = "rubric-interview-v2.0";
export const KAOYAN_RUBRIC_VERSION = "rubric-kaoyan-v1.0";
export const BAOYAN_RUBRIC_VERSION = "rubric-baoyan-v1.0";
export const KAOGONG_RUBRIC_VERSION = "rubric-kaogong-v1.0";
export const ABROAD_RUBRIC_VERSION = "rubric-abroad-v1.0";

export function getRubricVersionForScenario(scenario: PracticeScenario): string {
  switch (scenario) {
    case "interview":
      return INTERVIEW_RUBRIC_VERSION;
    case "kaoyan":
      return KAOYAN_RUBRIC_VERSION;
    case "baoyan":
      return BAOYAN_RUBRIC_VERSION;
    case "kaogong":
      return KAOGONG_RUBRIC_VERSION;
    case "abroad":
      return ABROAD_RUBRIC_VERSION;
    default:
      return DEFENSE_RUBRIC_VERSION;
  }
}

export const SCENARIO_RUBRICS: Record<PracticeScenario, RubricDimension[]> = {
  defense: [
    {
      key: "evidence_traceability",
      label: "证据可追溯性",
      maxScore: 4,
      description: "指标是否有同条件基线、测试配置与可定位的原始报告页码支撑。",
    },
    {
      key: "boundary_accuracy",
      label: "表达准确性与边界交代",
      maxScore: 4,
      description: "是否严格区分已测结果与未测降幅，避免夸大或口头编造未验证条件。",
    },
    {
      key: "defense_structure",
      label: "答辩结构与回应效率",
      maxScore: 4,
      description: "是否先结论后依据、紧扣评委追问焦点并清晰陈述下一步补证方案。",
    },
  ],
  interview: [
    {
      key: "jd_evidence_fit",
      label: "岗位要求与经历证据匹配",
      maxScore: 4,
      description: "是否用真实项目原文、指标口径与本人职责回应目标岗位要求（JD）。",
    },
    {
      key: "boundary_accuracy",
      label: "量化口径与个人贡献边界",
      maxScore: 4,
      description: "是否如实交代基线、测试环境和个人贡献边界，不夸大未测指标。",
    },
    {
      key: "star_structure",
      label: "STAR 面试表达结构",
      maxScore: 4,
      description: "情境、任务、关键技术权衡与可核验结果是否逻辑连贯。",
    },
  ],
  kaoyan: [
    {
      key: "major_depth",
      label: "专业课原理与目标方向契合",
      maxScore: 4,
      description: "是否紧扣所报考院系与专业核心课程原理作答，结合自身项目实践。",
    },
    {
      key: "boundary_accuracy",
      label: "实事求是与研究边界",
      maxScore: 4,
      description: "对未掌握的细分方向是否坦诚说明边界并给出清晰的补齐思路。",
    },
    {
      key: "defense_structure",
      label: "复试问答条理性",
      maxScore: 4,
      description: "结论清晰、层次分明，贴合导师复试追问节奏。",
    },
  ],
  baoyan: [
    {
      key: "personal_contribution",
      label: "个人科研贡献清晰度",
      maxScore: 4,
      description: "是否明确区分本人独立完成部分与课题组/合作者工作，并可回溯材料依据。",
    },
    {
      key: "boundary_accuracy",
      label: "实验方法与局限交代",
      maxScore: 4,
      description: "能否客观说明实验基线、消融验证及当前方案的局限性。",
    },
    {
      key: "advisor_alignment",
      label: "导师研究方向契合度",
      maxScore: 4,
      description: "是否把既有科研积累自然迁移至目标导师课题组的研究方向。",
    },
  ],
  kaogong: [
    {
      key: "policy_grounding",
      label: "报考岗位实务与政策依据",
      maxScore: 4,
      description: "作答是否贴合招录机关职能定位、公告条件与基层实务逻辑。",
    },
    {
      key: "boundary_accuracy",
      label: "原则边界与可行性",
      maxScore: 4,
      description: "提出对策是否合法合规、落地可行，避免空喊口号。",
    },
    {
      key: "structured_logic",
      label: "结构化答题框架",
      maxScore: 4,
      description: "是否按「站位表态 → 原因拆解 → 分层对策 → 长效机制」清晰展开。",
    },
  ],
  abroad: [
    {
      key: "statement_grounding",
      label: "Statement & Program Grounding",
      maxScore: 4,
      description: "Answers align directly with claims in the Personal Statement / SoP and target curriculum.",
    },
    {
      key: "boundary_accuracy",
      label: "Intellectual Honesty & Specifics",
      maxScore: 4,
      description: "Clearly specifies personal ownership, dataset/evaluation scope, and honest limitations.",
    },
    {
      key: "english_fluency",
      label: "Academic English Structure",
      maxScore: 4,
      description: "Clear topic sentence, concise transitions, and concrete academic justification.",
    },
  ],
};

export interface ScenarioUiCopy {
  trackLabel: string;
  roleTitle: string;
  pageHeading: string;
  pageSubtitle: string;
  primaryUploadLabel: string;
  secondaryUploadLabel: string;
  auditTableTitle: string;
  auditTableSubtitle: string;
  materialCardLabel: string;
  slidePanelTitle: string;
  sourcePanelTitle: string;
  questionPrefix: string;
  answerPlaceholder: string;
  retakePlaceholder: string;
  retakeExampleLabel: string;
  retakeExampleText: string;
  quickBranches: {
    label: string;
    tone: "amber" | "emerald" | "sky";
    text: string;
  }[];
  isEnglish?: boolean;
}

export const SCENARIO_UI_COPY: Record<PracticeScenario, ScenarioUiCopy> = {
  defense: {
    trackLabel: "竞赛答辩",
    roleTitle: "技术评委",
    pageHeading: "竞赛答辩 · 材料体检与证据追问",
    pageSubtitle: "上传课件和项目报告，AI 评委按证据追问，练完定位到原文和你的回答",
    primaryUploadLabel: "上传课件",
    secondaryUploadLabel: "上传项目报告",
    auditTableTitle: "答辩前材料体检表（按追问风险排序）",
    auditTableSubtitle: "点击主张同步定位课件页与报告原文；支持手工调整证据后直接上台演练",
    materialCardLabel: "答辩课件 / 主材料",
    slidePanelTitle: "① 课件原页定位",
    sourcePanelTitle: "③ 报告依据原文与缺口处理",
    questionPrefix: "当前技术评委提问",
    answerPlaceholder: "输入你的答辩回答（或开启语音转写；无摄像头纯文字同样可完整评分）…",
    retakePlaceholder: "例如：在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照。",
    retakeExampleLabel: "填入答辩诚实改述参考",
    retakeExampleText: "在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照",
    quickBranches: [
      {
        label: "① 只报结果：「我们快了 30%」",
        tone: "amber",
        text: "我们快了 30%",
      },
      {
        label: "② 给条件+限定结论（70 ms，待对照）",
        tone: "emerald",
        text: "在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照",
      },
      {
        label: "③ 坦诚未验证：「还没做过对照」",
        tone: "sky",
        text: "还没做过对照",
      },
    ],
  },
  interview: {
    trackLabel: "求职面试",
    roleTitle: "面试官",
    pageHeading: "求职面试 · 简历与岗位要求匹配演练",
    pageSubtitle: "简历经历 + 岗位要求（JD）→ 按项目原文证据追问 → 复盘定位原句 → 同题 60 秒复练",
    primaryUploadLabel: "上传简历 / 项目文档",
    secondaryUploadLabel: "上传项目原文 / JD",
    auditTableTitle: "简历经历与岗位要求匹配表（按面试深挖风险排序）",
    auditTableSubtitle: "点击任意经历主张，同步定位简历句子与项目实测原文，支持手工调整佐证后直接进入面试",
    materialCardLabel: "简历经历与岗位要求（JD）",
    slidePanelTitle: "① 简历经历与岗位要求定位",
    sourcePanelTitle: "③ 项目原文依据与口径缺口",
    questionPrefix: "当前面试官提问",
    answerPlaceholder: "输入你的面试回答（说明本人职责、测试环境与基线口径；纯文字同样可完整评分）…",
    retakePlaceholder: "例如：我独立负责按需加载重构，在生产构建冷缓存下测得 LCP 1.8 秒、JS 420 KB；重构前仅在开发模式测过，45% 提速还需同口径复测。",
    retakeExampleLabel: "填入求职诚实改述参考",
    retakeExampleText:
      "我独立负责首屏按需加载重构，在项目原文第 1 页的生产构建冷缓存和 Fast 4G 条件下测得 LCP 1.8 秒、JS 体积 420 KB；重构前仅在开发模式测过，45% 提速比例还需补测同口径基线",
    quickBranches: [
      {
        label: "① 只报结果：「首屏加载提速 45%」",
        tone: "amber",
        text: "我做了前端性能优化，首屏加载速度提升了 45%，体验好很多。",
      },
      {
        label: "② 交代测试环境、个人贡献与基线边界",
        tone: "emerald",
        text: "我独立负责首屏按需加载重构，在项目原文第 1 页的生产构建冷缓存和 Fast 4G 条件下测得 LCP 1.8 秒、JS 体积 420 KB；重构前仅在开发模式测过，45% 提速比例还需补测同口径基线",
      },
      {
        label: "③ 坦诚未做同口径对照",
        tone: "sky",
        text: "坦诚说，重构前没在生产构建下测过同口径基线。",
      },
    ],
  },
  kaoyan: {
    trackLabel: "考研复试",
    roleTitle: "考研复试导师",
    pageHeading: "考研复试 · 目标专业与公告核验演练",
    pageSubtitle: "携带选定院校与专业公告进入复试模拟，结合专业课原理与个人经历按依据追问",
    primaryUploadLabel: "上传复试简历 / 作品",
    secondaryUploadLabel: "上传课程笔记 / 报告",
    auditTableTitle: "目标专业复试考察点与材料核查表",
    auditTableSubtitle: "核对目标院校专业复试线公告，点击任意考察点进入专业课与项目追问",
    materialCardLabel: "报考院校专业与复试要点",
    slidePanelTitle: "① 目标专业与考察要点",
    sourcePanelTitle: "③ 官方公告与佐证原文",
    questionPrefix: "当前复试导师提问",
    answerPlaceholder: "输入你的考研复试回答（结合专业核心原理、本科课程或个人项目实测依据）…",
    retakePlaceholder: "结合该专业核心原理与本人实操项目作答，明确区分已做验证与待深入研究方向。",
    retakeExampleLabel: "填入复试结构化改述参考",
    retakeExampleText:
      "针对该专业方向，我在本科课程与项目中独立实现了核心模块并在测试集上验证了基础指标；对于更复杂的分布式扩展问题目前仅完成了文献调研，期待在研究生阶段继续深入。",
    quickBranches: [
      {
        label: "① 泛泛而谈无具体依据",
        tone: "amber",
        text: "我对这个专业很感兴趣，平时成绩也不错，项目效果提升了 30%。",
      },
      {
        label: "② 结合专业原理、项目实测与研究边界",
        tone: "emerald",
        text: "针对报考专业的核心方向，我结合公告考察重点在测试环境下独立完成了核心算法复现并记录了实测指标，对于未开展的大规模对照实验会在复试后补齐验证。",
      },
      {
        label: "③ 坦诚尚无对应实验验证",
        tone: "sky",
        text: "坦诚说这块实验我目前还没做过对照验证。",
      },
    ],
  },
  baoyan: {
    trackLabel: "保研夏令营",
    roleTitle: "保研夏令营导师",
    pageHeading: "保研夏令营 · 科研贡献与导师方向追问",
    pageSubtitle: "基于科研经历与目标导师方向生成深度追问，复盘标明个人贡献与材料依据缺口",
    primaryUploadLabel: "上传学术简历 / 论文",
    secondaryUploadLabel: "上传实验记录 / 报告",
    auditTableTitle: "科研经历与个人贡献核验表",
    auditTableSubtitle: "重点核查科研项目中的本人独立贡献、基线对照与导师课题契合度",
    materialCardLabel: "科研经历与目标导师方向",
    slidePanelTitle: "① 科研经历与目标方向",
    sourcePanelTitle: "③ 科研材料原文与贡献缺口",
    questionPrefix: "当前夏令营导师提问",
    answerPlaceholder: "输入你的回答（明确区分本人独立负责模块与团队分工，说明实验条件与局限）…",
    retakePlaceholder: "例如：在该课题中我独立负责数据清洗与基线模型复现（消融实验见记录第 1 页），创新模块由师兄主导，我计划围绕该局限继续开展后续研究。",
    retakeExampleLabel: "填入保研个人贡献诚实改述参考",
    retakeExampleText:
      "在这项科研经历中，我独立负责实验管线搭建与基线复现，在记录第 1 页的测试条件下完成了定量对比；核心理论推导由课题组高年级同学主导，目前方案在跨分布泛化上仍缺少对照实验，这也正是我申请贵组想深入探索的方向。",
    quickBranches: [
      {
        label: "① 笼统汇报团队成果（未分清个人贡献）",
        tone: "amber",
        text: "我们课题组发了论文，模型准确率提升了 20%，效果非常好。",
      },
      {
        label: "② 清晰界定本人贡献、实验条件与方法局限",
        tone: "emerald",
        text: "在这项科研经历中，我独立负责实验管线搭建与基线复现，在记录第 1 页测试条件下完成了定量对比；核心理论推导由合作者主导，当前在跨分布泛化上仍缺对照实验。",
      },
      {
        label: "③ 坦诚尚未完成消融对照",
        tone: "sky",
        text: "坦诚说这一部分的消融实验我们还没做过对照。",
      },
    ],
  },
  kaogong: {
    trackLabel: "考公结构化面试",
    roleTitle: "公考结构化考官",
    pageHeading: "考公选岗与结构化面试 · 公告条件核查与实战演练",
    pageSubtitle: "先核对招录公告原文、硬性报考条件与人工确认项，再进入岗位对应的结构化面试追问",
    primaryUploadLabel: "上传职位表 / 公告",
    secondaryUploadLabel: "上传政策素材笔记",
    auditTableTitle: "招录公告条件与结构化高频考点核查表",
    auditTableSubtitle: "明确硬性报考门槛与需人工核验项，点击考点进入针对性结构化问答",
    materialCardLabel: "招录岗位公告与报考条件",
    slidePanelTitle: "① 岗位公告条件与面试题干",
    sourcePanelTitle: "③ 公告原文与需人工确认项",
    questionPrefix: "当前结构化考官提问",
    answerPlaceholder: "输入你的结构化答题思路（可按「立足岗位定位 → 拆解矛盾 → 分层落实 → 长效机制」作答）…",
    retakePlaceholder: "结合该招录机关职责定位与公告要求，给出依法依规、可落地的分层处理方案。",
    retakeExampleLabel: "填入结构化分层答题参考",
    retakeExampleText:
      "立足该招录机关的服务与监管职能，我认为应坚持依法依规与群众导向并重：第一，第一时间核实公告及政策原文并向群众说明办理边界；第二，梳理流程堵点并协同跨部门建立限时反馈机制；第三，对于超出本级权限的事项如实记录并按程序上报，不越权表态。",
    quickBranches: [
      {
        label: "① 空泛表态缺少落地举措",
        tone: "amber",
        text: "这个问题非常重要，我会努力做好工作，提升群众满意度 30%。",
      },
      {
        label: "② 紧扣机关职能、依法依规且分层落地",
        tone: "emerald",
        text: "立足招录公告中该岗位的基层服务与监管职责，在政策条件约束下我会先核查事实依据，再分短期响应与长效制度两步落实，对超出权限的条款如实说明并按程序请示。",
      },
      {
        label: "③ 坦诚某项基层条件需人工核实",
        tone: "sky",
        text: "坦诚说明，关于这项细分政策的执行口径我目前还没做过实地核对，报到前会优先对照官方公告确认。",
      },
    ],
  },
  abroad: {
    trackLabel: "出国留学英文面",
    roleTitle: "Admissions Interviewer",
    pageHeading: "Overseas Mock Interview · Statement-Grounded English Practice",
    pageSubtitle: "Practice English admissions questions directly from your target program & Personal Statement, with exact sentence-level replay and 60s retake",
    primaryUploadLabel: "Upload CV / Statement",
    secondaryUploadLabel: "Upload SoP / Transcript",
    auditTableTitle: "Statement Claims & Admissions Probe Audit",
    auditTableSubtitle: "Select a claim from your Personal Statement / SoP to inspect the exact source sentence and launch an English follow-up interview",
    materialCardLabel: "Target Program & Personal Statement",
    slidePanelTitle: "① Target Program & Statement Excerpt",
    sourcePanelTitle: "③ Exact Statement Sentence & Gap Audit",
    questionPrefix: "Admissions Interviewer Question",
    answerPlaceholder: "Type your English response (clarify personal ownership, evaluation setup, and honest limitations; text-only is fully scored)...",
    retakePlaceholder: "e.g., In my statement paragraph 1, I independently built the evaluation pipeline on the test benchmark, though cross-domain generalization still requires a controlled baseline study.",
    retakeExampleLabel: "Insert Honest Academic English Revision",
    retakeExampleText:
      "Referring to Paragraph 1 of my Personal Statement, I independently designed the evaluation pipeline under the stated test conditions; however, we have not yet run a controlled baseline on external datasets, which is exactly the research gap I hope to address in your program.",
    quickBranches: [
      {
        label: "① Vague headline claim only",
        tone: "amber",
        text: "My project improved performance by 45% and got great results.",
      },
      {
        label: "② Specific ownership, conditions & honest scope",
        tone: "emerald",
        text: "Referring to Paragraph 1 of my Personal Statement, I independently built the benchmark pipeline under the stated test conditions, while noting that a controlled baseline on external datasets still needs further validation.",
      },
      {
        label: "③ Candidly admit unverified baseline",
        tone: "sky",
        text: "To be honest, we have not run a controlled baseline comparison yet.",
      },
    ],
    isEnglish: true,
  },
};
