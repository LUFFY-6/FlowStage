export interface ResumeEducation {
  school: string;
  degree: string;
  major: string;
  period: string;
  gpa: string;
  honors: string;
}

export interface ResumeProject {
  id: string;
  name: string;
  role: string;
  period: string;
  techStack: string[];
  summary: string;
  highlights: string[];
}

export interface ResumeWorkExperience {
  id: string;
  company: string;
  role: string;
  period: string;
  highlights: string[];
}

export interface ResumeProfile {
  name: string;
  targetRole: string;
  phone: string;
  email: string;
  github: string;
  city: string;
  age?: string;
  ethnicity?: string;
  politicalStatus?: string;
  courses?: string;
  avatarDataUrl?: string;
  showAvatar?: boolean;
  education: ResumeEducation;
  extraEducations?: ResumeEducation[];
  workExperiences?: ResumeWorkExperience[];
  projects: ResumeProject[];
  skills: string[];
  campusExperiences?: string[];
  certificates?: string[];
  selfEvaluation?: string;
}

export type PackagingLevel = 0 | 1 | 2;

export interface DiffItem {
  id: string;
  projectId: string;
  projectTitle: string;
  sectionLabel: string;
  original: string;
  rewritten: Record<PackagingLevel, string>;
  addedMetrics: Record<PackagingLevel, string[]>;
  riskNote: Record<PackagingLevel, string>;
  quantPrompt: string;
  quantOptions: string[];
}

export interface AntiBluffQuestion {
  id: string;
  projectId: string;
  sourceLabel: string;
  difficulty: "高风险深挖" | "原理追问" | "边界压测";
  question: string;
  interviewerIntent: string;
  defenseHint: string;
}

export interface JdRadarAxis {
  dimension: string;
  resumeScore: number;
  jdTarget: number;
}

export const INITIAL_RESUME: ResumeProfile = {
  name: "未命名候选人",
  targetRole: "前端开发实习生",
  phone: "138-0000-0000",
  email: "candidate@university.edu.cn",
  github: "github.com/candidate",
  city: "上海",
  education: {
    school: "华东理工大学",
    degree: "本科 · 大三",
    major: "软件工程",
    period: "2023.09 - 2027.06",
    gpa: "3.78 / 4.0（前 12%）",
    honors: "国家励志奖学金、校级程序设计二等奖",
  },
  projects: [],
  skills: ["TypeScript", "React", "Next.js", "Tailwind CSS"],
};

export const SAMPLE_RESUME: ResumeProfile = {
  name: "陈思远",
  targetRole: "前端与 AI 应用研发实习生（2027届 · 可连续实习 5 个月）",
  phone: "139-0024-8816",
  email: "chensiyuan.dev@stu.edu.cn",
  github: "github.com/chensiyuan-fe (680+ Star)",
  city: "杭州 / 上海",
  courses: "数据结构（96）、计算机网络（95）、操作系统（94）、编译原理（92）",
  education: {
    school: "南京邮电大学",
    degree: "本科",
    major: "计算机科学与技术",
    period: "2023.09 - 2027.06",
    gpa: "GPA 3.84 / 4.0（专业前 8%） · CET-6（608分）",
    honors: "传智杯全国总决赛一等奖、蓝桥杯省一、校一等奖学金（连续两年）",
  },
  projects: [
    {
      id: "proj-intern-fe",
      name: "杭州某独角兽云协作公司 · 前端研发实习生",
      role: "协同编辑组实习生",
      period: "2025.07 - 2025.10",
      techStack: ["React 19", "TypeScript", "Vite", "Playwright"],
      summary: "参与企业知识库文档工作台迭代与首屏秒开率专项优化。",
      highlights: [
        "【核心模块交付】：重构富文本斜杠快捷菜单与表格拖拽选区组件 12 个，编写 Playwright 端到端回归测试覆盖核心链路 86%。",
        "【首屏秒开治理】：通过路由懒加载、图标雪碧图合批与预连接优化，知识库文档页 LCP 由 2.6s 降至 0.95s，秒开率提升至 88%。",
      ],
    },
    {
      id: "proj-collab-canvas",
      name: "CloudDoc 实时协同富文本与白板工作台（核心项目）",
      role: "核心前端负责人",
      period: "2025.10 - 2026.03",
      techStack: ["Next.js 15", "TypeScript", "Yjs CRDT", "WebSocket", "Canvas"],
      summary: "面向校园社团与实验小组的多人在线协作文档与流程图白板系统。",
      highlights: [
        "负责前端编辑器页面开发，用 WebSocket 实现了多人同时打字和光标同步功能。",
        "做了一些性能优化，把长文档滚动卡顿的问题修好了，提升了用户体验。",
      ],
    },
    {
      id: "proj-monitor-sdk",
      name: "PulseSight 前端性能与异常轻量监控 SDK（GitHub 开源）",
      role: "独立作者",
      period: "2025.03 - 2025.07",
      techStack: ["TypeScript", "PerformanceObserver", "Rollup", "SourceMap"],
      summary: "零依赖浏览器端埋点与白屏异常采集 SDK，配套可视化告警看板。",
      highlights: [
        "写了错误监听代码和首屏性能采集函数，把数据发给后端并在图表页展示出来。",
        "封装了上报队列，避免页面关闭时丢失日志。",
      ],
    },
  ],
  skills: [
    "语言与框架：熟练掌握 TypeScript、React 19、Next.js App Router，深入理解 Fiber 调度与 Hooks 原理",
    "性能与图形：掌握 Web Vitals 调优、动态高度虚拟滚动、Canvas 四叉树拾取与浏览器渲染合成机制",
    "工程与协议：熟练使用 Vite / Rollup 分包 Tree-shaking、Vitest 单测、WebSocket 与 Yjs CRDT 协同协议",
  ],
};

