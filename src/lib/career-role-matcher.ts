import type { StudioQuestion } from "@/data/mocks/studio-mock";

export type CareerRoleFamily = "frontend" | "ai" | "product" | "general";

export interface RoleMatchResult {
  family: CareerRoleFamily;
  label: string;
  matchedBy: "title" | "primary_duty" | "fallback_general";
  reason: string;
}

const TITLE_PATTERNS: { family: CareerRoleFamily; label: string; re: RegExp }[] = [
  {
    family: "product",
    label: "产品经理题组",
    re: /(产品经理|产品策划|策略产品|AI\s*产品|商业化产品|产品实习|Product\s*Manager|\bPM\b)/i,
  },
  {
    family: "ai",
    label: "AI 算法题组",
    re: /(AI\s*算法|算法工程师|机器学习|深度学习|大模型|LLM|NLP|计算机视觉|\bCV\b|推荐算法|搜广推|多模态算法|AIGC\s*算法)/i,
  },
  {
    family: "frontend",
    label: "前端工程题组",
    re: /(前端开发|前端工程师|Web\s*前端|大前端|全栈前端|小程序开发|Frontend|Front-End)/i,
  },
];

// Explicit non-engineering / specialized titles that MUST go to general behavioral + role scenario
const EXPLICIT_UNKNOWN_TITLE_RE =
  /(视觉设计|UI\s*设计|UX\s*设计|交互设计|平面设计|品牌设计|美术|运营|市场|公关|人力|HR|财务|法务|行政|编辑|策划|销售)/i;

/**
 * 严格按优先级匹配求职题组：
 * 1) 明确岗位标题（最高优先级，绝不被 JD 中的协作技能如 Java/Redis/React 覆盖）
 * 2) 主要职责与主技能（剔除「协作/配合/加分项」语句后再匹配）
 * 3) 未知/非研发岗位或无强命中时走通用行为题与岗位场景题
 */
export function matchCareerRoleFamily(params: {
  jobTitle?: string;
  jdText?: string;
  resumeTargetRole?: string;
}): RoleMatchResult {
  // Priority 1: Explicit Target Job Title (takes strict precedence over resumeTargetRole)
  const explicitJobTitle = (params.jobTitle || "").trim();
  const fallbackResumeRole = (params.resumeTargetRole || "").trim();
  const titleCandidates = explicitJobTitle
    ? [explicitJobTitle]
    : fallbackResumeRole
    ? [fallbackResumeRole]
    : [];

  for (const titleText of titleCandidates) {
    if (EXPLICIT_UNKNOWN_TITLE_RE.test(titleText)) {
      return {
        family: "general",
        label: "通用行为与岗位场景题组",
        matchedBy: "fallback_general",
        reason: `岗位「${titleText}」属于专项/非研发岗位，启用通用行为与岗位场景题组`,
      };
    }
    for (const rule of TITLE_PATTERNS) {
      if (rule.re.test(titleText)) {
        return {
          family: rule.family,
          label: rule.label,
          matchedBy: "title",
          reason: `按明确岗位标题「${titleText}」命中 ${rule.label}`,
        };
      }
    }
  }

  // Priority 2: Primary Duties & Core Skills (strip collaboration / bonus clauses first)
  const rawJd = (params.jdText || "").trim();
  if (rawJd) {
    const primaryClauses = rawJd
      .split(/[。；;\n]+/)
      .filter(
        (line) =>
          line.trim().length > 0 &&
          !/(协作|配合|对接|加分|优先|了解即可|沟通)/.test(line)
      )
      .join(" ");

    for (const rule of TITLE_PATTERNS) {
      if (rule.re.test(primaryClauses)) {
        return {
          family: rule.family,
          label: rule.label,
          matchedBy: "primary_duty",
          reason: `按岗位核心职责命中 ${rule.label}（已排除协作与加分项干扰）`,
        };
      }
    }
  }

  return {
    family: "general",
    label: "通用行为与岗位场景题组",
    matchedBy: "fallback_general",
    reason: "未匹配到特定研发/产品题组，启用通用行为题与岗位场景题",
  };
}

