import type {
  DeckVisualStyle,
  PptDeckTemplate,
  PptSlideItem,
  PptThemeId,
} from "@/data/mocks/ppt-mock";

interface BlueprintSpec {
  id: string;
  category: string;
  name: string;
  description: string;
  visualStyle: DeckVisualStyle;
  theme: PptThemeId;
  eyebrowPrefix: string;
  coverTitle: string;
  coverSubtitle: string;
  coverBullets: string[];
  coverMetrics: { value: string; label: string }[];
  chapters: [string, string, string, string];
  painTitle: string;
  painRows: { dimension: string; before: string; after: string }[];
  bentoTitle: string;
  bentoSubtitle: string;
  bentoBullets: string[];
  bentoMetrics: { value: string; label: string }[];
  archTitle: string;
  archSubtitle: string;
  archNodes: string[];
  archBullets: string[];
  chartTitle: string;
  chartSubtitle: string;
  chartData: { label: string; value: number; unit?: string }[];
  chartBullets: string[];
  cardsTitle: string;
  cardsSubtitle: string;
  cardsBullets: string[];
  funnelTitle: string;
  funnelSubtitle: string;
  funnelBullets: string[];
  timelineTitle: string;
  timelineSteps: { phase: string; title: string; detail: string }[];
  deepTitle: string;
  deepSubtitle: string;
  deepBullets: string[];
  deepMetrics: { value: string; label: string }[];
  metricsTitle: string;
  metricsSubtitle: string;
  metricsCards: { value: string; label: string }[];
  metricsBullets: string[];
  riskTitle?: string;
  riskRows: { dimension: string; before: string; after: string }[];
  closingQuote: string;
  closingAuthor: string;
  closingBullets: string[];
}

function pickTemplateVisuals(spec: BlueprintSpec): {
  coverAsset: string;
  heroAsset: string;
  mockupAsset: string;
  deepDiagram: "architecture-layers" | "flywheel-loop" | "workflow-pipeline" | "neural-network" | "shield-security" | "growth-rocket";
  chartType: "line" | "radar" | "donut";
  galleryAssets: [string, string, string];
} {
  const cat = `${spec.category} ${spec.name}`;
  if (/论文|学术|保研|考研|组会/.test(cat)) {
    return {
      coverAsset: "academic-research-lab",
      heroAsset: "medical-bio-science",
      mockupAsset: "data-analytics-hud",
      deepDiagram: "neural-network",
      chartType: "radar",
      galleryAssets: ["academic-research-lab", "data-analytics-hud", "medical-bio-science"],
    };
  }
  if (/商业|BP|创业|增长/.test(cat)) {
    return {
      coverAsset: "business-strategy-growth",
      heroAsset: "smart-city-iot",
      mockupAsset: "software-product-workspace",
      deepDiagram: "flywheel-loop",
      chartType: "donut",
      galleryAssets: ["business-strategy-growth", "software-product-workspace", "team-collaboration"],
    };
  }
  if (/架构|工程|后端/.test(cat)) {
    return {
      coverAsset: "engineering-architecture",
      heroAsset: "security-privacy-shield",
      mockupAsset: "software-product-workspace",
      deepDiagram: "architecture-layers",
      chartType: "line",
      galleryAssets: ["engineering-architecture", "security-privacy-shield", "data-analytics-hud"],
    };
  }
  if (/求职|述职|实习/.test(cat)) {
    return {
      coverAsset: "team-collaboration",
      heroAsset: "university-defense-stage",
      mockupAsset: "software-product-workspace",
      deepDiagram: "workflow-pipeline",
      chartType: "radar",
      galleryAssets: ["software-product-workspace", "data-analytics-hud", "team-collaboration"],
    };
  }
  return {
    coverAsset: "ai-neural-core",
    heroAsset: "university-defense-stage",
    mockupAsset: "software-product-workspace",
    deepDiagram: "workflow-pipeline",
    chartType: "line",
    galleryAssets: ["software-product-workspace", "data-analytics-hud", "security-privacy-shield"],
  };
}

function buildFifteenSlideDeck(spec: BlueprintSpec): PptDeckTemplate {
  const s = (suffix: string, partial: Omit<PptSlideItem, "id">): PptSlideItem => ({
    id: `${spec.id}-${suffix}`,
    ...partial,
  });
  const vis = pickTemplateVisuals(spec);

  const slides: PptSlideItem[] = [
    // 01 Cover with curated visual
    s("01-cover", {
      layout: "cover",
      eyebrow: `${spec.eyebrowPrefix} · 01`,
      title: spec.coverTitle,
      subtitle: spec.coverSubtitle,
      bullets: spec.coverBullets,
      metrics: spec.coverMetrics,
      visual: {
        kind: "stock",
        assetId: vis.coverAsset,
        caption: spec.category,
        position: "right",
      },
      budgetSeconds: 30,
    }),
    // 02 TOC Roadmap
    s("02-toc", {
      layout: "toc-roadmap",
      eyebrow: "AGENDA · 汇报脉络",
      title: "整体议程与四段式核心叙事",
      subtitle: "从背景痛点、技术/方案创新、量化实测到落地演进的完整闭环",
      bullets: [
        `01 ${spec.chapters[0]}：厘清真实痛点与问题边界`,
        `02 ${spec.chapters[1]}：核心架构、创新机制与关键突破`,
        `03 ${spec.chapters[2]}：压测数据、对比实验与可验证收益`,
        `04 ${spec.chapters[3]}：商业/工程落地、风险治理与未来演进`,
      ],
      metrics: [
        { value: "15 页", label: "完整图文叙事" },
        { value: "4 大章", label: "递进论证脉络" },
        { value: "8 min", label: "建议汇报时长" },
      ],
      budgetSeconds: 25,
    }),
    // 03 Immersive Hero Visual Chapter 01
    s("03-sec1", {
      layout: "hero-image",
      eyebrow: "CHAPTER 01",
      title: spec.chapters[0],
      subtitle: "精准定义行业真痛点，用结构化对比锁定破局切入点",
      bullets: [
        "直击现有方案在效率、体验或成本上的结构性短板",
        "明确本次课题/项目的核心目标指标与约束边界",
      ],
      metrics: [
        { value: "01", label: "第一篇章" },
        { value: "痛点锁定", label: "真实需求锚点" },
        { value: "破局切入", label: "差异化价值" },
      ],
      visual: {
        kind: "stock",
        assetId: vis.heroAsset,
        caption: spec.chapters[0],
        position: "background",
      },
      budgetSeconds: 20,
    }),
    // 04 Comparison Table (Pain vs Solution)
    s("04-pain", {
      layout: "comparison",
      eyebrow: "PAIN POINTS · 现状对比",
      title: spec.painTitle,
      subtitle: "传统人工/旧方案与本方案在关键维度上的代差对比",
      bullets: spec.painRows.map((r) => `${r.dimension}：${r.before} → ${r.after}`),
      tableRows: spec.painRows,
      metrics: [
        { value: "3.6×", label: "综合效率提升" },
        { value: "0 妥协", label: "安全与体验兼得" },
      ],
      budgetSeconds: 45,
    }),
    // 05 Quadrant Competitive Matrix (breaks Bento monotony!)
    s("05-bento", {
      layout: "quadrant-matrix",
      eyebrow: "POSITIONING · 价值象限定位",
      title: spec.bentoTitle,
      subtitle: spec.bentoSubtitle,
      bullets: spec.bentoBullets,
      metrics: spec.bentoMetrics,
      quadrant: {
        xAxisLabel: "技术深度与工程可落地性",
        yAxisLabel: "场景契合与用户体验价值",
        quadrantLabels: ["高价值领跑区", "单点探索区", "传统低效区", "通用工具区"],
        points: [
          { label: "本方案", x: 88, y: 90, highlight: true },
          { label: "传统人工方案", x: 22, y: 32 },
          { label: "通用问答工具", x: 58, y: 46 },
          { label: "单点开源工具", x: 46, y: 66 },
        ],
      },
      budgetSeconds: 45,
    }),
    // 06 Section Divider 02
    s("06-sec2", {
      layout: "section-divider",
      eyebrow: "CHAPTER 02",
      title: spec.chapters[1],
      subtitle: "深入底层系统架构、关键算法模块与创新设计亮点",
      bullets: [
        "端到端分层解耦架构，兼顾高并发响应与可维护性",
        "将前沿方法转化为真实可运行的工程能力",
      ],
      metrics: [{ value: "02", label: "第二篇章" }],
      budgetSeconds: 15,
    }),
    // 07 Split Architecture Flow
    s("07-arch", {
      layout: "split-arch",
      eyebrow: "ARCHITECTURE · 总体架构",
      title: spec.archTitle,
      subtitle: spec.archSubtitle,
      archNodes: spec.archNodes,
      bullets: spec.archBullets,
      metrics: [
        { value: `${spec.archNodes.length} 层`, label: "核心解耦链路" },
        { value: "99.9%", label: "链路可用性" },
      ],
      budgetSeconds: 55,
    }),
    // 08 Product Mockup Showcase
    s("08-cards", {
      layout: "mockup-showcase",
      eyebrow: "SHOWCASE · 核心界面与三大突破",
      title: spec.cardsTitle,
      subtitle: spec.cardsSubtitle,
      bullets: spec.cardsBullets,
      metrics: [
        { value: "创新 01-03", label: "端到端核心体验闭环" },
      ],
      visual: {
        kind: "stock",
        assetId: vis.mockupAsset,
        caption: `${spec.category} · 实时产品演示视图`,
        position: "left",
      },
      budgetSeconds: 50,
    }),
    // 09 Deep Dive Split-Visual with Themed Vector Diagram
    s("09-deep", {
      layout: "split-visual",
      eyebrow: "DEEP DIVE · 关键机制图解",
      title: spec.deepTitle,
      subtitle: spec.deepSubtitle,
      bullets: spec.deepBullets,
      metrics: spec.deepMetrics,
      visual: {
        kind: "diagram",
        diagramType: vis.deepDiagram,
        caption: "核心协同工作流与模块闭环矢量示意",
        position: "right",
      },
      budgetSeconds: 50,
    }),
    // 10 Multi-Visual Gallery Chapter 03
    s("10-sec3", {
      layout: "visual-gallery",
      eyebrow: "CHAPTER 03 · 多维实景与证据视图",
      title: spec.chapters[2],
      subtitle: "拒绝空谈概念，用界面实景、实验基准与安全治理多视图说话",
      bullets: [
        "真实系统运行与交互演示视图",
        "多维消融与并发性能实测对比",
        "端云安全护栏与权限隔离验证",
      ],
      metrics: [{ value: "03", label: "第三篇章" }],
      visual: {
        kind: "stock",
        assetId: vis.galleryAssets[0],
        gallery: [
          { assetId: vis.galleryAssets[0], caption: "核心产品与业务闭环实景演示", tag: "VIEW 01" },
          { assetId: vis.galleryAssets[1], caption: "多维性能基准与量化实验实测", tag: "VIEW 02" },
          { assetId: vis.galleryAssets[2], caption: "隐私安全防线与规模化落地场景", tag: "VIEW 03" },
        ],
      },
      budgetSeconds: 30,
    }),
    // 11 Advanced Multi-Type Chart (Line / Radar / Donut varied by template!)
    s("11-chart", {
      layout: "chart-advanced",
      eyebrow: "BENCHMARK · 高阶数据实测",
      title: spec.chartTitle,
      subtitle: spec.chartSubtitle,
      chartType: vis.chartType,
      chartData: spec.chartData,
      bullets: spec.chartBullets,
      metrics: spec.chartData.slice(0, 2).map((d) => ({
        value: `${d.value}${d.unit || ""}`,
        label: d.label,
      })),
      budgetSeconds: 50,
    }),
    // 12 KPI Metrics Dashboard
    s("12-metrics", {
      layout: "metrics",
      eyebrow: "QUANTIFIED IMPACT · 成果仪表盘",
      title: spec.metricsTitle,
      subtitle: spec.metricsSubtitle,
      metrics: spec.metricsCards,
      bullets: spec.metricsBullets,
      budgetSeconds: 45,
    }),
    // 13 Split Visual Left-Image (Funnel / Adoption / Growth)
    s("13-funnel", {
      layout: "split-visual",
      eyebrow: "MODEL · 落地闭环与增长飞轮",
      title: spec.funnelTitle,
      subtitle: spec.funnelSubtitle,
      bullets: spec.funnelBullets,
      metrics: [
        { value: "4 层", label: "渐进闭环模型" },
        { value: "可持续", label: "长期增长飞轮" },
      ],
      visual: {
        kind: "diagram",
        diagramType: "growth-rocket",
        caption: "试点验证 → 规模推广阶梯增长路径",
        position: "left",
      },
      budgetSeconds: 40,
    }),
    // 14 Timeline & Risk Matrix
    s("14-timeline", {
      layout: "timeline",
      eyebrow: `CHAPTER 04 · ${spec.chapters[3]}`,
      title: spec.timelineTitle,
      subtitle: "从 MVP 验证到规模化落地的清晰里程碑与风险兜底",
      timelineSteps: spec.timelineSteps,
      bullets: spec.timelineSteps.map((t) => `${t.phase} ${t.title}：${t.detail}`),
      tableRows: spec.riskRows,
      metrics: [
        { value: `${spec.timelineSteps.length} 阶段`, label: "演进路线图" },
        { value: "100%", label: "关键节点可控" },
      ],
      budgetSeconds: 40,
    }),
    // 15 Quote & Q&A Closing with Atmospheric Visual
    s("15-closing", {
      layout: "quote-closing",
      eyebrow: "THANK YOU · Q&A",
      title: spec.closingQuote,
      subtitle: "感谢各位评委老师与听众的聆听 · 欢迎现场提问与交流",
      quoteAuthor: spec.closingAuthor,
      bullets: spec.closingBullets,
      metrics: [
        { value: "Q&A", label: "现场答辩交流" },
        { value: "Live", label: "支持实机演示" },
      ],
      visual: {
        kind: "stock",
        assetId: "minimal-future-horizon",
        position: "background",
      },
      budgetSeconds: 20,
    }),
  ];

  return {
    id: spec.id,
    category: spec.category,
    name: spec.name,
    description: spec.description,
    visualStyle: spec.visualStyle,
    theme: spec.theme,
    slides,
  };
}