export const PACKAGING_LEVEL_META: Record<
  PackagingLevel,
  {
    label: string;
    shortDesc: string;
    aiDuration: string;
    thinkingSteps: string[];
  }
> = {
  0: {
    label: "保守写实",
    shortDesc: "严格忠于原经历，修正口语化表述，突出职责边界与技术栈名词",
    aiDuration: "0.8s",
    thinkingSteps: [
      "扫描原始简历动词，替换“做了/写了”等弱动词为工程动词（设计、实现、排查）。",
      "校验技术术语一致性：补齐 WebSocket 心跳、PerformanceObserver 标准 API 名称。",
      "防穿帮检查通过：未引入未经确认的夸大量化指标，零编造风险。",
    ],
  },
  1: {
    label: "亮点放大（STAR）",
    shortDesc: "按情境-任务-行动-结果结构重组，注入可自圆其说的基准测试数据",
    aiDuration: "1.4s",
    thinkingSteps: [
      "识别核心技术壁垒：协同冲突解决（CRDT）与长文档虚拟化渲染。",
      "应用 STAR 法则重构两段项目经历，明确技术痛点与落地指标。",
      "关联右栏防穿帮引擎：已同步生成 3 道面试深挖押题，覆盖 CRDT 断网合并与 sendBeacon 上报。",
    ],
  },
  2: {
    label: "深度重构",
    shortDesc: "对标一线大厂暑期实习高分标准，突出架构权衡、压测指标与工程抽象能力",
    aiDuration: "1.9s",
    thinkingSteps: [
      "抽取架构级亮点：从单点功能拔高至“端侧离线优先状态机 + 零阻塞微任务调度”。",
      "对齐头部互联网前端 JD 高频词：微任务分片、Tree-shaking、SourceMap 还原、P95 延迟。",
      "触发高强度防穿帮预警：建议在演练舞台完成针对“CRDT 内存膨胀治理”的专项压测。",
    ],
  },
};