export function buildCareerPresetQuestions(params: {
  family: CareerRoleFamily;
  companyName: string;
  roleName: string;
  topProjectName: string;
  topProjectHighlight: string;
}): StudioQuestion[] {
  const { family, companyName, roleName, topProjectName, topProjectHighlight } = params;
  const audience = `${companyName} · ${roleName}`;

  if (family === "frontend") {
    return [
      {
        id: "career-fe-q1",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: `前端题组 · 简历项目深挖`,
        tag: "前端架构与渲染",
        title: "核心前端项目性能与状态一致性深挖",
        question: `围绕你简历里的「${topProjectName}」（${topProjectHighlight}），请拆解你在前端渲染性能优化或复杂状态同步里最关键的一次工程取舍，你是怎么定位瓶颈并验证收益的？`,
        assessmentFocus: "考察浏览器渲染管线、状态管理边界与可验证的性能定位方法",
        observableRubric: [
          "明确指出优化前的具体瓶颈与复现条件（如长任务、重排重绘或网络阻塞）",
          "说明至少两种备选前端方案的权衡理由",
          "给出可复核的度量口径（如 FCP/LCP/INP 或帧率，而非口头形容）",
        ],
        followUpTriggers: [
          {
            pattern: "下降|提升|优化|ms|秒|%",
            probe: "你提到的性能提升是和哪个基准版本对比的？统计的是平均值还是 P95/P99，测试设备和样本量是多少？",
          },
        ],
        coachKeywords: [
          { keyword: "瓶颈定位工具", detail: "Performance / Profiler / Web Vitals" },
          { keyword: "方案取舍", detail: "说明为何不用其他实现" },
          { keyword: "验证口径", detail: "对比基线与分位指标" },
        ],
        targetDurationSec: 120,
      },
      {
        id: "career-fe-q2",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "前端题组 · 跨端协作与工程化",
        tag: "前后端契约与容错",
        title: "前后端协作契约与弱网/异常兜底设计",
        question: `在「${roleName}」日常与后端团队联调协作时，如果接口出现超时、字段变更或高并发重试导致的竞态覆盖，你在前端层会如何设计类型契约、请求取消与降级兜底？`,
        assessmentFocus: "考察工程化协作意识、异步竞态治理与前端健壮性设计",
        observableRubric: [
          "清楚解释异步竞态（AbortController / 请求序号 / 状态机）处理",
          "给出接口异常时的用户可见降级策略与重试边界",
          "体现前后端契约协作思路而非孤立写页面",
        ],
        followUpTriggers: [
          {
            pattern: "重试|缓存|降级",
            probe: "如果用户弱网下连续点击提交按钮，你的重试机制如何防止重复下单或脏写？",
          },
        ],
        coachKeywords: [
          { keyword: "竞态取消", detail: "AbortController / 版本号校验" },
          { keyword: "异常分级", detail: "超时 / 4xx / 5xx 差异化提示" },
          { keyword: "可观测性", detail: "错误上报与链路追踪" },
        ],
        targetDurationSec: 110,
      },
      {
        id: "career-fe-q3",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "前端题组 · 业务场景题",
        tag: "复杂交互设计",
        title: "大列表与高频交互页面的卡顿治理",
        question: `假设「${companyName}」需要上线一个支持万级数据筛选、实时编辑与多端适配的控制台页面，你会如何规划组件拆分、虚拟滚动与首屏分包加载？`,
        assessmentFocus: "考察复杂业务场景下的前端架构拆解能力",
        observableRubric: [
          "区分首屏加载成本与运行时交互卡顿两类问题",
          "给出组件边界与状态颗粒度控制方案",
          "提及移动端/窄屏与键盘可访问性兼容",
        ],
        followUpTriggers: [],
        coachKeywords: [
          { keyword: "动态分包", detail: "按路由与重型模块懒加载" },
          { keyword: "虚拟列表", detail: "可视区渲染与高度估算" },
          { keyword: "渲染隔离", detail: "避免局部输入触发整表重渲" },
        ],
        targetDurationSec: 120,
      },
    ];
  }

  if (family === "ai") {
    return [
      {
        id: "career-ai-q1",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "AI 算法题组 · 模型与评测深挖",
        tag: "算法方案与消融",
        title: "核心 AI 项目建模假设、基线对比与消融实验",
        question: `围绕你简历里的「${topProjectName}」，请说明你的任务定义、选取的基线模型是什么？你的改进点在离线评测集上带来了怎样的指标变化，有没有做消融实验验证各模块贡献？`,
        assessmentFocus: "考察建模严谨性、基线公平性与消融实验设计能力",
        observableRubric: [
          "清晰说明输入输出、损失函数或检索/推理链路",
          "给出同数据集同口径的基线对比而非孤立报数",
          "能指出至少一个失败案例（Bad Case）及其根因",
        ],
        followUpTriggers: [
          {
            pattern: "准确率|召回|下降|提升|%",
            probe: "这个提升是在什么数据分布与样本量下测出的？有没有划分时间/分布外测试集排除数据泄漏？",
          },
        ],
        coachKeywords: [
          { keyword: "公平基线", detail: "同数据同算力口径对比" },
          { keyword: "消融验证", detail: "拆解单个改动的净收益" },
          { keyword: "Bad Case", detail: "分析典型失效样本与上限" },
        ],
        targetDurationSec: 130,
      },
      {
        id: "career-ai-q2",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "AI 算法题组 · 推理与幻觉治理",
        tag: "线上推理与可控性",
        title: "大模型/算法线上延迟、成本与幻觉边界控制",
        question: `在「${roleName}」业务落地时，如果模型在真实长尾输入上出现幻觉、输出格式破坏或推理延迟超标，你会如何组合检索增强、结构化校验、缓存与降级策略？`,
        assessmentFocus: "考察 AI 工程化落地与可控生成边界意识",
        observableRubric: [
          "区分效果问题（召回/幻觉）与系统问题（P95 延迟/吞吐）",
          "提出可落地的格式校验、拒答阈值或人工兜底",
          "结合成本与精度给出线上 AB 实验思路",
        ],
        followUpTriggers: [],
        coachKeywords: [
          { keyword: "证据约束", detail: "RAG 召回阈值与无证据拒答" },
          { keyword: "结构校验", detail: "Schema 校验与失败回退" },
          { keyword: "延迟优化", detail: "量化/批处理/热点缓存权衡" },
        ],
        targetDurationSec: 120,
      },
      {
        id: "career-ai-q3",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "AI 算法题组 · 场景设计",
        tag: "数据闭环与迭代",
        title: "冷启动与线上反馈数据闭环设计",
        question: `如果「${companyName}」要从零搭建一个全新垂类场景的 AI 能力，初期标注数据很少，你会如何设计最小可行评测集、冷启动策略与后续线上数据飞轮？`,
        assessmentFocus: "考察数据中心 AI 思维与评测先行意识",
        observableRubric: [
          "先建高质量小规模黄金评测集再迭代方案",
          "明确区分合成数据与真实用户反馈的校验方式",
          "说明如何监控上线后的漂移与退化",
        ],
        followUpTriggers: [],
        coachKeywords: [
          { keyword: "黄金评测集", detail: "覆盖核心路径与反例" },
          { keyword: "错误归因", detail: "按错误类型驱动数据补采" },
          { keyword: "灰度监控", detail: "线上指标与回滚机制" },
        ],
        targetDurationSec: 120,
      },
    ];
  }

  if (family === "product") {
    return [
      {
        id: "career-pm-q1",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "产品经理题组 · 需求与价值判断",
        tag: "痛点定义与取舍",
        title: "代表项目需求拆解、优先级取舍与指标复盘",
        question: `结合你主导或参与的「${topProjectName}」，当时你们面临多个并行的功能需求，你是如何界定核心用户痛点、砍掉低价值需求，并用什么北极星指标验证上线结果的？`,
        assessmentFocus: "考察用户洞察、MVP 范围控制与指标闭环能力",
        observableRubric: [
          "清晰区分用户表层诉求与真实场景痛点",
          "说明至少一个被主动砍掉或延后的需求及理由",
          "给出可观察的上线指标及未达预期时的反思",
        ],
        followUpTriggers: [
          {
            pattern: "留存|转化|提升|%",
            probe: "这个指标变化是如何排除自然波动或外部推广干扰的？如果次周留存没有同步上涨，你会怎么排查？",
          },
        ],
        coachKeywords: [
          { keyword: "场景闭环", detail: "谁在什么时机遇到什么阻碍" },
          { keyword: "优先级矩阵", detail: "价值/成本/风险权衡" },
          { keyword: "归因复盘", detail: "区分核心指标与虚荣指标" },
        ],
        targetDurationSec: 120,
      },
      {
        id: "career-pm-q2",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "产品经理题组 · 跨团队推进",
        tag: "研发协作与冲突化解",
        title: "与研发/设计团队意见分歧时的推进策略",
        question: `在「${roleName}」工作中，如果你规划的关键交互方案被前端或后端团队评估为排期过长、技术风险高，同时业务方又要求如期上线，你会如何拆解方案并推动达成一致？`,
        assessmentFocus: "考察跨职能沟通、技术边界理解与务实拆解能力",
        observableRubric: [
          "先对齐业务目标与底线，而非强压排期",
          "提出分期上线（V1 核心体验 + V2 增强）的具体方案",
          "展示基于数据或原型验证的说服过程",
        ],
        followUpTriggers: [],
        coachKeywords: [
          { keyword: "目标对齐", detail: "回到核心指标与用户风险" },
          { keyword: "分期降级", detail: "保主链路、拆非核心动效" },
          { keyword: "成本透明", detail: "尊重工程评估并同步业务方" },
        ],
        targetDurationSec: 110,
      },
      {
        id: "career-pm-q3",
        track: "career",
        sourceType: "original_mock",
        audience,
        sourceRef: "产品经理题组 · 业务诊断",
        tag: "指标异动与方案设计",
        title: "核心漏斗转化骤降的诊断与改版思路",
        question: `假设「${companyName}」某核心功能的新用户首日完成率一周内下降了 15%，你会按照怎样的排查顺序定位根因，并在 48 小时内拿出第一版验证方案？`,
        assessmentFocus: "考察结构化拆解能力与实验验证思维",
        observableRubric: [
          "先排除埋点异常、渠道结构变化与线上 Bug",
          "按漏斗步骤定位流失节点并结合定性反馈",
          "给出低成本灰度验证方案与止损线",
        ],
        followUpTriggers: [],
        coachKeywords: [
          { keyword: "先查数据口径", detail: "排除埋点与渠道变化" },
          { keyword: "分群漏斗", detail: "按新老客/端型/版本细分" },
          { keyword: "小步灰度", detail: "先验证假设再全量改版" },
        ],
        targetDurationSec: 120,
      },
    ];
  }

  // General behavioral + role scenario pack (for Visual Design / Ops / unknown roles)
  const isVisualDesignRole = /(视觉|UI|UX|交互|平面|品牌|美术|动效|设计)/i.test(
    roleName
  );
  const projectMatchesDesign = /(视觉|设计|品牌|版式|海报|UI|UX|交互|组件|动效|作品集|figma)/i.test(
    topProjectName
  );
  const q1Question =
    isVisualDesignRole && !projectMatchesDesign
      ? `围绕「${companyName} · ${roleName}」的版式层级、品牌视觉规范与跨团队协作交付要求：假设需要为一次核心大促/产品发布搭建统一视觉规范并在前端高保真落地，你会如何制定网格、字体与色彩规范，并在视觉走查中保证还原度？`
      : `围绕「${roleName}」的核心能力要求，请介绍你最能代表自己水准的一段经历（如「${topProjectName}」）：你的具体职责边界是什么，最棘手的难题是如何解决的？`;

  return [
    {
      id: "career-gen-q1",
      track: "career",
      sourceType: "original_mock",
      audience,
      sourceRef:
        isVisualDesignRole && !projectMatchesDesign
          ? "视觉设计场景题 · 规范与协作交付"
          : "通用行为题 · 代表作复盘",
      tag:
        isVisualDesignRole && !projectMatchesDesign
          ? "版式与品牌规范交付"
          : "代表经历与个人贡献",
      title:
        isVisualDesignRole && !projectMatchesDesign
          ? "品牌视觉规范制定与跨端高保真交付场景"
          : "最具代表性作品/任务的个人贡献与复盘",
      question: q1Question,
      assessmentFocus: "考察岗位匹配度、个人真实贡献与结构化叙事能力",
      observableRubric: [
        "明确区分团队产出与个人独立负责的部分",
        "交代真实约束条件与方案演进过程",
        "给出可核验的结果与事后可改进之处",
      ],
      followUpTriggers: [],
      coachKeywords: [
        { keyword: "职责边界", detail: "明确「我做了什么」" },
        { keyword: "关键抉择", detail: "遇到阻碍时的判断依据" },
        { keyword: "复盘成长", detail: "如果重做会如何优化" },
      ],
      targetDurationSec: 120,
    },
    {
      id: "career-gen-q2",
      track: "career",
      sourceType: "original_mock",
      audience,
      sourceRef: "岗位场景题 · 需求冲突处理",
      tag: "跨方协作与专业坚持",
      title: "专业标准与业务紧急诉求冲突时的权衡",
      question: `在「${roleName}」实际工作中，如果合作方提出了一个你认为会损害最终体验或专业规范的修改意见，且交付截止时间很紧，你会如何沟通并给出替代方案？`,
      assessmentFocus: "考察职业沟通成熟度、专业底线与建设性解决问题能力",
      observableRubric: [
        "先理解对方诉求背后的业务目标而非情绪对抗",
        "提供兼顾工期与专业底线的备选方案",
        "用客观依据（用户反馈/规范/案例）推进共识",
      ],
      followUpTriggers: [],
      coachKeywords: [
        { keyword: "先共情目标", detail: "确认对方真正担心的问题" },
        { keyword: "方案对比", detail: "给出 A/B 方案利弊" },
        { keyword: "沉淀规范", detail: "避免同类分歧反复发生" },
      ],
      targetDurationSec: 110,
    },
    {
      id: "career-gen-q3",
      track: "career",
      sourceType: "original_mock",
      audience,
      sourceRef: "通用行为题 · 岗位适配与规划",
      tag: "岗位理解与入职准备",
      title: "对目标岗位的理解与前 90 天行动计划",
      question: `你如何理解「${companyName} · ${roleName}」这个岗位在团队中的核心价值？如果你顺利加入，前 90 天计划如何快速熟悉业务并交付第一项可验证成果？`,
      assessmentFocus: "考察岗位认知深度、自驱力与务实规划能力",
      observableRubric: [
        "结合岗位职责说出具体价值而非泛泛而谈",
        "前 30/60/90 天行动具体可衡量",
        "展现主动学习与跨团队融入意识",
      ],
      followUpTriggers: [],
      coachKeywords: [
        { keyword: "岗位核心价值", detail: "链接团队上下游产出" },
        { keyword: "分阶段目标", detail: "融入 → 交付 → 复盘" },
        { keyword: "高质量反问", detail: "聚焦团队当前核心挑战" },
      ],
      targetDurationSec: 100,
    },
  ];
}