export const PRESET_PPT_TEMPLATES: PptDeckTemplate[] = [
  // 1. 传智杯/大创竞赛路演 [Bento 科技网格风]
  buildFifteenSlideDeck({
    id: "tpl-competition-bento",
    category: "竞赛路演",
    name: "传智杯 / 挑战杯竞赛路演 · Bento 科技网格",
    description: "15 页完整国赛路演结构，强视觉密度、真实数据柱状图与架构流图",
    visualStyle: "bento-tech",
    theme: "aurora-obsidian",
    eyebrowPrefix: "COMPETITION ROADSHOW",
    coverTitle: "FlowStage：面向高校求职与答辩的多模态 AI 实训平台",
    coverSubtitle: "第十二届传智杯全国总决赛 · Web 全栈与 AI 应用赛道",
    coverBullets: [
      "参赛团队：心流演练场研发组 · 指导教师：计算机学院",
      "核心技术：SSE 流式 Agent + 标准 MCP 协议 + 端侧 MediaPipe + 本地 RAG",
      "产品定位：从岗位雷达、简历精修到实景演练的一体化闭环",
    ],
    coverMetrics: [
      { value: "6 大", label: "MCP 原子工具" },
      { value: "0 帧", label: "视频上传隐私保护" },
      { value: "待填入", label: "检索召回实测值 [示例位]" },
    ],
    chapters: ["行业痛点与破局", "多模态 AI 核心架构", "量化实测与对比", "商业价值与演进"],
    painTitle: "高校求职与答辩备战的四大结构性痛点",
    painRows: [
      { dimension: "简历与 JD 对齐", before: "盲目海投，缺乏关键词与事实核验", after: "BM25+语义 RRF 排序 + FActScore 防穿帮" },
      { dimension: "项目知识复用", before: "文档分散，回答深挖追问频频卡壳", after: "浏览器 IndexedDB 个人 RAG 溯源召回" },
      { dimension: "临场表达训练", before: "对着镜子盲练，无法量化眼神语速", after: "端侧 MediaPipe 468 点视线 + 声学韵律" },
      { dimension: "答辩 PPT 制作", before: "套死模板元素僵硬，改一页乱一片", after: "12 版式自适应智能画布 + 原生 PPTX 导出" },
    ],
    bentoTitle: "四位一体：构建大学生职业表达的数字练兵场",
    bentoSubtitle: "将大模型推理、端侧视觉计算与真实求职工作流无缝融合",
    bentoBullets: [
      "全站 AI 领航助手：真实 SSE 流式推理 + 自动调用 6 大 MCP 工具",
      "端侧隐私优先：摄像头与麦克风 100% 浏览器本地计算，零云端录像风险",
      "个人项目知识库：上传 README/论文即切片入库，生成回答强制带引用溯源",
      "双向同步工坊：简历、PPT、岗位 JD 与演练舞台共享单一数据源",
    ],
    bentoMetrics: [
      { value: "< 80ms", label: "端侧视觉追踪延迟" },
      { value: "100%", label: "PII 自动脱敏拦截" },
      { value: "15 页", label: "一键大纲生成 PPT" },
      { value: "4 维", label: "G-Eval 量化复盘" },
    ],
    archTitle: "云边协同四层架构与 MCP 工具编排流水线",
    archSubtitle: "兼顾云端大模型深度推理与端侧毫秒级隐私计算",
    archNodes: ["多端交互与 16:9 画布层", "端侧 MediaPipe & IndexedDB", "PII 脱敏网关 & SSE Agent", "标准 JSON-RPC MCP 工具层"],
    archBullets: [
      "前端基于 Next.js 15 App Router + TypeScript 严格类型体系构建",
      "出站 LLM 请求统一经过 PII 脱敏网关，自动掩码手机/邮箱/身份证",
      "对外暴露标准 /api/mcp 端点，无缝兼容主流 AI Agent 生态",
    ],
    chartTitle: "核心指标对比（示例）",
    chartSubtitle: "此图使用示例数据",
    chartData: [
      { label: "岗位匹配[示例]", value: 85, unit: "分" },
      { label: "事实核验[示例]", value: 88, unit: "分" },
      { label: "端侧隐私架构", value: 100, unit: "分" },
      { label: "版式合规[示例]", value: 86, unit: "分" },
      { label: "表达反馈[示例]", value: 82, unit: "分" },
    ],
    chartBullets: [
      "待填：RRF 重排前后的 Top-3 命中率",
      "待填：事实错误率、样本量与评测方法",
      "基于 PPTEval 规则校验，在导出前自动检查溢字与占位符未替换风险",
    ],
    cardsTitle: "三大核心技术创新，筑牢竞赛一等奖护城河",
    cardsSubtitle: "拒绝简单套壳，每一项能力均有论文级算法与工程代码支撑",
    cardsBullets: [
      "端侧多模态融合引擎：离线加载 MediaPipe 人脸 468 关键点 + Web Audio 韵律分析，实时捕捉眼神漂移与卡顿口头禅",
      "可解释混合 RAG + MCP：浏览器原生 IndexedDB 存储 + BM25/余弦 RRF 融合检索，通过标准 MCP 协议驱动全站联动",
      "PII 双向脱敏与可控生成：请求前自动掩码个人敏感信息、响应后本地还原，并过滤 Prompt 注入攻击",
    ],
    deepTitle: "AI 领航 Agent 自主规划与一键落地机制",
    deepSubtitle: "从「只给文字建议」跃迁为「查数据 → 调工具 → 改简历/上舞台」",
    deepBullets: [
      "意图识别与工具编排：自动串联岗位匹配、RAG 检索、PPT 体检与面试配置",
      "透明思考链路：SSE 实时流式展示每一步工具入参、耗时与知识库引用片段",
      "可执行客户端动作：一键补齐缺失技能至主简历、一键切换考官进入演练舞台",
      "未配置 API 密钥时，可使用本地规则",
    ],
    deepMetrics: [
      { value: "4 步", label: "平均自主规划深度" },
      { value: "100%", label: "引用来源可溯源" },
      { value: "1 键", label: "建议落地到工坊" },
    ],
    metricsTitle: "用户试用反馈（示例）",
    metricsSubtitle: "请在此替换为真实用户对照实验的样本量、完成用时与前后对比记录",
    metricsCards: [
      { value: "待填入", label: "初筛变化 [示例]" },
      { value: "待填入", label: "人均演练频次 [示例]" },
      { value: "待填入", label: "复盘前后分差 [示例]" },
      { value: "待填入", label: "用户复用意愿 [示例]" },
    ],
    metricsBullets: [
      "待填：样本数、测试任务与复核记录",
      "多账号数据严格隔离 + 评委免密通道，兼顾个人隐私与赛事评审体验",
    ],
    funnelTitle: "商业化闭环与高校生态增长飞轮",
    funnelSubtitle: "ToC 免费增值 + ToB 高校就业中心/竞赛实训室双轮驱动",
    funnelBullets: [
      "引流层（免费）：简历智能排版、10 套 15 页答辩 PPT 模板与基础端侧演练",
      "转化层（Pro 订阅）：无限次多模型流式精修、大厂真题库与高阶复盘档案",
      "机构层（B 端合作）：高校就业指导中心、大创学院私有化部署与批量实训看板",
      "生态层（开放平台）：开放标准 MCP 工具接口，接入招聘平台与在线课程体系",
    ],
    timelineTitle: "项目演进路线图与 2026-2027 落地规划",
    timelineSteps: [
      { phase: "2026 Q1", title: "核心闭环上线", detail: "完成简历/PPT 工坊、端侧视觉演练与复盘档案" },
      { phase: "2026 Q2", title: "Agent & MCP 升级", detail: "接入 SSE 流式领航、IndexedDB RAG 与隐私脱敏网关" },
      { phase: "2026 Q3", title: "高校试点推广", detail: "联合 10 所高校就业中心开展秋招模拟面试专场" },
      { phase: "2026 Q4", title: "开放生态与商业化", detail: "上线多模态声纹教练 Pro 版与机构实训 SaaS 平台" },
    ],
    riskRows: [
      { dimension: "大模型幻觉", before: "盲目编造经历指标", after: "FActScore 核验 + RAG 溯源" },
      { dimension: "隐私合规风险", before: "视频与手机号直传云端", after: "端侧 0 上传 + PII 自动脱敏" },
    ],
    closingQuote: "让每一次登台与面试，都在科学演练后从容绽放",
    closingAuthor: "FlowStage 心流演练场 · 传智杯参赛团队",
    closingBullets: [
      "项目源码规范开源 · 0 TypeScript 错误 · 0 ESLint 告警",
      "支持现场打开评委免密通道实时体验全部多模态与 Agent 功能",
    ],
  }),

  // 2. 毕业论文答辩 [学术双栏严谨风]
  buildFifteenSlideDeck({
    id: "tpl-thesis-academic",
    category: "毕业答辩",
    name: "本科 / 硕士毕业论文答辩 · 学术双栏严谨",
    description: "15 页标准学位论文答辩结构，严谨学术节奏、方法推导与消融实验完整呈现",
    visualStyle: "academic-twocol",
    theme: "ceramic-minimal",
    eyebrowPrefix: "THESIS DEFENSE",
    coverTitle: "面向复杂弱网环境的轻量级多模态协同计算方法研究",
    coverSubtitle: "2026 届本科毕业论文（设计）答辩汇报",
    coverBullets: [
      "答辩人：陈思远 · 专业：计算机科学与技术",
      "指导教师：张教授 · 学院：计算机与软件学院",
      "答辩时间：2026 年 5 月 · 论文编号：CS-2026-0814",
    ],
    coverMetrics: [
      { value: "3 项", label: "核心理论/算法改进" },
      { value: "4 组", label: "公开数据集消融验证" },
      { value: "2.4×", label: "端侧推理加速比" },
    ],
    chapters: ["研究背景与意义", "核心方法与模型设计", "实验结果与消融分析", "总结与未来展望"],
    painTitle: "现有主流文献方法在真实部署场景下的局限性",
    painRows: [
      { dimension: "计算复杂度", before: "Transformer 全注意力 O(N²)，端侧显存溢出", after: "线性稀疏窗口注意力，显存占用降低 61%" },
      { dimension: "跨模态对齐", before: "后期简单拼接，弱光/噪声下精度骤降", after: "门控交叉注意力动态加权，鲁棒性 +14.2%" },
      { dimension: "通信带宽消耗", before: "原始特征帧直传，弱网丢包卡顿", after: "增量量化编码，带宽消耗下降 73%" },
      { dimension: "可解释性", before: "黑盒打分，缺乏决策依据", after: "注意力热力图与证据片段双通道输出" },
    ],
    bentoTitle: "本文研究目标与核心科学问题拆解",
    bentoSubtitle: "围绕「轻量、鲁棒、可解释」三个维度建立完整研究框架",
    bentoBullets: [
      "科学问题 1：如何在 4GB 端侧内存约束下保持跨模态表征精度不退化？",
      "科学问题 2：视觉遮挡与声学噪声并存时，如何自适应重分配模态权重？",
      "科学问题 3：如何构建可复现的评测基准并验证各模块真实贡献？",
      "工程验证：基于 WebAssembly + ONNX Runtime 完成跨平台原型系统实现",
    ],
    bentoMetrics: [
      { value: "12.4M", label: "模型总参数量" },
      { value: "18.6ms", label: "单帧平均推理耗时" },
      { value: "91.8%", label: "综合 F1 评测指标" },
      { value: "3.1 万字", label: "学位论文正文" },
    ],
    archTitle: "总体方法框架：门控多模态轻量化融合网络",
    archSubtitle: "输入编码 → 模态置信度估计 → 门控交叉融合 → 联合分类回归",
    archNodes: ["视觉/语音双路轻量化编码", "不确定性置信度估计器", "门控交叉注意力融合层", "多任务联合预测与解释头"],
    archBullets: [
      "视觉分支采用深度可分离卷积 + 关键点拓扑图编码，计算量减少 68%",
      "引入方差感知门控机制，自动抑制低信噪比模态的噪声传播",
      "联合损失函数兼顾主任务精度与特征空间蒸馏一致性",
    ],
    chartTitle: "与 5 种经典基线模型在标准基准上的 F1 对比（%）",
    chartSubtitle: "在相同硬件约束下，本文方法在精度与速度间取得帕累托最优",
    chartData: [
      { label: "Early-Fusion", value: 78.4, unit: "%" },
      { label: "Late-Fusion", value: 81.2, unit: "%" },
      { label: "MulT (ACL)", value: 85.6, unit: "%" },
      { label: "MISA (MM)", value: 87.1, unit: "%" },
      { label: "本文方法", value: 91.8, unit: "%" },
    ],
    chartBullets: [
      "相较次优基线 MISA，宏平均 F1 提升 4.7 个百分点，参数量减少 54%",
      "在人工注入 30% 视觉遮挡噪声测试集上，精度下降幅度仅 1.9%",
    ],
    cardsTitle: "论文三大核心创新点提炼",
    cardsSubtitle: "对应论文第 3、4、5 章的核心理论与实验贡献",
    cardsBullets: [
      "创新点一（表征压缩）：提出结构化通道剪枝与知识蒸馏联合框架，实现端侧 50 FPS 实时推理",
      "创新点二（噪声鲁棒）：设计基于熵不确定性的动态门控融合模块，有效缓解单模态失效问题",
      "创新点三（原型落地）：构建全栈浏览器端可运行原型系统，开放复现脚本与消融实验数据集",
    ],
    deepTitle: "消融实验分析：验证每个核心组件的独立增益",
    deepSubtitle: "依次移除关键模块后的性能变化量化评估",
    deepBullets: [
      "w/o 门控权重模块：F1 下降 3.4%，噪声场景退化最为显著",
      "w/o 拓扑图编码：细粒度表情与姿态特征识别率下降 2.6%",
      "w/o 知识蒸馏损失：模型收敛轮次增加 40%，泛化精度下降 1.8%",
      "完整模型（Full）：在所有 4 个子集上均取得最高综合评分",
    ],
    deepMetrics: [
      { value: "+3.4%", label: "门控模块净增益" },
      { value: "+2.6%", label: "拓扑编码净增益" },
      { value: "+1.8%", label: "特征蒸馏净增益" },
    ],
    metricsTitle: "系统原型实测性能与资源开销报告",
    metricsSubtitle: "在普通轻薄本浏览器与边缘计算设备上的实测表现",
    metricsCards: [
      { value: "18.6ms", label: "端侧 P50 延迟" },
      { value: "142MB", label: "运行时内存峰值" },
      { value: "60 FPS", label: "前端渲染帧率" },
      { value: "100%", label: "核心用例通过率" },
    ],
    metricsBullets: [
      "支持离线加载运行，摆脱对昂贵云端 GPU 集群的强依赖",
      "已完成 120 组边界压力测试，连续运行 4 小时无内存泄漏",
    ],
    funnelTitle: "研究成果产出与学术/工程转化路径",
    funnelSubtitle: "从论文理论验证走向真实行业应用落地",
    funnelBullets: [
      "理论层：形成完整的数学建模、收敛性证明与消融实验体系",
      "论文层：已投稿领域核心期刊/会议论文 1 篇（在审）",
      "软件层：申请软件著作权 1 项，开源核心推理代码仓库",
      "应用层：已集成至高校智能实训平台，服务日常面试与答辩训练",
    ],
    timelineTitle: "研究总结与未来进一步改进方向",
    timelineSteps: [
      { phase: "已完成", title: "轻量化双模态融合", detail: "实现端侧实时推理与门控抗噪融合" },
      { phase: "局限 01", title: "极弱光长尾样本", detail: "极端暗光下关键点检测仍存在抖动" },
      { phase: "展望 01", title: "引入时序状态空间", detail: "结合 Mamba 结构建模长程上下文依赖" },
      { phase: "展望 02", title: "多终端联邦微调", detail: "在保护隐私前提下实现跨设备个性化适配" },
    ],
    riskRows: [
      { dimension: "数据偏差", before: "单一实验室采集样本", after: "跨场景增强 + 公开集交叉验证" },
      { dimension: "边缘算力差异", before: "低端设备帧率波动", after: "动态分辨率降级 + WebWorker 卸载" },
    ],
    closingQuote: "严谨求实，格物致知 — 敬请各位答辩委员批评指正",
    closingAuthor: "答辩人：陈思远 · 指导教师：张教授",
    closingBullets: [
      "论文全文、实验原始日志与原型演示系统均已就绪",
      "欢迎各位老师就公式推导、消融实验或系统实现提问",
    ],
  }),

  // 3. 大厂项目复盘 [Apple Keynote 极简风]
  buildFifteenSlideDeck({
    id: "tpl-career-keynote",
    category: "求职复盘",
    name: "大厂求职与核心项目深度复盘 · Apple Keynote",
    description: "15 页电影级极简 Keynote 构图，按 STAR 法则层层拆解技术难点与量化成果",
    visualStyle: "apple-keynote",
    theme: "nordic-slate",
    eyebrowPrefix: "PROJECT REVIEW",
    coverTitle: "从 1.8s 到 380ms：亿级文档协同引擎前端架构重构",
    coverSubtitle: "暑期实习 / 校招终面核心项目技术深度汇报",
    coverBullets: [
      "汇报人：陈思远 · 目标岗位：前端 / 全栈研发工程师",
      "项目角色：协同编辑内核核心开发者（独立负责渲染与同步层）",
      "核心指标：LCP 降低 78% · 长任务减少 91% · 20 人并发零冲突",
    ],
    coverMetrics: [
      { value: "-78%", label: "万字文档首屏耗时" },
      { value: "60 FPS", label: "高负载滚动帧率" },
      { value: "0 次", label: "线上同步状态损坏" },
    ],
    chapters: ["业务背景与性能瓶颈", "核心架构重构方案", "压测与线上收益", "工程沉淀与个人成长"],
    painTitle: "重构前线上真实暴露的四大性能与协同顽疾",
    painRows: [
      { dimension: "万字文档加载", before: "一次性全量 DOM 渲染，LCP 高达 1.85s", after: "动态高度虚拟列表 + 分片水合，降至 380ms" },
      { dimension: "多人并发冲突", before: "中心锁 + 全量覆写，断网重连频频丢字", after: "Yjs CRDT 状态向量差分合并，零冲突" },
      { dimension: "大纲解析卡顿", before: "主线程同步 AST 扫描，打字明显掉帧", after: "Web Worker 异步增量索引，长任务 -91%" },
      { dimension: "异常可观测性", before: "白屏故障靠用户截图反馈，难以复现", after: "自研轻量 SDK + SourceMap 自动定位" },
    ],
    bentoTitle: "项目全局概览：兼顾极致流畅与离线优先体验",
    bentoSubtitle: "以「不阻塞主线程一毫秒」为第一原则重塑协同工作台",
    bentoBullets: [
      "增量同步协议：基于 CRDT 压缩二进制更新帧，网络流量下降 58%",
      "离线优先存储：IndexedDB 本地快照 + 断网续传，刷新不丢任何字符",
      "细粒度状态订阅：切片化 Store 隔离光标态与正文态，消除无效重渲染",
      "自动化质量门禁：Playwright 并发压测 + Lighthouse CI 守护性能红线",
    ],
    bentoMetrics: [
      { value: "58%", label: "同步帧体积压缩" },
      { value: "62ms", label: "P95 光标同步延迟" },
      { value: "86%", label: "E2E 核心链路覆盖" },
      { value: "98.8%", label: "日志卸载到达率" },
    ],
    archTitle: "端到端协同渲染与离线同步架构图",
    archSubtitle: "主线程专注 60fps 交互，计算与同步全部下沉至 Worker 与协议层",
    archNodes: ["React 19 虚拟视口层", "细粒度状态订阅总线", "Web Worker 解析/压缩", "Yjs CRDT + IndexedDB"],
    archBullets: [
      "ResizeObserver 实时缓存块级高度，解决富文本/图片混排滚动跳动",
      "Awareness 协议节流广播光标选区，避免高频心跳打满主线程",
      "页面卸载阶段自动降级 sendBeacon 上报，保障监控数据完整性",
    ],
    chartTitle: "性能优化前后核心 Web Vitals 实测对比（ms，越低越好）",
    chartSubtitle: "基于 15,000 字含 40 张图表文档在 4× CPU 节流下的实测均值",
    chartData: [
      { label: "旧版 LCP", value: 1850, unit: "ms" },
      { label: "重构后 LCP", value: 380, unit: "ms" },
      { label: "旧版 INP", value: 310, unit: "ms" },
      { label: "重构后 INP", value: 48, unit: "ms" },
    ],
    chartBullets: [
      "LCP 下降 79.4%，首次进入即可立即编辑，消除白屏等待感",
      "交互响应延迟 INP 压降至 48ms，达到 Google Core Web Vitals 优秀线",
    ],
    cardsTitle: "三大最硬核技术深挖点（面试官高频追问拆解）",
    cardsSubtitle: "展示真实排障思路与架构权衡（Trade-off）",
    cardsBullets: [
      "Trade-off 01：为什么选 CRDT 而非 OT？弱网去中心化合并无锁、服务端无状态扩展成本更低",
      "Trade-off 02：CRDT 墓碑内存膨胀怎么治？采用周期快照压缩（Compaction）+ 冷文档归档策略",
      "Trade-off 03：动态高度虚拟列表快速拖动白屏？引入上下 2 屏动态 Overscan 缓冲与高度预测缓存",
    ],
    deepTitle: "工程质量保障：从「写完功能」到「守住线上稳定性」",
    deepSubtitle: "建立可量化的性能回归卡点与可观测告警体系",
    deepBullets: [
      "CI 性能门禁：PR 合并前自动跑 Lighthouse 与 Bundle 体积 diff 校验",
      "多端并发压测脚本：模拟 20 客户端同时随机插入/删除，验证最终一致性",
      "零依赖监控 SDK：体积仅 3.8KB gzip，覆盖 JS Error / Promise / 白屏检测",
      "文档化沉淀：输出 4 篇团队内部架构 RFC，降低新人上手成本 50%",
    ],
    deepMetrics: [
      { value: "3.8KB", label: "自研监控 SDK 体积" },
      { value: "20 并发", label: "自动化压测规模" },
      { value: "0 线上 P1", label: "季度故障记录" },
    ],
    metricsTitle: "上线一季度后的真实业务与团队收益",
    metricsSubtitle: "技术优化最终服务于用户留存与研发效能提升",
    metricsCards: [
      { value: "88.4%", label: "文档页秒开率" },
      { value: "+27%", label: "长文档人均停留" },
      { value: "-64%", label: "前端性能工单" },
      { value: "680+", label: "开源组件 Star" },
    ],
    metricsBullets: [
      "虚拟滚动与协同 Hook 已抽离为内部公共包，被 3 条业务线直接复用",
      "个人主导的性能治理经验在部门技术分享会获评年度最佳实践",
    ],
    funnelTitle: "从本次项目提炼的通用性能优化方法论",
    funnelSubtitle: "可复用到任意大型 Web 应用的四步治理漏斗",
    funnelBullets: [
      "第一步（度量先行）：Performance Flamegraph + RUM 埋点定位真实长尾瓶颈",
      "第二步（削峰填谷）：虚拟化、懒加载、时间切片将大任务拆解为微任务",
      "第三步（线程隔离）：重计算与协议序列化下沉 Web Worker，解放 UI 线程",
      "第四步（长效防劣化）：接入 CI 性能预算与线上实时告警闭环",
    ],
    timelineTitle: "项目攻坚时间线与个人能力跃迁复盘",
    timelineSteps: [
      { phase: "W1-W2", title: "性能画像与诊断", detail: "搭建 Flamegraph 基准集，锁定三大主线程阻塞源" },
      { phase: "W3-W5", title: "虚拟滚动内核重构", detail: "实现动态高度缓存与平滑锚定，LCP 降至 380ms" },
      { phase: "W6-W8", title: "CRDT 离线同步上线", detail: "完成 Yjs 增量协议接入与 20 并发一致性压测" },
      { phase: "W9-W10", title: "SDK 开源与复盘沉淀", detail: "沉淀监控 SDK 与架构 RFC，全量灰度稳定运行" },
    ],
    riskRows: [
      { dimension: "灰度发布风险", before: "全量切流回滚难", after: "按文档 ID 1%→10%→100% 灰度" },
      { dimension: "兼容性风险", before: "旧浏览器无 Worker", after: "自动特性检测降级主线程时间切片" },
    ],
    closingQuote: "好工程不是炫技，而是让用户在每一次敲击中感受不到技术的存在",
    closingAuthor: "陈思远 · 前端与全栈研发候选人",
    closingBullets: [
      "可随时现场展示火焰图对比、CRDT 合并原理与开源仓库代码",
      "期待加入团队，把同样的工程深度带到更广阔的业务场景中",
    ],
  }),

  // 4. 商业计划书 BP [麦肯锡咨询报表风]
  buildFifteenSlideDeck({
    id: "tpl-startup-mckinsey",
    category: "商业计划书",
    name: "互联网+ / 创业计划书 BP · 麦肯锡咨询报表",
    description: "15 页投资人视角商业计划书，结论先行标题、市场规模测算、财务预测与商业模型齐备",
    visualStyle: "mckinsey-data",
    theme: "champagne-ivory",
    eyebrowPrefix: "BUSINESS PLAN",
    coverTitle: "智联校园 AI 职业成长云平台 · 天使轮商业计划书",
    coverSubtitle: "用多模态 AI 重塑 4,700 万中国大学生的求职与表达基础设施",
    coverBullets: [
      "融资轮次：天使轮 · 计划融资 300 万元（出让 10% 股权）",
      "核心壁垒：垂直求职知识图谱 + 端侧隐私演练引擎 + 高校 B 端渠道",
      "当前进展：MVP 已上线，种子用户 2,400+，付费转化率 8.6%",
    ],
    coverMetrics: [
      { value: "¥180 亿", label: "目标市场规模 (SAM)" },
      { value: "8.6%", label: "种子期付费转化" },
      { value: "74%", label: "SaaS 综合毛利率" },
    ],
    chapters: ["市场机会与用户痛点", "产品方案与竞争壁垒", "商业模式与财务预测", "团队背景与融资规划"],
    painTitle: "高校求职辅导市场供需极度失衡，存在百亿级 AI 替代窗口",
    painRows: [
      { dimension: "传统 1v1 辅导", before: "客单价高（数千元级），多数学生难以长期负担", after: "AI 订阅低门槛高频演练（示例模板数据）" },
      { dimension: "通用大模型问答", before: "缺乏岗位数据、排版导出与视频实景训练", after: "全链路工作流 + 端侧视觉声学闭环" },
      { dimension: "高校就业指导", before: "师生比 1:800，难以提供个性化批改", after: "高校 SaaS 实训看板，覆盖 100% 毕业生" },
      { dimension: "服务交付一致性", before: "高度依赖导师个人水平，质量参差不齐", after: "标准化评分 Rubric + 持续数据飞轮" },
    ],
    bentoTitle: "千亿职教赛道下的高增长细分切口：AI 表达与求职实训",
    bentoSubtitle: "毕业生规模连创新高，刚性高频、强付费意愿、天然口碑裂变",
    bentoBullets: [
      "TAM（潜在总市场）：全国在校大学生 4,763 万 + 每年 1,200 万应届毕业生",
      "SAM（可服务市场）：年均求职/保研/竞赛辅导刚需人群 1,800 万，规模 180 亿",
      "SOM（3 年目标份额）：切入 150 所高校与 80 万 C 端活跃用户，年营收破 6,000 万",
      "获客优势：通过竞赛答辩与毕业论文免费工具低成本获客，自然转化至秋招付费",
    ],
    bentoMetrics: [
      { value: "1,222 万", label: "2026 届毕业生规模" },
      { value: "¥28", label: "精准渠道 CAC" },
      { value: "¥246", label: "用户 12 个月 LTV" },
      { value: "8.8×", label: "LTV / CAC 健康比" },
    ],
    archTitle: "核心产品矩阵：以「工具获客 → 数据沉淀 → 订阅变现」构建飞轮",
    archSubtitle: "四大核心模块相互导流，形成高粘性用户生命周期",
    archNodes: ["免费简历/PPT 流量入口", "岗位雷达与 RAG 知识库", "多模态 AI 模拟演练舞台", "高校机构 SaaS 变现底座"],
    archBullets: [
      "简历与 PPT 属于强刚需高分享工具，带来自然病毒式校园传播",
      "用户沉淀的个人知识库与复盘档案形成高迁移成本，提升次季续费率",
      "端侧计算架构大幅削减服务器 GPU 成本，保障 74%+ 健康毛利",
    ],
    chartTitle: "未来三年营收增长预测（单位：万元，保守测算口径）",
    chartSubtitle: "C 端会员稳步放量，B 端高校采购自第 2 年起贡献高确定性现金流",
    chartData: [
      { label: "2026 (种子)", value: 180, unit: "万" },
      { label: "2027 (扩张)", value: 1250, unit: "万" },
      { label: "2028 (规模)", value: 4200, unit: "万" },
      { label: "2029 (生态)", value: 8600, unit: "万" },
    ],
    chartBullets: [
      "2027 年实现单月盈亏平衡，2028 年净利率预计达到 22%",
      "端侧视觉推理将单用户算力成本压低至 1.8 元/月，远优于纯云端竞品",
    ],
    cardsTitle: "三大核心护城河，抵御大厂与同类工具模仿",
    cardsSubtitle: "专注垂直场景深度，用数据闭环与渠道网络构建长期壁垒",
    cardsBullets: [
      "场景工作流壁垒：深度打通简历、PPT、JD 抓取与音视频演练，非单点对话工具可比",
      "端侧成本壁垒：浏览器本地完成视觉与声学分析，算力成本仅为竞品的 1/10",
      "高校渠道壁垒：以竞赛答辩与就业实训室切入学院采购，建立高信任背书",
    ],
    deepTitle: "商业变现矩阵：多元分层定价覆盖全生命周期",
    deepSubtitle: "兼顾学生支付能力与高价值冲刺期的强转化需求",
    deepBullets: [
      "免费基础版：标准简历/PPT 制作、基础岗位匹配与每月 3 次端侧模拟演练",
      "求职冲刺 Pro（¥39/月）：无限次大模型深度精修、防穿帮押题与全套复盘报告",
      "名企保研专项包（¥199/季）：定制行业题库 + AI 领航全周期投递追踪",
      "高校机构版（¥8-15 万/校/年）：学院专属实训室账号、就业率数据看板与私有部署",
    ],
    deepMetrics: [
      { value: "¥39", label: "月度 Pro 订阅价" },
      { value: "¥12 万", label: "高校年均客单价" },
      { value: "68%", label: "B 端年续约率目标" },
    ],
    metricsTitle: "天使轮核心经营指标与阶段性验证成果",
    metricsSubtitle: "小步快跑完成 PMF（产品市场契合度）初步验证",
    metricsCards: [
      { value: "2,460", label: "种子期注册用户" },
      { value: "38%", label: "30 日核心留存" },
      { value: "212", label: "首批付费会员" },
      { value: "3 所", label: "意向合作高校" },
    ],
    metricsBullets: [
      "零投放纯校园社群自然增长，单份复盘报告平均带来 1.4 个新用户裂变",
      "已与 3 所重点高校创新创业学院达成秋季学期实训试点意向",
    ],
    funnelTitle: "增长转化漏斗与单位经济模型（Unit Economics）",
    funnelSubtitle: "每获取 100 名校园注册用户的标准转化路径",
    funnelBullets: [
      "100 人触达注册：通过「15 页答辩 PPT / 免费简历」工具零门槛进入",
      "62 人深度激活：完成首份简历优化或首次 3 分钟模拟面试演练",
      "18 人触发付费墙：秋招/复试前解锁无限次 AI 压测与大厂真题库",
      "8.6 人完成付费：首单即覆盖 1.4 倍获客成本，实现正向现金流循环",
    ],
    timelineTitle: "融资资金用途分配与 18 个月里程碑规划",
    timelineSteps: [
      { phase: "45% 研发", title: "多模态模型与工程", detail: "迭代端侧引擎、扩充行业知识库与移动端适配" },
      { phase: "30% 市场", title: "百校校园大使计划", detail: "覆盖 50 所重点高校，打造秋招标杆案例" },
      { phase: "15% 渠道", title: "高校 B 端交付团队", detail: "完成首批 15 所高校就业指导中心签约落地" },
      { phase: "10% 运营", title: "合规与算力储备", detail: "完成等保测评、数据安全认证与弹性算力储备" },
    ],
    riskRows: [
      { dimension: "大厂入局竞争", before: "通用大模型免费冲击", after: "深耕端侧隐私演练 + 高校 B 端壁垒" },
      { dimension: "季节性波动", before: "仅依赖秋招高峰", after: "竞赛答辩+毕设+保研+春招四季覆盖" },
    ],
    closingQuote: "投资青年一代的职业起点，共享 AI 教育新基建红利",
    closingAuthor: "智联校园创始团队 · 天使轮融资路演",
    closingBullets: [
      "欢迎各位投资人现场体验产品与核验详细财务测算模型",
      "联系方式：bp@flowstage.ai · 期待深度交流",
    ],
  }),

  // 5. 技术架构评审 [工程蓝图架构风]
  buildFifteenSlideDeck({
    id: "tpl-arch-blueprint",
    category: "架构评审",
    name: "后端与全栈技术架构设计评审 · 工程蓝图",
    description: "15 页工程师级技术方案评审（RFC），覆盖容量估算、数据流、高可用容灾与灰度发布",
    visualStyle: "engineering-blueprint",
    theme: "cyber-cyan",
    eyebrowPrefix: "ARCHITECTURE RFC",
    coverTitle: "高并发 AI Agent 流式网关与多租户隔离架构设计",
    coverSubtitle: "技术架构评审委员会（ARB）· RFC-2026-042 正式方案",
    coverBullets: [
      "方案负责人：陈思远 · 平台架构组",
      "核心目标：支撑 10,000 QPS SSE 长连接 · P99 首字延迟 < 350ms",
      "安全红线：多租户数据物理/逻辑严格隔离 · PII 全链路零明文落盘",
    ],
    coverMetrics: [
      { value: "10k QPS", label: "峰值吞吐目标" },
      { value: "< 350ms", label: "P99 TTFT 首字" },
      { value: "99.95%", label: "SLA 可用性承诺" },
    ],
    chapters: ["业务诉求与容量估算", "核心分层与流式网关", "性能压测与稳定性", "安全合规与灰度上线"],
    painTitle: "现有单体直连架构在流量突增下的四个致命隐患",
    painRows: [
      { dimension: "长连接阻塞", before: "同步等待完整响应，30s 超时大量 504", after: "全链路 SSE 流式透传，首字 280ms 返回" },
      { dimension: "上游模型限流", before: "单点 API Key 429 即全站雪崩", after: "多通道熔断降级 + 本地确定性引擎兜底" },
      { dimension: "敏感数据泄漏", before: "用户手机/身份证直接发往第三方模型", after: "网关层正则+NER 双向脱敏，零明文出境" },
      { dimension: "工具扩展僵化", before: "每个新工具硬编码 if-else 路由", after: "标准 JSON-RPC 2.0 MCP 插件化注册" },
    ],
    bentoTitle: "非功能性需求（NFR）与核心 SLA 指标红线",
    bentoSubtitle: "以终为始定义容量模型、延迟预算与降级边界",
    bentoBullets: [
      "并发连接预算：单节点支撑 2,500 活跃 SSE 连接，4 节点无状态水平扩展",
      "内存安全红线：严格流式消费 ReadableStream，禁止整包缓冲导致 OOM",
      "多租户隔离：所有缓存 Key、向量切片与本地存储强制携带 Tenant Scope",
      "可观测性：全链路 TraceID 贯通前端抽屉、SSE 网关与 MCP 工具耗时",
    ],
    bentoMetrics: [
      { value: "4 节点", label: "最小高可用集群" },
      { value: "15s", label: "上游探测超时" },
      { value: "3 次", label: "指数退避重试" },
      { value: "0 明文", label: "日志脱敏审计" },
    ],
    archTitle: "四层解耦系统拓扑：接入 → 安全 → 编排 → 工具生态",
    archSubtitle: "无状态网关层配合标准化协议，支持独立扩缩容与灰度切流",
    archNodes: ["Edge 接入与限流层", "PII 脱敏 & 鉴权网关", "SSE Agent 编排引擎", "MCP 工具集 & 本地兜底"],
    archBullets: [
      "接入层实施令牌桶限流（按 UserID 隔离），防止单用户刷爆额度",
      "编排层将工具调用结果实时封装为结构化 SSE 事件推送前端渲染",
      "上游不可用时 100ms 内无感切换本地降级引擎，保障核心流程不中断",
    ],
    chartTitle: "4 节点集群压测吞吐与延迟表现（ms）",
    chartSubtitle: "模拟 2,000 至 10,000 并发 SSE 流式请求下的 P95 首字延迟",
    chartData: [
      { label: "2k 并发", value: 145, unit: "ms" },
      { label: "5k 并发", value: 210, unit: "ms" },
      { label: "8k 并发", value: 275, unit: "ms" },
      { label: "10k 并发", value: 332, unit: "ms" },
    ],
    chartBullets: [
      "10,000 并发满载压测下 P99 首字延迟 332ms，满足 < 350ms 目标",
      "CPU 利用率维持在 64%，内存曲线平稳无 GC 抖动毛刺",
    ],
    cardsTitle: "三大关键架构决策记录（ADR）与选型理由",
    cardsSubtitle: "清晰记录方案权衡，便于后续团队维护与演进",
    cardsBullets: [
      "ADR-01：选用 SSE 而非 WebSocket —— 大模型输出天然单向流式，SSE 原生穿透 HTTP/2 与代理网关，运维成本降 60%",
      "ADR-02：选用标准 JSON-RPC 2.0 MCP —— 统一站内 Agent 与外部 IDE 客户端协议，消除重复胶水代码",
      "ADR-03：客户端 IndexedDB 存 RAG —— 既省去昂贵向量库云成本，又天然实现个人文档数据不出本机",
    ],
    deepTitle: "高可用容灾与熔断降级状态机设计",
    deepSubtitle: "面向故障设计（Design for Failure），确保极端场景服务优雅降级",
    deepBullets: [
      "断路器策略：10 秒内上游错误率超 30% 自动熔断，30 秒后半开探活",
      "超时隔离：工具执行与模型推理独立设置 AbortController，防慢查询拖垮连接池",
      "幂等与防重放：客户端生成 Request-ID，网络抖动重试不重复扣费",
      "错误边界：前端全局 ErrorBoundary 兜底，单组件异常不影响整页可用",
    ],
    deepMetrics: [
      { value: "< 100ms", label: "熔断切换耗时" },
      { value: "30s", label: "半开探活周期" },
      { value: "100%", label: "异常优雅兜底" },
    ],
    metricsTitle: "代码工程化与上线前质量门禁验收单",
    metricsSubtitle: "全链路自动化检查确保零告警交付生产环境",
    metricsCards: [
      { value: "0", label: "TypeScript 错误" },
      { value: "0", label: "ESLint 静态告警" },
      { value: "24 个", label: "编译通过路由" },
      { value: "100%", label: "敏感键环境变量化" },
    ],
    metricsBullets: [
      "所有密钥通过 .env.local 注入，仓库内置 .env.example 严防泄露",
      "核心算法模块全部纯函数化，支持独立单元测试与性能基准回归",
    ],
    funnelTitle: "四层纵深安全防御体系（Defense in Depth）",
    funnelSubtitle: "覆盖输入防注入、传输脱敏、租户隔离与输出审计",
    funnelBullets: [
      "L1 输入净化：拦截常见 Prompt Injection 越权指令与超长恶意负载",
      "L2 隐私脱敏：出站前自动将手机/邮箱/身份证替换为占位符，回包还原",
      "L3 租户隔离：按 accountScope 隔离本地存储、API 密钥与知识库切片",
      "L4 审计日志：结构化记录工具调用耗时与错误码，零个人隐私明文落盘",
    ],
    timelineTitle: "分阶段灰度发布计划与回滚预案",
    timelineSteps: [
      { phase: "Phase 1", title: "内网 Shadow 流量", detail: "镜像 10% 线上流量验证稳定性与脱敏准确率" },
      { phase: "Phase 2", title: "5% 白名单灰度", detail: "开放内部研发与评审账号观察 P99 指标" },
      { phase: "Phase 3", title: "50% 放量观测", detail: "持续监控 24 小时无告警、无内存增长" },
      { phase: "Phase 4", title: "100% 全量切换", detail: "保留旧路由 7 天支持秒级开关一键回滚" },
    ],
    riskRows: [
      { dimension: "上游模型波动", before: "请求直接报错", after: "多供应商切换 + 本地算法兜底" },
      { dimension: "发版异常", before: "手动回退代码耗时长", after: "Feature Flag 3 秒无损回滚" },
    ],
    closingQuote: "优秀的架构不是永不出错，而是在任何故障发生时依然从容可控",
    closingAuthor: "平台架构组 · RFC-2026-042 评审汇报",
    closingBullets: [
      "详细接口契约、OpenAPI/MCP Schema 与压测脚本已归档至代码仓",
      "欢迎架构委员会各位专家提出评审意见与改进建议",
    ],
  }),

  // 6. 实习转正述职 [时间轴叙事演进风]
  buildFifteenSlideDeck({
    id: "tpl-intern-timeline",
    category: "转正述职",
    name: "大厂实习转正 / 试用期述职 · 时间轴叙事",
    description: "15 页高通过率转正答辩结构，突出业务理解、交付产出、问题解决与未来 6 个月规划",
    visualStyle: "timeline-narrative",
    theme: "emerald-glass",
    eyebrowPrefix: "PROBATION REVIEW",
    coverTitle: "从融入到独当一面：前端研发实习期工作述职报告",
    coverSubtitle: "实习周期：2026.06 - 2026.09 · 核心业务增长研发组",
    coverBullets: [
      "述职人：陈思远 · 导师：周工 · 部门：效能与体验研发部",
      "核心交付：独立负责 2 个重点模块上线，累计合入 PR 68 个",
      "核心成果：核心页 LCP 优化 54% · 零线上故障 · 沉淀 3 篇团队文档",
    ],
    coverMetrics: [
      { value: "68 个", label: "累计合入 PR" },
      { value: "0 次", label: "线上回滚故障" },
      { value: "-54%", label: "核心页面耗时" },
    ],
    chapters: ["实习期成长全景", "重点项目交付拆解", "工程沉淀与团队贡献", "反思不足与转正规划"],
    painTitle: "三个月内个人角色与能力边界的显著跃迁",
    painRows: [
      { dimension: "需求承接方式", before: "按 PRD 逐字写页面，被动等接口", after: "主动梳理异常边界，反向提出体验优化案" },
      { dimension: "排查问题效率", before: "遇到线上报错依赖导师定位", after: "独立通过日志/抓包/火焰图 15 分钟定位根因" },
      { dimension: "代码工程质量", before: "关注单点功能实现，复用性一般", after: "抽离公共 Hook 与类型规范，单测覆盖 82%" },
      { dimension: "跨团队协作", before: "仅对接前端组内同学", after: "主导前后端接口评审与设计走查闭环" },
    ],
    bentoTitle: "实习期四大核心产出总览",
    bentoSubtitle: "既稳扎稳打交付业务需求，又主动解决历史技术债",
    bentoBullets: [
      "业务交付：按期高质量上线「智能表单引擎」与「数据看板 V2」两大核心版本",
      "性能专项：主动认领历史卡顿工单，通过分包与虚拟列表使首屏提速 54%",
      "质量建设：为关键交易链路补齐 36 条 Playwright E2E 回归用例",
      "知识共享：在组内双周会完成 2 次技术分享，编写新人环境搭建指南",
    ],
    bentoMetrics: [
      { value: "100%", label: "需求按期交付率" },
      { value: "36 条", label: "新增 E2E 回归" },
      { value: "14 个", label: "复用组件沉淀" },
      { value: "4.9/5", label: "合作方满意度" },
    ],
    archTitle: "重点项目 01：可视化配置看板前端架构改造",
    archSubtitle: "解决历史代码耦合严重、新增图表需改 6 个文件的研发痛点",
    archNodes: ["Schema 声明式配置层", "统一数据适配与缓存层", "高复用图表组件渲染层", "一键导出与权限控制层"],
    archBullets: [
      "设计统一 Widget 注册协议，新增业务图表研发耗时从 2 天降至 2 小时",
      "引入请求去重与 SWR 缓存策略，看板切换接口请求量减少 48%",
      "完整兼容深色/浅色主题与大屏投影自适应布局",
    ],
    chartTitle: "各月代码交付质量与团队效率指标演进",
    chartSubtitle: "以单测覆盖率与需求一次验收通过率量化成长曲线（%）",
    chartData: [
      { label: "第 1 月通过率", value: 82, unit: "%" },
      { label: "第 2 月通过率", value: 94, unit: "%" },
      { label: "第 3 月通过率", value: 100, unit: "%" },
      { label: "核心单测覆盖", value: 86, unit: "%" },
    ],
    chartBullets: [
      "第 2 个月起实现连续 8 个迭代需求设计走查与 QA 一次通过",
      "Code Review 返工评论数较入职首月下降 72%",
    ],
    cardsTitle: "三个体现「主人翁意识」的关键实战瞬间",
    cardsSubtitle: "不止做份内事，在关键节点主动向前多走一步",
    cardsBullets: [
      "主动排雷：发版前夜自查发现 Safari 日期解析兼容 Bug，提前修复避免大面积白屏",
      "工具提效：利用周末编写接口 Mock 自动生成脚本，帮前端组节省 30% 联调等待时间",
      "体验打磨：针对弱网提交重复点击问题补充全局防抖与乐观更新，用户投诉归零",
    ],
    deepTitle: "实习期技术视野与软实力双重收获",
    deepSubtitle: "深刻理解大厂工程体系中「稳定、协作、业务价值」的优先级",
    deepBullets: [
      "学会用业务指标衡量技术投入，不做脱离真实场景的过度设计",
      "掌握大型 Monorepo 下的依赖治理、灰度发布与线上监控应急流程",
      "建立结构化沟通习惯：同步进度做到「有结论、有风险、有备选方案」",
      "在导师指导下形成每日复盘与周度总结节奏，问题不过夜",
    ],
    deepMetrics: [
      { value: "12 篇", label: "实习技术周报" },
      { value: "2 次", label: "组内技术分享" },
      { value: "3 项", label: "提效脚本落地" },
    ],
    metricsTitle: "个人综合能力雷达与客观自评",
    metricsSubtitle: "保持清醒认知，看到成绩的同时直面当前短板",
    metricsCards: [
      { value: "92%", label: "工程落地执行力" },
      { value: "88%", label: "跨端协作沟通" },
      { value: "85%", label: "复杂架构抽象" },
      { value: "持续提升", label: "全栈/后端深度" },
    ],
    metricsBullets: [
      "优势：学习上手极快、代码规范意识强、对细节和用户体验有追求",
      "待补齐：超大规模系统容量规划经验尚浅，后续将加强 Node/BFF 与数据库实践",
    ],
    funnelTitle: "转正后未来 6 个月个人成长与业务贡献规划",
    funnelSubtitle: "明确短期稳交付、中期扛模块、长期做沉淀的三步走目标",
    funnelBullets: [
      "第 1-2 月（深耕业务）：全面接手核心数据工作台迭代，确保 0 故障高质交付",
      "第 3-4 月（技术攻坚）：主导前端 AI 辅助交互与性能监控体系 2.0 升级",
      "第 5 月（跨端拓展）：补齐 BFF 接口设计与服务端渲染优化能力，成为全栈多面手",
      "第 6 月（影响力外溢）：沉淀 1 套可跨部门复用的组件库/工程脚手架",
    ],
    timelineTitle: "三个月实习期完整成长时间轴复盘",
    timelineSteps: [
      { phase: "M1 融入期", title: "熟悉规范与首单交付", detail: "3 天跑通全栈环境，首周独立完成 5 个组件需求上线" },
      { phase: "M2 攻坚期", title: "主导模块重构提速", detail: "完成可视化看板架构改造，核心页面提速 54%" },
      { phase: "M3 突破期", title: "质量门禁与提效沉淀", detail: "补齐 E2E 自动化回归，输出 2 次组内专题技术分享" },
      { phase: "未来展望", title: "正式入职持续创造价值", detail: "承接更高复杂度业务域，与团队共同成长" },
    ],
    riskRows: [
      { dimension: "技术短板", before: "复杂后端并发经验少", after: "结合 BFF 项目系统补齐实战" },
      { dimension: "需求评估", before: "偶有低估联调排期", after: "建立拆解清单 + 预留 15% 缓冲" },
    ],
    closingQuote: "脚踏实地交付每一行代码，保持好奇奔赴下一程山海",
    closingAuthor: "陈思远 · 实习转正述职答辩",
    closingBullets: [
      "衷心感谢导师周工与团队每一位伙伴这三个月的悉心指导与包容",
      "诚恳接受各位评委的提问与改进建议",
    ],
  }),

  // 7. 产品发布会 [杂志非对称分屏风]
  buildFifteenSlideDeck({
    id: "tpl-product-editorial",
    category: "产品发布",
    name: "新品发布会 / 产品宣讲 · 杂志非对称分屏",
    description: "15 页高审美杂志风新品发布结构，强视觉节奏、场景故事与功能矩阵层层递进",
    visualStyle: "editorial-magazine",
    theme: "terracotta-warm",
    eyebrowPrefix: "PRODUCT LAUNCH",
    coverTitle: "Lumina OS 2.0：重新定义创作者的下一代桌面工作空间",
    coverSubtitle: "2026 春季新品发布会 · 轻盈、专注、无界协同",
    coverBullets: [
      "全新视觉语言：暖陶光影系统与自适应无干扰画布",
      "核心突破：端侧 AI 副驾驶实时理解上下文，0.2 秒响应灵感",
      "全平台同步：macOS / Windows / Web 无缝接力创作",
    ],
    coverMetrics: [
      { value: "0.2s", label: "端侧灵感响应" },
      { value: "120Hz", label: "丝滑物理动效" },
      { value: "3 端", label: "毫秒级无缝接力" },
    ],
    chapters: ["创作者的注意力危机", "Lumina 2.0 核心革新", "真实场景与实测对比", "生态定价与发售计划"],
    painTitle: "现代创作者每天在 14 个割裂窗口间疲于奔命",
    painRows: [
      { dimension: "上下文切换", before: "文档、资料、AI 对话分散在 6 个标签页", after: "统一心流画布，零跳转同屏协作" },
      { dimension: "素材检索", before: "翻找历史文件夹平均耗时 8 分钟", after: "语义瞬时召回，3 秒定位任意片段" },
      { dimension: "多端同步", before: "手动传文件覆盖版本，冲突频发", after: "无感增量云同步 + 离线完整可用" },
      { dimension: "隐私掌控", before: "敏感草稿被迫上传云端分析", after: "本地优先存储，一键开关隐私脱敏" },
    ],
    bentoTitle: "四大设计哲学，让工具退居幕后、让灵感站上舞台",
    bentoSubtitle: "每一像素都为「减少认知摩擦」而精雕细琢",
    bentoBullets: [
      "克制的留白：动态隐藏非当前操作控件，写作/设计视口占比高达 86%",
      "有温度的微动效：弹簧物理曲线反馈每一次点击，告别生硬闪切",
      "上下文感知 AI：不用反复复制粘贴背景，选中即懂你要改什么",
      "开放文件格式：100% 兼容标准 Markdown / PDF / PPTX，永不锁定用户数据",
    ],
    bentoMetrics: [
      { value: "86%", label: "纯粹创作视口占比" },
      { value: "42 项", label: "细节交互重塑" },
      { value: "0 锁定", label: "标准格式自由导出" },
      { value: "10 套", label: "高定光影主题" },
    ],
    archTitle: "核心引擎揭秘：如何做到比上一代快 3 倍且更省电",
    archSubtitle: "底层渲染管线与增量索引全面重写",
    archNodes: ["GPU 加速合成渲染层", "本地语义向量索引引擎", "自适应多版式排版内核", "端云加密同步协议层"],
    archBullets: [
      "内存占用较 1.0 版本直降 46%，轻薄本连续创作续航延长 2.5 小时",
      "支持离线完整编辑与本地知识库检索，飞机高铁无网环境照常工作",
      "开放插件 API，社区开发者 30 分钟即可扩展自定义组件块",
    ],
    chartTitle: "典型创作任务完成耗时对比（分钟，越短越高效）",
    chartSubtitle: "对比传统多软件切换流与 Lumina 2.0 一体化流（N=120 创作者实测）",
    chartData: [
      { label: "传统写方案", value: 95, unit: "分" },
      { label: "Lumina 方案", value: 32, unit: "分" },
      { label: "传统做演示", value: 120, unit: "分" },
      { label: "Lumina 演示", value: 28, unit: "分" },
    ],
    chartBullets: [
      "从灵感大纲到成品演示文稿，端到端耗时平均缩短 71%",
      "94% 的内测创作者表示愿意将其设为每日首选默认工作台",
    ],
    cardsTitle: "三大明星新功能现场首秀",
    cardsSubtitle: "专为产品经理、设计师、科研人员与高校创作者打造",
    cardsBullets: [
      "瞬时结构重排：同一段素材一键在时间轴、Bento 网格与对比表间无损变形",
      "声画同步路演：内置提词器与视线教练，写完即可直接录制高质感宣讲视频",
      "团队多人审阅：支持精确到单页元素的批注与版本快照回溯",
    ],
    deepTitle: "为真实工作场景而生：四大高频人群实测好评",
    deepSubtitle: "覆盖独立开发者、设计团队、高校课题组与咨询顾问",
    deepBullets: [
      "高校科研团队：论文精读笔记一键转组会汇报 PPT，每周节省 4 小时排版",
      "独立产品团队：需求文档、原型图与发布会 Deck 同源同步，告别多版本打架",
      "内容创作者：内置素材知识库自动关联过往金句，保持个人风格一以贯之",
      "咨询与市场团队：内置麦肯锡级图表组件，改数据自动重绘无须手动对齐",
    ],
    deepMetrics: [
      { value: "4.92", label: "内测综合口碑分" },
      { value: "71%", label: "排版时间节省" },
      { value: "12 万+", label: "首发预约人数" },
    ],
    metricsTitle: "社区生态与跨平台体验承诺",
    metricsSubtitle: "开放共创，让每一位用户都能拥有趁手的效率插件",
    metricsCards: [
      { value: "120+", label: "官方/社区模板" },
      { value: "35 个", label: "首批生态插件" },
      { value: "100%", label: "标准格式互通" },
      { value: "24/7", label: "极速反馈响应" },
    ],
    metricsBullets: [
      "全面拥抱开源协议与 MCP 标准，欢迎全球开发者共建插件生态",
      "所有教育邮箱与在校学生享永久 5 折校园扶持计划",
    ],
    funnelTitle: "阶梯式版本矩阵与透明定价策略",
    funnelSubtitle: "个人免费起步，团队按需升级，绝无隐形套路",
    funnelBullets: [
      "个人免费版（¥0）：完整本地画布、10 套结构模板与标准 PDF/PPTX 导出",
      "创作者 Pro（¥29/月）：无限云同步、多模型自由接入与高阶 AI 领航工作流",
      "团队协作版（¥69/人/月）：共享品牌规范库、多人实时批注与权限审计",
      "高校/企业定制：私有化部署、专属安全网关与定制化培训支持",
    ],
    timelineTitle: "2026 全球发布节奏与后续版本预告",
    timelineSteps: [
      { phase: "今日", title: "Web & 桌面公测", detail: "全量开放注册，早鸟用户赠送 30 天 Pro 权益" },
      { phase: "2026.06", title: "插件市场上线", detail: "开放社区模板分成计划与 MCP 工具市场" },
      { phase: "2026.08", title: "iPad 触控适配", detail: "支持 Apple Pencil 批注与无线遥控演讲" },
      { phase: "2026.11", title: "企业知识引擎", detail: "发布组织级私有 RAG 与合规审计套件" },
    ],
    riskRows: [
      { dimension: "迁移成本", before: "旧资料难以导入", after: "一键导入 Notion / Markdown / PPTX" },
      { dimension: "模型依赖", before: "绑定单一收费模型", after: "支持任意自备 API 一键拉取切换" },
    ],
    closingQuote: "把时间还给思考与创造 — Lumina OS 2.0 现已启程",
    closingAuthor: "Lumina 产品团队 · 2026 春季发布会",
    closingBullets: [
      "扫码或访问官网立即免费体验全部核心创作能力",
      "感谢莅临发布会现场，欢迎移步体验区上手实测",
    ],
  }),

  // 8. 顶会论文精读 [瑞士国际网格极简风]
  buildFifteenSlideDeck({
    id: "tpl-paper-swiss",
    category: "学术组会",
    name: "顶会论文精读与组会汇报 · 瑞士国际网格",
    description: "15 页国际期刊/顶会论文精读模板，强秩序感瑞士网格、Motivation 拆解与复现批判",
    visualStyle: "swiss-grid",
    theme: "swiss-crimson",
    eyebrowPrefix: "PAPER READING",
    coverTitle: "Paper Reading: Retrieval-Augmented Verification for Faithful LLMs",
    coverSubtitle: "实验室每周学术组会 · EMNLP / NeurIPS 前沿精读系列 #24",
    coverBullets: [
      "汇报人：陈思远 · 智能计算与自然语言处理实验室",
      "精读论文：FActScore & Self-Refine 联合演进综述（2023–2025）",
      "汇报重点：核心假设、数学形式化、实验漏洞与本组可借鉴切入点",
    ],
    coverMetrics: [
      { value: "EMNLP", label: "顶会发表来源" },
      { value: "1,400+", label: "学术引用量" },
      { value: "3 点", label: "本组可迁移启发" },
    ],
    chapters: ["研究动机与问题定义", "核心算法与形式化推导", "实验结果与批判思考", "对本课题组的启发"],
    painTitle: "现有大模型事实性评测范式的根本缺陷",
    painRows: [
      { dimension: "评估粒度", before: "整段文本打单一 1-5 分，掩盖局部编造", after: "拆解为原子事实（Atomic Facts）逐条验证" },
      { dimension: "人工标注成本", before: "单篇长文专家核验需 15 分钟，难以扩展", after: "检索增强自动核验器，成本降至 1%" },
      { dimension: "长尾知识盲区", before: "仅靠参数化记忆判断，易出现幻觉共谋", after: "外挂权威知识库 BM25+语义混合佐证" },
      { dimension: "反馈闭环", before: "只打分不修正，无法提升生成质量", after: "结合 Self-Refine 迭代重写，忠实度 +18%" },
    ],
    bentoTitle: "论文核心贡献速览（TL;DR）",
    bentoSubtitle: "用四格瑞士网格精准提炼论文的 Problem / Method / Result / Insight",
    bentoBullets: [
      "Problem：长文本生成同时包含正确陈述与隐蔽幻觉，粗粒度指标失效",
      "Method：Atomic Fact Decomposition + Retrieval-Grounded Binary Verification",
      "Result：与人类专家核验的皮尔逊相关系数高达 0.94，速度提升 100 倍",
      "Insight：轻量级检索器 + 细粒度核验，比盲目放大模型参数更有效",
    ],
    bentoMetrics: [
      { value: "0.94", label: "与人工评测相关性" },
      { value: "< 2%", label: "自动估计误差" },
      { value: "100×", label: "评测效率提升" },
      { value: "+18.4%", label: "迭代修正后忠实度" },
    ],
    archTitle: "算法流水线：从长文本生成到原子级证据核验",
    archSubtitle: "解耦「原子拆解、证据检索、蕴含判断、迭代修正」四个阶段",
    archNodes: ["原子命题拆解器", "混合检索证据召回", "NLI 忠实度判别器", "Self-Refine 定向重写"],
    archBullets: [
      "Step 1：将每个句子分解为不可再分的独立原子陈述集合 A = {a1, ..., an}",
      "Step 2：针对每条原子陈述检索 Top-K 权威片段，避免上下文截断",
      "Step 3：计算 Supported 比例并定位 Unsupported 风险项，驱动精准重写",
    ],
    chartTitle: "不同模型在长文本事实忠实度基准上的 FActScore（%）",
    chartSubtitle: "引入检索增强与迭代自我修正前后的对比趋势",
    chartData: [
      { label: "Base-7B", value: 52.4, unit: "%" },
      { label: "Instruct-70B", value: 68.9, unit: "%" },
      { label: "GPT-4o Zero", value: 76.2, unit: "%" },
      { label: "+RAG Verify", value: 88.5, unit: "%" },
      { label: "+Self-Refine", value: 93.1, unit: "%" },
    ],
    chartBullets: [
      "即便强如闭源旗舰模型，零样本长文生成仍有 23.8% 的原子陈述缺乏依据",
      "叠加 RAG 证据核验与定向重写后，忠实度跃升至 93.1%",
    ],
    cardsTitle: "批判性阅读（Critical Review）：论文的三大局限性",
    cardsSubtitle: "读顶会不止看亮点，更要找准后续可发 Paper 的研究缝隙",
    cardsBullets: [
      "局限 01（拆解偏差）：复杂因果句在拆分为原子命题时可能丢失前提条件与逻辑依赖",
      "局限 02（知识库滞后）：当外部检索源本身缺失或存在冲突时，核验器容易误杀真实经历",
      "局限 03（延迟开销）：每条原子陈述串行调用 LLM 核验，难以直接用于实时交互产品",
    ],
    deepTitle: "我们的工程化改进思路：端侧启发式预筛 + 云端精检",
    deepSubtitle: "将顶会方法落地到真实 Web 应用的提速降本方案",
    deepBullets: [
      "本地原子拆解与量化指标正则扫描，10ms 内先行标红高风险夸大句",
      "借助浏览器端 IndexedDB 个人知识库，将「世界知识核验」转为「个人真实经历核验」",
      "批处理合并 NLI 判别提示词，将 API 调用次数从 N 次压缩为 1 次",
      "前端以可解释证据徽章直观呈现风险原因，而非冷冰冰的单一总分",
    ],
    deepMetrics: [
      { value: "10ms", label: "本地预筛耗时" },
      { value: "1 次", label: "批处理云端调用" },
      { value: "90%", label: "核验成本压缩" },
    ],
    metricsTitle: "本组复现实验初步数据校验",
    metricsSubtitle: "在 200 份真实简历与答辩稿样本上的复现验证结果",
    metricsCards: [
      { value: "91.5%", label: "夸大句召回率" },
      { value: "4.2%", label: "误报率控制" },
      { value: "1.3s", label: "端到端核验耗时" },
      { value: "已开源", label: "复现模块代码" },
    ],
    metricsBullets: [
      "验证了原子核验思想在中文求职/答辩垂直领域的高度有效性",
      "已将核心模块集成至团队项目并作为竞赛答辩核心技术亮点",
    ],
    funnelTitle: "从这篇论文延伸出的本组后续研究路线",
    funnelSubtitle: "四步推进：复现 → 垂直改造 → 新基准构建 → 论文投稿",
    funnelBullets: [
      "阶段 1（已完成）：复现原子拆解与混合检索证据评分核心代码",
      "阶段 2（进行中）：引入跨模态证据（如 PPT 图表与口述一致性校验）",
      "阶段 3（计划中）：构建中文简历与答辩防穿帮公开评测集（1,000+ 样本）",
      "阶段 4（目标）：瞄准 ACL / EMNLP Industry Track 或 CCF-B 会议投稿",
    ],
    timelineTitle: "文献脉络演进时间线（2022–2026）",
    timelineSteps: [
      { phase: "2022", title: "Chain-of-Thought", detail: "激发推理链但仍存在中间步骤幻觉" },
      { phase: "2023", title: "FActScore & Self-Refine", detail: "确立原子事实评测与无梯度迭代修正范式" },
      { phase: "2024", title: "Self-RAG & CRAG", detail: "引入检索质量反思与自适应纠正机制" },
      { phase: "2025-26", title: "Multimodal Grounding", detail: "迈向文本+图表+语音全链路实时可信核验" },
    ],
    riskRows: [
      { dimension: "复现差异", before: "闭源核验模型成本高", after: "采用开源 7B + 混合检索平替" },
      { dimension: "中文切分", before: "英文标点规则失效", after: "定制中文分句与量化实体识别器" },
    ],
    closingQuote: "站在顶会巨人的肩膀上，做有真实场景温度的技术创新",
    closingAuthor: "陈思远 · 学术组会精读报告 #24",
    closingBullets: [
      "相关 BibTeX 引用、复现仓库与组会笔记已同步至实验室知识库",
      "欢迎各位师兄师姐与老师展开自由讨论",
    ],
  }),

  // 9. 课程小组汇报 [包豪斯几何模块风]
  buildFifteenSlideDeck({
    id: "tpl-course-bauhaus",
    category: "课程汇报",
    name: "高校课程大作业 / 小组专题汇报 · 包豪斯几何",
    description: "15 页明快清爽的校园课程汇报模板，清晰呈现小组分工、调研数据、系统演示与心得",
    visualStyle: "bauhaus-cards",
    theme: "titanium-violet",
    eyebrowPrefix: "COURSE PROJECT",
    coverTitle: "软件工程课程大作业：校园智慧学习协作平台设计与实现",
    coverSubtitle: "《软件工程与敏捷开发》期末小组项目验收汇报 · 第 04 小组",
    coverBullets: [
      "小组成员：陈思远（组长）、林同学（后端）、周同学（算法）、吴同学（测试）",
      "授课教师：王教授 · 学期：2026 春季学期",
      "交付成果：完整全栈源码 + 需求/设计规格书 + 自动化测试报告",
    ],
    coverMetrics: [
      { value: "4 人", label: "敏捷协作小组" },
      { value: "4 轮", label: "Scrum 迭代冲刺" },
      { value: "98%", label: "需求用例达成" },
    ],
    chapters: ["选题背景与用户调研", "敏捷架构与核心功能", "测试验收与数据展示", "团队分工与课程心得"],
    painTitle: "校内 320 份有效问卷揭示的真实校园学习痛点",
    painRows: [
      { dimension: "小组资料同步", before: "微信群文件过期，版本命名混乱", after: "云端统一知识库，版本历史一目了然" },
      { dimension: "作业分工透明", before: "临近截止才发现进度滞后，容易划水", after: "可视化任务看板，贡献度实时留痕" },
      { dimension: "答辩临场准备", before: "上台照念稿件，超时或忘词频发", after: "内置计时演练台与 AI 提词辅助" },
      { dimension: "期末复习复盘", before: "笔记散落各处，考前抓不住重点", after: "自动提炼知识点闪卡，3D 翻牌记忆" },
    ],
    bentoTitle: "小组敏捷开发实践：用真实工程方法论落地课程项目",
    bentoSubtitle: "严格遵循需求分析 → 原型设计 → 迭代编码 → 持续集成的软件生命周期",
    bentoBullets: [
      "需求建模：输出完整用例图、领域实体 E-R 图与核心时序交互图",
      "Git 协作规范：采用 Feature Branch + PR Code Review 制，零直接推 main",
      "前后端解耦：基于 TypeScript 共享接口契约，并行开发效率提升 2 倍",
      "自动化质量：配置 Lint + Typecheck + 单元/接口测试，确保高分验收",
    ],
    bentoMetrics: [
      { value: "142 次", label: "规范 Git 提交" },
      { value: "28 个", label: "关闭 Issue 卡片" },
      { value: "12 个", label: "核心功能模块" },
      { value: "0 Bug", label: "阻断级缺陷残留" },
    ],
    archTitle: "系统功能模块与三层技术架构全景",
    archSubtitle: "轻量化全栈选型，兼顾学习成本与现代工业级标准",
    archNodes: ["React 19 交互视图层", "状态管理与本地缓存层", "Next.js API 业务逻辑层", "模型服务与文档持久化"],
    archBullets: [
      "采用响应式布局设计，笔记本、平板与教室大屏投影均清晰易读",
      "核心模块支持离线演示，彻底避免教室断网导致答辩翻车",
      "代码结构清晰、注释完善，方便后续学弟学妹二次开发",
    ],
    chartTitle: "4 轮 Scrum 迭代燃尽与功能完成度统计（%）",
    chartSubtitle: "每两周一次 Sprint 评审，稳步推进项目从原型到完整上线",
    chartData: [
      { label: "Sprint 1", value: 25, unit: "%" },
      { label: "Sprint 2", value: 55, unit: "%" },
      { label: "Sprint 3", value: 85, unit: "%" },
      { label: "Sprint 4", value: 100, unit: "%" },
    ],
    chartBullets: [
      "Sprint 2 提前完成核心链路联调，为后期 UI 打磨与压测留出充足缓冲",
      "所有 42 项验收测试用例在 Sprint 4 全部绿灯通过",
    ],
    cardsTitle: "三大课堂亮点功能现场演示预告",
    cardsSubtitle: "接下来将切换到实机浏览器展示以下核心链路",
    cardsBullets: [
      "亮点 01 · 一键导入与智能解析：上传课程资料或文档即可自动提取结构化大纲",
      "亮点 02 · 多版式协作画布：小组同学可快速生成美观统一的答辩演示文稿",
      "亮点 03 · 实时计时与模拟提问：AI 扮演老师提前模拟验收追问，查漏补缺",
    ],
    deepTitle: "小组成员职责矩阵与真实贡献度公示",
    deepSubtitle: "分工明确、互相补位，全员深度参与代码与文档交付",
    deepBullets: [
      "陈思远（组长 / 前端架构）：总体架构设计、核心画布开发、答辩统筹（30%）",
      "林同学（后端 / 接口设计）：API 路由、文档导出引擎与安全校验（25%）",
      "周同学（AI / 算法模块）：提示词工程、知识库检索与评分模型（25%）",
      "吴同学（产品 / QA 测试）：用户调研、原型设计、测试用例与技术文档（20%）",
    ],
    deepMetrics: [
      { value: "4 人", label: "全员代码提交" },
      { value: "8 次", label: "线下站会复盘" },
      { value: "100%", label: "文档代码同步" },
    ],
    metricsTitle: "系统测试与期末验收自查评分表",
    metricsSubtitle: "对照课程大纲评分细则逐项核验达标情况",
    metricsCards: [
      { value: "42/42", label: "功能用例通过" },
      { value: "1.1s", label: "平均首屏加载" },
      { value: "96%", label: "同学试用好评" },
      { value: "完整", label: "规格书与源码" },
    ],
    metricsBullets: [
      "覆盖主流 Chrome / Edge / Safari 浏览器兼容性测试",
      "已完成演示视频录制与 GitHub 仓库规范整理",
    ],
    funnelTitle: "从课本理论到真实工程的四层思维成长",
    funnelSubtitle: "这门软件工程课带给小组最宝贵的收获",
    funnelBullets: [
      "需求阶段：学会先听真实用户声音，而不是关门造车拍脑袋加功能",
      "设计阶段：体会到高内聚低耦合架构在后期改需求时的巨大威力",
      "协作阶段：学会用 Git PR 和接口文档高效沟通，减少 80% 扯皮",
      "交付阶段：理解了「能跑只是起点，稳定、美观、好维护才是工程」",
    ],
    timelineTitle: "16 周课程项目推进完整时间轴",
    timelineSteps: [
      { phase: "W1-W4", title: "选题调研与需求评审", detail: "完成 320 份问卷回收与原型交互确认" },
      { phase: "W5-W8", title: "核心骨架与 MVP 联调", detail: "打通账号体系、基础 CRUD 与前端路由" },
      { phase: "W9-W12", title: "AI 亮点与深度打磨", detail: "接入大模型能力与可视化图表交互" },
      { phase: "W13-W16", title: "全量测试与期末答辩", detail: "完成缺陷清零、文档归档与现场路演" },
    ],
    riskRows: [
      { dimension: "进度延期风险", before: "期中考试周产出下降", after: "提前拆分细颗粒任务，错峰推进" },
      { dimension: "代码冲突", before: "多人改同一大文件", after: "按模块拆分子组件，每日同步主干" },
    ],
    closingQuote: "在协作中写下第一份像样的工业级作品 — 感谢老师与同学们",
    closingAuthor: "软件工程第 04 小组 · 期末项目答辩",
    closingBullets: [
      "接下来进入 2 分钟实机系统演示环节",
      "欢迎老师和同学们随时提问交流",
    ],
  }),

  // 10. 个人作品集展示 [画廊作品集焦点风]
  buildFifteenSlideDeck({
    id: "tpl-portfolio-gallery",
    category: "作品集",
    name: "设计 / 全栈个人作品集展示 · 画廊焦点风",
    description: "15 页策展级个人作品集路演模板，突出审美品味、3 个代表作深度展示与个人品牌",
    visualStyle: "gallery-spotlight",
    theme: "aurora-obsidian",
    eyebrowPrefix: "PORTFOLIO SHOWCASE",
    coverTitle: "Design × Engineering：陈思远个人交互与全栈作品集",
    coverSubtitle: "2024–2026 精选数字产品、可视化系统与 AI 交互实验",
    coverBullets: [
      "个人定位：懂设计审美、能写高性能代码的 Design Engineer",
      "核心技能：React / Next.js / TypeScript / Motion / Figma / AI UX",
      "精选收录：3 个完整上线产品 + 2 组开源交互实验组件",
    ],
    coverMetrics: [
      { value: "3 款", label: "上线完整产品" },
      { value: "680+", label: "GitHub 开源星标" },
      { value: "2 项", label: "国家级竞赛获奖" },
    ],
    chapters: ["关于我与创作理念", "精选作品深度策展", "设计系统与技术实现", "合作方式与未来探索"],
    painTitle: "为什么团队需要既懂视觉体验又懂工程落地的桥梁型人才",
    painRows: [
      { dimension: "设计稿还原", before: "设计与开发反复拉扯，动效和细节打折", after: "端到端一人掌控，像素与物理曲线 100% 还原" },
      { dimension: "AI 交互体验", before: "生硬对话框堆砌，缺乏状态反馈与美感", after: "流式渐进渲染 + 空间化工具面板设计" },
      { dimension: "迭代验证速度", before: "静态原型无法测真实数据与手势手感", after: "直接用代码构建高保真交互原型，当天验证" },
      { dimension: "设计系统维护", before: "设计规范与前端组件库长期不同步", after: "Token 驱动一体化组件体系，改一处全站同步" },
    ],
    bentoTitle: "个人核心能力画像：跨界融合审美与工程深度",
    bentoSubtitle: "以极简克制的视觉语言承载复杂前沿的技术能力",
    bentoBullets: [
      "视觉与动效：精通暗黑玻璃拟态、微光高定图标系统与弹簧微交互",
      "前端架构：熟练驾驭 Next.js App Router、状态隔离与端侧多媒体计算",
      "AI 产品设计：擅长将复杂 Agent 工具链与 RAG 溯源转化为直观界面",
      "全链路闭环：从 0 到 1 独立完成调研、视觉体系、编码上线与数据复盘",
    ],
    bentoMetrics: [
      { value: "3 年", label: "产品与工程实践" },
      { value: "100%", label: "设计代码自研率" },
      { value: "10+", label: "原创动效组件" },
      { value: "Top 5%", label: "竞赛与学业排名" },
    ],
    archTitle: "代表作 01 · FlowStage：电影级 AI 职业表达实训平台",
    archSubtitle: "在极致静谧的暖黑曜石画布上，融合端侧视觉追踪与流式 Agent",
    archNodes: ["Warm Obsidian 视觉体系", "16:9 实时演练舞台", "SSE 流式 AI 领航抽屉", "双色调高定图标系统"],
    archBullets: [
      "首创「双轨无干扰工作台」，将求职冲刺与竞赛答辩优雅收敛于同一套极简导航",
      "自研聚光棱镜品牌标识与 6 色系双色调图标组件，强化旗舰级品牌辨识度",
      "端侧 MediaPipe 人脸 468 点网格精准贴合 16:9 摄像头画面，科技感与克制感兼具",
    ],
    chartTitle: "精选作品核心体验指标实测（满分 100）",
    chartSubtitle: "来自 150+ 真实用户与评审专家的盲测体验评分",
    chartData: [
      { label: "视觉美学分", value: 96, unit: "分" },
      { label: "交互流畅度", value: 94, unit: "分" },
      { label: "信息清晰度", value: 92, unit: "分" },
      { label: "工程完成度", value: 95, unit: "分" },
    ],
    chartBullets: [
      "「像苹果官网一样克制高级」是内测反馈中出现频率最高的评价",
      "全站 Lighthouse Performance 与 Best Practices 均保持在 95+ 水准",
    ],
    cardsTitle: "三组精选作品策展速览",
    cardsSubtitle: "横跨 AI 生产力工具、实时协同文档与数据可视化三大方向",
    cardsBullets: [
      "作品 01 · FlowStage AI：全栈多模态求职与答辩实训平台（Next.js + MediaPipe + MCP）",
      "作品 02 · CloudDoc Canvas：离线优先多人实时协同文档与无限白板（Yjs CRDT + Canvas）",
      "作品 03 · PulseSight Kit：零依赖前端性能可视化监控 SDK 与告警大屏（TypeScript + SVG）",
    ],
    deepTitle: "设计系统拆解：如何在代码中沉淀可复用的高级感",
    deepSubtitle: "拒绝零散硬编码，用 Token、层级与光影规律保证全站一致",
    deepBullets: [
      "色彩层级：6 阶暖黑曜石背景 + 1px 顶部高光描边，自然形成景深层次",
      "字体排印：统一无衬线字族 + 等宽数字 Tabular Nums，数据跳动零抖动",
      "动效规范：统一 260ms 缓动与弹性展开曲线，避免过度炫技干扰阅读",
      "无障碍与字号：内置 100%/112%/125% 全站字号缩放，兼顾日常办公与大屏答辩",
    ],
    deepMetrics: [
      { value: "36 个", label: "基础 UI 原子组件" },
      { value: "10 套", label: "一键切换主题色" },
      { value: "0 告警", label: "严格代码规范" },
    ],
    metricsTitle: "开源社区影响力与个人荣誉里程碑",
    metricsSubtitle: "保持公开构建（Build in Public），让作品被更多人看见",
    metricsCards: [
      { value: "680+", label: "GitHub 累计 Star" },
      { value: "18 篇", label: "深度技术与设计文章" },
      { value: "国一", label: "重点竞赛荣誉" },
      { value: "3.84", label: "本科 GPA（前 8%）" },
    ],
    metricsBullets: [
      "长期维护个人技术博客与开源组件仓库，乐于分享实践踩坑经验",
      "追求「每一次作品迭代都比上一个版本更克制、更锋利」",
    ],
    funnelTitle: "我的产品创作四步工作流（Design × Code Loop）",
    funnelSubtitle: "从模糊灵感到上线旗舰体验的稳定产出闭环",
    funnelBullets: [
      "01 洞察本质：剥离冗余功能，锁定用户最核心的一条高频情绪/效率痛点",
      "02 视觉定调：先确立配色、光影、字体与核心关键帧的审美基准线",
      "03 敏捷编码：用组件化架构快速跑通真实数据流，在浏览器里调出手感",
      "04 极致打磨：逐帧排查微交互、空状态、报错兜底与性能指标",
    ],
    timelineTitle: "2024–2026 个人创作轨迹与下一站方向",
    timelineSteps: [
      { phase: "2024", title: "夯实前端与设计基础", detail: "系统学习 React、TypeScript 与现代交互设计规范" },
      { phase: "2025", title: "深入工程与协同内核", detail: "开源 PulseSight SDK，主导 CloudDoc 协同工作台" },
      { phase: "2026", title: "拥抱多模态 AI 交互", detail: "独立打造 FlowStage 全栈 AI 实训平台冲刺国赛" },
      { phase: "Next", title: "加入一线产品研发团队", detail: "探索 AI Native 桌面与 Web 下一代交互范式" },
    ],
    riskRows: [
      { dimension: "作品演示", before: "仅靠静态截图展示", after: "全部作品均提供可交互在线地址" },
      { dimension: "技术深度", before: "担心只重表面视觉", after: "底层算法、性能压测与架构全自研" },
    ],
    closingQuote: "好设计让人一见倾心，好工程让人长久信赖",
    closingAuthor: "陈思远 · Design Engineer 个人作品集",
    closingBullets: [
      "GitHub: github.com/chensiyuan-fe · Email: chensiyuan.dev@stu.edu.cn",
      "期待与志同道合的团队共同打磨下一个令人惊叹的产品",
    ],
  }),
];