export const RESUME_DIFFS: DiffItem[] = [
  {
    id: "diff-1",
    projectId: "proj-collab-canvas",
    projectTitle: "CloudDoc 实时协同富文本与白板工作台",
    sectionLabel: "简历第 1 段 · 协同引擎核心亮点",
    original:
      "负责前端编辑器页面开发，用 WebSocket 实现了多人同时打字和光标同步功能。",
    rewritten: {
      0: "主导前端协同编辑模块开发，基于 WebSocket 与 Yjs CRDT 协议实现多人实时文本编辑与光标选区同步，支持断线重连后状态自动对齐。",
      1: "针对多人并发编辑冲突痛点，基于 Yjs（CRDT）与 WebSocket 搭建增量同步层，设计节流广播与心跳重连机制，支持 20 人同屏编辑光标同步延迟稳定在 65ms 以内。",
      2: "主导离线优先协同架构设计：引入 Yjs 状态向量差分同步与 IndexedDB 本地持久化，结合 Awareness 协议压缩光标帧体积 58%，弱网断连恢复合并零冲突，20 并发压测 P95 同步延迟 < 62ms。",
    },
    addedMetrics: {
      0: ["Yjs CRDT", "断线重连"],
      1: ["20 人同屏", "延迟 65ms 以内", "节流广播"],
      2: ["体积压缩 58%", "P95 < 62ms", "IndexedDB 离线合并"],
    },
    riskNote: {
      0: "低穿帮风险 · 只需熟悉 WebSocket 重连与 Yjs 基本概念",
      1: "中等追问风险 · 面试官大概率追问“65ms 延迟如何测得”",
      2: "高强度深挖预警 · 务必掌握 Yjs 状态向量编码与 GC 内存回收机制",
    },
    quantPrompt: "你实测过最多几人同时编辑，或者长文档大概多少字？",
    quantOptions: [
      "校内实验测试 12 人同时编辑，文档约 1.5 万字",
      "用脚本模拟 20 并发 WebSocket 客户端，延迟 60-80ms",
      "仅本地双开窗口联调，暂未做大规模压测（改用保守表述）",
    ],
  },
  {
    id: "diff-2",
    projectId: "proj-collab-canvas",
    projectTitle: "CloudDoc 实时协同富文本与白板工作台",
    sectionLabel: "简历第 1 段 · 渲染性能优化",
    original:
      "做了一些性能优化，把长文档滚动卡顿的问题修好了，提升了用户体验。",
    rewritten: {
      0: "排查万字级文档滚动掉帧瓶颈，通过块级虚拟列表与 React.memo 细粒度订阅减少无关重渲染，明显改善编辑流畅度。",
      1: "定位长文档场景下 DOM 节点膨胀导致的掉帧问题，引入动态高度虚拟滚动与防抖增量排版，将 1.5 万字文档首屏渲染耗时由 1.8s 降至 420ms，滚动帧率稳定在 58-60 FPS。",
      2: "攻克超长文档重排卡顿：基于 ResizeObserver 缓存块级高度并实现时间切片虚拟列表，结合 Web Worker 异步执行大纲 AST 解析，LCP 降低 76%（1.8s -> 420ms），Chrome Performance 长任务数减少 91%。",
    },
    addedMetrics: {
      0: ["块级虚拟列表", "细粒度订阅"],
      1: ["1.8s -> 420ms", "58-60 FPS"],
      2: ["LCP 降低 76%", "长任务减少 91%", "Web Worker"],
    },
    riskNote: {
      0: "低穿帮风险 · 常规 React 渲染优化知识点",
      1: "中等追问风险 · 需能讲清动态高度虚拟滚动的锚点定位逻辑",
      2: "高强度深挖预警 · 面试官可能追问 Worker 通信序列化开销权衡",
    },
    quantPrompt: "优化前后的 Performance 面板数据或文档规模还记得吗？",
    quantOptions: [
      "约 2000 个段落节点，FPS 从 24 提升到 58+",
      "首屏渲染从 1.8 秒降到 0.4 秒左右",
      "未留存量化截图，强调排查定位流程即可",
    ],
  },
  {
    id: "diff-3",
    projectId: "proj-monitor-sdk",
    projectTitle: "PulseSight 前端性能与异常轻量监控 SDK",
    sectionLabel: "简历第 2 段 · 监控 SDK 与可靠上报",
    original:
      "写了错误监听代码和首屏性能采集函数，把数据发给后端并在图表页展示出来。封装了上报队列，避免页面关闭时丢失日志。",
    rewritten: {
      0: "基于 PerformanceObserver 与全局异常钩子采集 LCP/CLS/JS 运行时错误，封装批量缓存队列并结合 sendBeacon 保障页面卸载阶段日志上报。",
      1: "独立设计零依赖前端监控 SDK（Gzip 仅 4.2KB），统一采集 Web Vitals 与 Promise 异常；通过 requestIdleCallback 批量合并与 navigator.sendBeacon 兜底，卸载丢包率由 19% 降至 1.2%。",
      2: "从零构建插件化前端可观测性 SDK（Gzip 3.8KB，Tree-shakeable）：实现采样降噪、行为面包屑追踪与 SourceMap 堆栈反解管线，采用 sendBeacon + fetch keepalive 双通道上报，弱网卸载到达率达 98.8%。",
    },
    addedMetrics: {
      0: ["PerformanceObserver", "sendBeacon"],
      1: ["Gzip 4.2KB", "丢包率 19% -> 1.2%"],
      2: ["Gzip 3.8KB", "SourceMap 反解", "到达率 98.8%"],
    },
    riskNote: {
      0: "低穿帮风险 · 标准浏览器监控 API 实践",
      1: "中等追问风险 · 需清楚 sendBeacon 64KB 载荷限制与降级策略",
      2: "高强度深挖预警 · 需能手写 SourceMap VLQ 解码或解释反解安全隔离",
    },
    quantPrompt: "SDK 打包体积和上报通道做过哪些细节测试？",
    quantOptions: [
      "Rollup 打包后约 4KB，测试过页面关闭时的上报成功率",
      "支持采样率配置和重复错误指纹去重",
      "主要在课程项目内接入，日均上报约 5000 条",
    ],
  },
];

export const ANTI_BLUFF_QUESTIONS: AntiBluffQuestion[] = [
  {
    id: "q-crdt-conflict",
    projectId: "proj-collab-canvas",
    sourceLabel: "源自简历第 1 段 · CloudDoc 协同工作台",
    difficulty: "高风险深挖",
    question:
      "你简历写到用 Yjs 实现了多人零冲突合并与 65ms 同步延迟——如果两个用户断网后同时修改同一段落并重新上线，CRDT 底层是怎么决定最终字符顺序的？65ms 是怎么测出来的？",
    interviewerIntent: "甄别是单纯调包还是理解分布式一致性与真实测量方法",
    defenseHint:
      "拆解 Lamport 逻辑时钟 + ClientID 决胜规则；坦诚说明 65ms 是在局域网 Node 服务下通过双向时间戳 RTT/2 压测所得。",
  },
  {
    id: "q-virtual-scroll",
    projectId: "proj-collab-canvas",
    sourceLabel: "源自简历第 1 段 · 长文档虚拟列表",
    difficulty: "原理追问",
    question:
      "动态高度虚拟滚动里，用户快速拖拽滚动条跳过几百个未渲染段落时，怎么防止滚动条跳动（Scroll Anchoring）以及空白闪烁？",
    interviewerIntent: "考察真实踩坑经验，验证是否亲手实现过高度缓存与缓冲区",
    defenseHint:
      "回答预估高度表 + 二分查找定位起始索引 + ResizeObserver 差值回补 scrollTop，并说明设置上下各 5 屏 overscan。",
  },
  {
    id: "q-beacon-limit",
    projectId: "proj-monitor-sdk",
    sourceLabel: "源自简历第 2 段 · PulseSight 监控 SDK",
    difficulty: "边界压测",
    question:
      "你在 SDK 中使用 sendBeacon 保证页面关闭不丢日志，但如果用户瞬间触发大量报错导致队列超过 64KB 限制，或者处于 Safari 后台挂起态，你的兜底方案是什么？",
    interviewerIntent: "考察对浏览器生命周期 visibilitychange 与上报分片的工程思考",
    defenseHint:
      "优先监听 pagehide / visibilitychange 而非 unload；超过 48KB 阈值按条分片，超限或不支持时降级 fetch keepalive 与 localStorage 延迟重发。",
  },
];

export const SAMPLE_JD_TEXT = `【字节跳动 / 蚂蚁系 · 2026 暑期前端开发实习生 JD】
岗位职责：
1. 参与大规模 Web 协同应用与低代码平台前端架构研发，持续优化首屏与交互帧率；
2. 负责前端工程化、组件库抽象及稳定性监控体系建设，保障核心链路体验；
任职要求：
1. 熟练掌握 TypeScript、React 生态及 Next.js，理解浏览器渲染与事件循环；
2. 具备性能优化实战经验（Web Vitals / 虚拟列表 / 缓存策略）或音视频/Canvas 经验优先；
3. 熟悉自动化测试（Vitest / Playwright）及 CI/CD 发布流者加分。`;

export const JD_RADAR_DATA: JdRadarAxis[] = [
  { dimension: "React / TS 深度", resumeScore: 92, jdTarget: 90 },
  { dimension: "渲染性能优化", resumeScore: 88, jdTarget: 85 },
  { dimension: "协同与网络协议", resumeScore: 90, jdTarget: 80 },
  { dimension: "工程化与监控", resumeScore: 84, jdTarget: 85 },
  { dimension: "自动化测试", resumeScore: 48, jdTarget: 78 },
  { dimension: "跨端与微前端", resumeScore: 56, jdTarget: 75 },
];

export const JD_MISSING_KEYWORDS = [
  { keyword: "Playwright / Vitest 单测覆盖", priority: "高优先", hint: "建议在 SDK 项目补充核心工具函数单测覆盖率说明" },
  { keyword: "Web Vitals (INP / CLS)", priority: "高优先", hint: "将“首屏性能”升级为标准 INP/LCP/CLS 指标口径" },
  { keyword: "GitHub Actions CI/CD", priority: "中优先", hint: "在技能清单与项目工程化中补充自动化构建流水线" },
  { keyword: "Canvas 离屏渲染 / 脏矩形", priority: "中优先", hint: "白板模块可补充离屏缓冲或视口裁剪思路" },
];
