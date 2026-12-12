import type { WorkflowTrack } from "@/lib/flowstage-store";

export type TrackId = WorkflowTrack;

export const NEURAL_THEME = {
  media: {
    orb: "/media/orb.mp4",
    orbPoster: "/media/orb.jpg",
    jelly: "/media/jellyfish.mp4",
    jellyPoster: "/media/jellyfish.jpg",
  },
  pulse: {
    out: ["#fffaf0", "#ecd39e"] as const,
    in: ["#ffffff", "#e3b3c4"] as const,
  },
  dust: ["236,236,232", "230,207,152", "200,205,210", "255,255,255"],
  canvas: {
    additive: true,
    mutual: "236,206,146",
    mutualIn: "232,176,196",
    wiki: "172,224,206",
    link: "205,208,204",
    pulseOne: "190,230,215",
    label: "#e6e7e3",
    spark: ["200,205,210", "225,228,232", "255,236,200"] as const,
    glow: "66",
    light: "#ffffff",
  },
};

export interface FlowStageModuleDef {
  id: TrackId;
  title: string;
  en: string;
  angle: number; // degrees around center orb
  flip: 1 | -1;
  color: string;
  filter: string;
  count: string;
  subValue: string;
  subLabel: string;
  subEn: string;
  tagline: string;
  primaryRoute: string;
}

export const FLOWSTAGE_MODULES: FlowStageModuleDef[] = [
  {
    id: "career",
    title: "求职冲刺",
    en: "Career",
    angle: -116,
    flip: 1,
    color: "#acd6e8",
    filter: "hue-rotate(158deg) saturate(1.08)",
    count: "4",
    subValue: "JD 对齐",
    subLabel: "全链路",
    subEn: "pipeline",
    tagline: "岗位雷达 · 10 维简历工坊 · AI 压力模拟面",
    primaryRoute: "/career",
  },
  {
    id: "baoyan",
    title: "保研推免",
    en: "Baoyan",
    angle: -64,
    flip: -1,
    color: "#c3bcf2",
    filter: "hue-rotate(215deg) saturate(1.12)",
    count: "6",
    subValue: "3 档梯度",
    subLabel: "多维定位",
    subEn: "tiers",
    tagline: "AI 冲稳保定位 · 学术简历 · 夏令营 PPT · 导师面试",
    primaryRoute: "/baoyan",
  },
  {
    id: "abroad",
    title: "出国留学",
    en: "Abroad",
    angle: -10,
    flip: -1,
    color: "#e2e5e8",
    filter: "hue-rotate(185deg) saturate(0.32) brightness(1.16)",
    count: "29",
    subValue: "QS 名校",
    subLabel: "6 地区",
    subEn: "regions",
    tagline: "选校矩阵 · LSE/Oxford/Harvard CV · PS/RL 文书库",
    primaryRoute: "/abroad",
  },
  {
    id: "kaogong",
    title: "考公考编",
    en: "Civil",
    angle: 32,
    flip: -1,
    color: "#e3b3c4",
    filter: "hue-rotate(308deg) saturate(1.06)",
    count: "4",
    subValue: "国省选调",
    subLabel: "公告核查",
    subEn: "channels",
    tagline: "选岗核查清单 · 行测申论复盘 · 结构化模拟面试",
    primaryRoute: "/kaogong",
  },
  {
    id: "kaoyan",
    title: "考研择校",
    en: "Kaoyan",
    angle: 148,
    flip: 1,
    color: "#ace0cf",
    filter: "hue-rotate(118deg) saturate(1.04)",
    count: "74",
    subValue: "24-26 复试",
    subLabel: "官方真线",
    subEn: "schools",
    tagline: "官方复试线库 · 估分冲稳保 · 复试英语与综合问答",
    primaryRoute: "/kaoyan",
  },
  {
    id: "defense",
    title: "竞赛答辩",
    en: "Defense",
    angle: 190,
    flip: 1,
    color: "#ecc98f",
    filter: "saturate(1.06)",
    count: "15",
    subValue: "高定路演",
    subLabel: "共创页",
    subEn: "slides",
    tagline: "15 页高定 PPT 共创 · 评委 X 光体检 · 实时提词答辩",
    primaryRoute: "/ppt",
  },
];

export interface FlowStageBranchItem {
  id: string;
  trackId: TrackId;
  title: string;
  short: string;
  en: string;
  badge: string;
  metricA: [string, string];
  metricB: [string, string];
  mutual: number;
  route: string;
  desc: string;
  highlights: string[];
  relatedIds: string[];
}

export const FLOWSTAGE_BRANCH_ITEMS: FlowStageBranchItem[] = [
  // Career
  {
    id: "career-radar",
    trackId: "career",
    title: "大厂岗位雷达与 JD 拆解",
    short: "岗位雷达 · JD 拆解",
    en: "Job Radar",
    badge: "智能匹配",
    metricA: ["方向", "研发/算法/产品"],
    metricB: ["模式", "一键投递"],
    mutual: 3,
    route: "/career",
    desc: "结构化拆解目标岗位 JD 的必选项与加分项，自动映射到你的简历关键词与面试高频追问。",
    highlights: ["支持按城市、岗位方向筛选真岗", "自动比对简历缺口并生成改写建议", "沉淀投递进度与面经复盘"],
    relatedIds: ["career-resume", "career-studio", "defense-ppt"],
  },
  {
    id: "career-resume",
    trackId: "career",
    title: "STAR 简历工坊与 10 套高定格式",
    short: "求职简历工坊",
    en: "Resume Studio",
    badge: "实时排版",
    metricA: ["格式", "10 套排版"],
    metricB: ["字号", "10-15px 滑杆"],
    mutual: 4,
    route: "/resume",
    desc: "所见即所得一页纸排版，支持 10 套版式与 10 种学术/大厂配色自由组合，字号滑动条精确控页。",
    highlights: ["各赛道简历数据完全隔离，支持一键复用基础档案", "AI 按 STAR 法则量化项目成果", "高清 PDF / Word 无损导出"],
    relatedIds: ["career-radar", "career-studio", "baoyan-resume"],
  },
  {
    id: "career-studio",
    trackId: "career",
    title: "AI 压力面试官与语音实时对练",
    short: "AI 压力模拟面",
    en: "Interview Studio",
    badge: "6 音色 TTS",
    metricA: ["角色", "技术/HR/总监"],
    metricB: ["反馈", "逐题评分"],
    mutual: 3,
    route: "/studio",
    desc: "结合简历与 JD 进行多轮深挖追问，实时语音交互与镜头仪态监测，每题生成结构化得分与参考答法。",
    highlights: ["本地端侧实时仪态监测（0 帧隐私上传）", "支持 6 种面试官音色与自然停顿", "PDF 知识库页级 RAG 佐证追问"],
    relatedIds: ["career-resume", "career-replay", "defense-stage"],
  },
  {
    id: "career-replay",
    trackId: "career",
    title: "表现复盘雷达与成长曲线",
    short: "面后复盘中心",
    en: "Replay Center",
    badge: "数据沉淀",
    metricA: ["维度", "6 维能力"],
    metricB: ["追踪", "逐轮对比"],
    mutual: 2,
    route: "/replay",
    desc: "沉淀每次模拟面试与答辩的逐字稿、扣分点、语言流畅度与核心指标变化趋势。",
    highlights: ["逐题定位薄弱点与改进话术", "自动生成下轮针对性追问清单", "支持导出完整复盘报告"],
    relatedIds: ["career-studio", "kaoyan-studio"],
  },

  // Baoyan
  {
    id: "baoyan-position",
    trackId: "baoyan",
    title: "AI 保研多维定位（冲刺 / 稳妥 / 保底）",
    short: "AI 保研多维定位",
    en: "Tier Radar",
    badge: "证据驱动诊断",
    metricA: ["分区", "冲/稳/保 6 校"],
    metricB: ["维度", "地域+学科+就业"],
    mutual: 4,
    route: "/baoyan",
    desc: "综合本科层次、专业排名、意向地域、优势学科、考研复试线与就业口碑，直接给出 3 栏冲稳保院校清单。",
    highlights: ["支持华东/华北/华南等意向地域多选与城市定向", "严格保障保底档最次为本校，杜绝空泛废话", "自动隐藏无站内数据的字段，理由直击核心"],
    relatedIds: ["baoyan-resume", "baoyan-ppt", "kaoyan-lines"],
  },
  {
    id: "baoyan-resume",
    trackId: "baoyan",
    title: "保研学术简历与套磁信工坊",
    short: "保研学术简历",
    en: "Academic CV",
    badge: "隔离存档",
    metricA: ["模板", "学术/经典双栏"],
    metricB: ["亮点", "科研与竞赛"],
    mutual: 3,
    route: "/resume",
    desc: "专为夏令营与预推免设计的学术简历结构，突出 GPA、排名、论文、竞赛与科研贡献，与求职简历完全隔离。",
    highlights: ["内置保研专属默认示例与 10 套格式自由切换", "支持 10.0-15.0px 连续字号滑杆精细控页", "自动提炼导师最关心的科研产出与方法论"],
    relatedIds: ["baoyan-position", "baoyan-ppt", "abroad-cv"],
  },
  {
    id: "baoyan-ppt",
    trackId: "baoyan",
    title: "夏令营 3 分钟自我介绍 PPT 共创",
    short: "夏令营汇报 PPT",
    en: "Camp Deck",
    badge: "专属预设",
    metricA: ["结构", "科研主线 6 页"],
    metricB: ["体检", "评委 3 秒 X 光"],
    mutual: 3,
    route: "/ppt",
    desc: "专为保研面试打造的 3-5 分钟学术汇报 PPT，涵盖个人背景、科研工作、技术亮点与读研规划。",
    highlights: ["每个赛道独立 PPT 存档，绝不串稿", "逐页生成控时讲稿与导师高频追问", "一键导出 .pptx 与 PDF"],
    relatedIds: ["baoyan-position", "baoyan-studio", "defense-ppt"],
  },
  {
    id: "baoyan-studio",
    trackId: "baoyan",
    title: "导师组英文问答与专业课深挖演练",
    short: "夏令营模拟复试",
    en: "Mentor Interview",
    badge: "中英双语",
    metricA: ["题库", "科研+英语+专业"],
    metricB: ["评估", "逐题打分"],
    mutual: 3,
    route: "/studio",
    desc: "模拟双一流高校导师组连环追问：英文自我介绍、论文细节核查、研究计划可行性压力测试。",
    highlights: ["支持上传论文/简历 PDF 进行页级精准追问", "实时统计语速与逻辑完整度", "复盘自动汇总高频卡壳专业词"],
    relatedIds: ["baoyan-ppt", "baoyan-position", "career-replay"],
  },

  // Abroad
  {
    id: "abroad-matrix",
    trackId: "abroad",
    title: "全球 6 大地区 QS 名校选校矩阵",
    short: "全球名校选校矩阵",
    en: "QS Matrix",
    badge: "29 所名校",
    metricA: ["地区", "英/美/港/新/澳/欧"],
    metricB: ["对比", "均分+语言+学费"],
    mutual: 4,
    route: "/abroad",
    desc: "覆盖英国、美国、中国香港、新加坡、澳大利亚与欧洲 29 所热门名校，按 GPA、雅思/托福与预算一键筛选。",
    highlights: ["清晰区分授课型与研究型硕士申请门槛", "内置官方院校官网与权威申请信源入口", "自动联动文书清单与时间线"],
    relatedIds: ["abroad-cv", "abroad-toolkit", "baoyan-position"],
  },
  {
    id: "abroad-cv",
    trackId: "abroad",
    title: "LSE / Oxford / Harvard 国际英文 CV",
    short: "国际英文 CV 工坊",
    en: "Global CV",
    badge: "3 套原版版式",
    metricA: ["模板", "LSE/Oxford/Harvard"],
    metricB: ["语言", "纯正英文排版"],
    mutual: 3,
    route: "/resume",
    desc: "内置伦敦政经、牛津与哈佛商学院三套国际经典英文 CV 排版，告别中式简历违和感。",
    highlights: ["全英文 Academic / Finance / Consulting 规范字距", "出国赛道独立存档，与中文求职简历完全隔离", "实时预览并支持无损 PDF 导出"],
    relatedIds: ["abroad-matrix", "abroad-toolkit", "baoyan-resume"],
  },
  {
    id: "abroad-toolkit",
    trackId: "abroad",
    title: "PS / RL / 成绩单翻译文书工具箱",
    short: "PS / RL 文书工具箱",
    en: "Essay Toolkit",
    badge: "中英对照",
    metricA: ["清单", "PS/RL/在读证明"],
    metricB: ["规范", "避坑+高分句式"],
    mutual: 3,
    route: "/abroad",
    desc: "整合个人陈述（PS/SOP）、学术/实习推荐信（RL）结构框架与中英文成绩单/在读证明翻译自查清单。",
    highlights: ["提供 5 段式 PS 结构与高分学术动词替换表", "覆盖教授/导师推荐信差异化写法", "逐项勾选申请材料防漏交"],
    relatedIds: ["abroad-matrix", "abroad-cv", "abroad-interview"],
  },
  {
    id: "abroad-interview",
    trackId: "abroad",
    title: "海外院校全英文视频面与 Kira 演练",
    short: "全英文视频模拟面",
    en: "English Mock",
    badge: "限时作答",
    metricA: ["场景", "Kira / Zoom 面"],
    metricB: ["维度", "表达+逻辑"],
    mutual: 2,
    route: "/studio",
    desc: "还原商科与理工科海外硕士 Kira 限时录像面及教授 Zoom 学术面，训练英文即兴组织能力。",
    highlights: ["模拟准备 30s + 作答 90s 真实倒计时", "结合个人 PS 与 CV 定制英文追问", "自动润色地道英文表达"],
    relatedIds: ["abroad-toolkit", "baoyan-studio"],
  },

  // Defense
  {
    id: "defense-ppt",
    trackId: "defense",
    title: "15 页高定答辩 PPT 对话式共创作战室",
    short: "高定 PPT 共创作战室",
    en: "PPT Co-Pilot",
    badge: "所见即所得",
    metricA: ["模板", "10 套高定骨架"],
    metricB: ["改稿", "对话式实时修改"],
    mutual: 4,
    route: "/ppt",
    desc: "专为挑战杯、互联网+、传智杯与毕业答辩打造的 PPT 共创引擎，点击画布原地改字，或直接让 AI 重排整页。",
    highlights: ["内置评委 3 秒 X 光体检评分", "每页自动生成控时演讲稿与评委毒舌追问", "完整支持原生 .pptx 导入编辑与导出"],
    relatedIds: ["defense-stage", "defense-xray", "baoyan-ppt"],
  },
  {
    id: "defense-xray",
    trackId: "defense",
    title: "评委 3 秒 X 光体检与逻辑排雷",
    short: "评委 X 光体检",
    en: "Judge X-Ray",
    badge: "痛点扫描",
    metricA: ["视角", "国赛评委标准"],
    metricB: ["检查", "数据+壁垒+落地"],
    mutual: 3,
    route: "/ppt",
    desc: "从国赛评委视角逐页扫描 PPT 的信息密度、对比数据缺失、技术壁垒模糊与商业闭环漏洞。",
    highlights: ["给出每页精确得分与一行式改进指令", "一键将文字堆砌页转为双栏对比表或指标卡", "自动对齐竞赛评审评分细则"],
    relatedIds: ["defense-ppt", "defense-stage"],
  },
  {
    id: "defense-stage",
    trackId: "defense",
    title: "全屏路演提词与评委高压质询演练",
    short: "路演提词与质询",
    en: "Live Stage",
    badge: "控时演练",
    metricA: ["节奏", "每页精确控时"],
    metricB: ["追问", "国赛评委模式"],
    mutual: 4,
    route: "/studio",
    desc: "带着你共创好的 PPT 直接进入演练舞台，边翻页边看智能提词与语速提示，演完立刻接受评委连环质询。",
    highlights: ["翻页与讲稿自动同步，超速/超时实时预警", "模拟评委从创新性、落地性、竞品差异发难", "支持完整录屏级文字复盘"],
    relatedIds: ["defense-ppt", "career-replay", "career-studio"],
  },

  // Kaoyan
  {
    id: "kaoyan-lines",
    trackId: "kaoyan",
    title: "2024–2026 官方考研复试线与院线库",
    short: "官方复试线库",
    en: "Score Archive",
    badge: "74 校已收录",
    metricA: ["目录", "116 所院校目录"],
    metricB: ["覆盖", "2024–2026 真线"],
    mutual: 3,
    route: "/kaoyan",
    desc: "收录 116 所高校目录，其中 74 所附 2024–2026 年官方院系/学校复试线与原公告链接，支持估分对照与复试模拟。",
    highlights: ["直达研招网与各校研究生院权威公告入口", "按初试估分自动划分冲刺、稳妥、保底区间", "清晰标注单科线与复录比变化"],
    relatedIds: ["kaoyan-resume", "kaoyan-studio", "baoyan-position"],
  },
  {
    id: "kaoyan-resume",
    trackId: "kaoyan",
    title: "考研复试简历与科研实践梳理",
    short: "考研复试简历",
    en: "Re-exam CV",
    badge: "复试专用",
    metricA: ["重点", "初试成绩+毕设"],
    metricB: ["排版", "10 套学术格式"],
    mutual: 2,
    route: "/resume",
    desc: "突出初试高分科目、核心专业课成绩、本科毕业设计与项目实践，让复试老师 10 秒抓到你的工程与科研潜力。",
    highlights: ["考研赛道独立数据隔离，不与求职简历混用", "一键优化毕业设计描述为学术化表达", "同步生成简历高频追问题库"],
    relatedIds: ["kaoyan-lines", "kaoyan-studio"],
  },
  {
    id: "kaoyan-studio",
    trackId: "kaoyan",
    title: "复试专业课抽题与英语口语模拟",
    short: "复试英语与综合面",
    en: "Re-exam Mock",
    badge: "全真模拟",
    metricA: ["流程", "英语+专业+综合"],
    metricB: ["纠偏", "逐题评分建议"],
    mutual: 3,
    route: "/studio",
    desc: "按高校真实复试流程演练英文自我介绍、英语日常问答、408 核心专业课抽题与导师开放性提问。",
    highlights: ["支持按目标院校特点定制专业课追问深度", "语音作答自动评估流利度与关键词命中率", "复盘自动汇总薄弱知识点清单"],
    relatedIds: ["kaoyan-lines", "kaoyan-resume", "career-replay"],
  },

  // Kaogong
  {
    id: "kaogong-filter",
    trackId: "kaogong",
    title: "国考 / 省考 / 选调 / 事业编选岗核查",
    short: "4 通道选岗核查",
    en: "Post Filter",
    badge: "官方信源",
    metricA: ["通道", "国/省/选调/事业"],
    metricB: ["核验", "专业+应届+政治"],
    mutual: 3,
    route: "/kaogong",
    desc: "梳理国考、省考、定向选调与事业单位四大招录通道的核心报考条件与官方报名网站，避免填报资格踩坑。",
    highlights: ["内置国家公务员局与各省人事考试网权威直达", "逐项核查专业目录、应届身份、基层工作年限", "结合招录比规划稳妥报岗策略"],
    relatedIds: ["kaogong-study", "kaogong-interview"],
  },
  {
    id: "kaogong-study",
    trackId: "kaogong",
    title: "行测模块提分与申论时政素材库",
    short: "行测申论复盘",
    en: "Exam Strategy",
    badge: "精准提分",
    metricA: ["模块", "资料/判断/言语"],
    metricB: ["申论", "大作文立意框架"],
    mutual: 2,
    route: "/kaogong",
    desc: "围绕高性价比模块制定阶段刷题节奏，沉淀申论小题采分点规范与人民网/学习强国权威政策表述。",
    highlights: ["按正确率与耗时定位提分优先级", "整理高频基层治理与新质生产力范文框架", "直连权威官方政策解读信源"],
    relatedIds: ["kaogong-filter", "kaogong-interview"],
  },
  {
    id: "kaogong-interview",
    trackId: "kaogong",
    title: "结构化 / 无领导小组全真考场演练",
    short: "结构化模拟面试",
    en: "Structured Mock",
    badge: "考官视角",
    metricA: ["题型", "综合/应急/人际"],
    metricB: ["反馈", "站位+条理+仪态"],
    mutual: 3,
    route: "/studio",
    desc: "还原真实考场 15 分钟 3 题计时节奏，AI 考官从政府实务站位、答题条理与语言感染力逐题点评。",
    highlights: ["端侧摄像头实时检测眼神交流与坐姿端正度", "逐题给出去模板化高分参考答案", "覆盖综合分析、计划组织、应急应变全题型"],
    relatedIds: ["kaogong-filter", "kaogong-study", "career-replay"],
  },
];

// Build radial neural graph for NetworkCanvas (exact same BFS growth & bidirectional pulse engine)
export interface NeuralGraphNode {
  id: string;
  title: string;
  short: string;
  kind: "core" | TrackId | "concept" | "source";
  deg: number;
}

export interface NeuralGraphLink {
  a: string;
  b: string;
  s: string;
  kind: "contain" | "wiki" | "resonance";
  both: boolean;
  w: number;
}

export interface FlowStageNeuralGraph {
  nodes: NeuralGraphNode[];
  links: NeuralGraphLink[];
  layout: Record<string, [number, number]>;
  kinds: Record<string, { label: string; en: string; color: string }>;
}

const SHARED_CONCEPTS = [
  { id: "c:star", title: "STAR 量化", tracks: ["career", "baoyan", "abroad"] as TrackId[] },
  { id: "c:rag", title: "页级 RAG", tracks: ["career", "baoyan", "defense"] as TrackId[] },
  { id: "c:tts", title: "多音色语音", tracks: ["career", "abroad", "kaogong"] as TrackId[] },
  { id: "c:xray", title: "评委 X 光", tracks: ["defense", "baoyan"] as TrackId[] },
  { id: "c:tier", title: "冲稳保梯度", tracks: ["baoyan", "kaoyan", "abroad"] as TrackId[] },
  { id: "c:source", title: "权威官方信源", tracks: ["baoyan", "kaoyan", "kaogong", "abroad"] as TrackId[] },
  { id: "c:cv", title: "隔离简历工坊", tracks: ["career", "baoyan", "abroad", "kaoyan"] as TrackId[] },
  { id: "c:privacy", title: "端侧零上传", tracks: ["career", "defense", "kaogong"] as TrackId[] },
];

export function buildFlowStageNeuralGraph(): FlowStageNeuralGraph {
  const kinds: Record<string, { label: string; en: string; color: string }> = {
    core: { label: "心流中枢", en: "Core", color: "#ecd9a6" },
    concept: { label: "核心引擎", en: "Engine", color: "#e4e6e8" },
    source: { label: "权威信源", en: "Source", color: "#98a6a1" },
  };
  for (const m of FLOWSTAGE_MODULES) {
    kinds[m.id] = { label: m.title, en: m.en, color: m.color };
  }

  const nodes: NeuralGraphNode[] = [
    { id: "core", title: "FlowStage 心流中枢", short: "心流中枢", kind: "core", deg: 6 },
  ];
  const links: NeuralGraphLink[] = [];
  const layout: Record<string, [number, number]> = { core: [0, 0] };

  // Track anchor nodes + branch nodes around each track angle
  FLOWSTAGE_MODULES.forEach((m, mi) => {
    const anchorId = `track:${m.id}`;
    const rad = (m.angle * Math.PI) / 180;
    nodes.push({ id: anchorId, title: m.title, short: m.title, kind: m.id, deg: 5 });
    layout[anchorId] = [Math.cos(rad) * 210, Math.sin(rad) * 165];
    links.push({ a: "core", b: anchorId, s: "core", kind: "contain", both: false, w: 2 });

    const branchItems = FLOWSTAGE_BRANCH_ITEMS.filter((b) => b.trackId === m.id);
    branchItems.forEach((item, bi) => {
      const spread = (bi - (branchItems.length - 1) / 2) * 0.28;
      const dist = 315 + (bi % 2) * 58;
      const a = rad + spread;
      nodes.push({
        id: item.id,
        title: item.title,
        short: item.short,
        kind: m.id,
        deg: 3 + item.mutual,
      });
      layout[item.id] = [
        Math.cos(a) * dist + Math.sin(mi * 2.1 + bi) * 18,
        Math.sin(a) * dist * 0.8 + Math.cos(mi * 1.7 + bi) * 14,
      ];
      links.push({ a: anchorId, b: item.id, s: anchorId, kind: "contain", both: false, w: 1 });
    });
  });

  // Cross-item bidirectional resonance links
  const seenEdge = new Set<string>();
  for (const item of FLOWSTAGE_BRANCH_ITEMS) {
    for (const rel of item.relatedIds) {
      const key = [item.id, rel].sort().join("|");
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      links.push({
        a: item.id,
        b: rel,
        s: item.id,
        kind: "resonance",
        both: true,
        w: 2.5,
      });
    }
  }

  // Shared core capability concept nodes forming an inner luminous ring
  SHARED_CONCEPTS.forEach((c, idx) => {
    const angle = (idx / SHARED_CONCEPTS.length) * Math.PI * 2 + 0.35;
    const r = 135 + (idx % 2) * 42;
    nodes.push({
      id: c.id,
      title: c.title,
      short: c.title,
      kind: "concept",
      deg: c.tracks.length + 2,
    });
    layout[c.id] = [Math.cos(angle) * r * 1.15, Math.sin(angle) * r * 0.88];
    links.push({ a: "core", b: c.id, s: "core", kind: "wiki", both: false, w: 1 });
    c.tracks.forEach((tid) => {
      links.push({
        a: c.id,
        b: `track:${tid}`,
        s: c.id,
        kind: "wiki",
        both: idx % 2 === 0,
        w: 1.5,
      });
    });
  });

  return { nodes, links, layout, kinds };
}

export interface GraphAskCard {
  tone: "gold" | "mint";
  title: string;
  en: string;
  text: string;
  items: { id: string; trackId: TrackId; label: string; color: string }[];
}

export function askFlowStageGraph(query: string): GraphAskCard[] {
  const q = query.trim().toLowerCase();
  const byTrack = (tid: TrackId) => FLOWSTAGE_MODULES.find((m) => m.id === tid)!;
  const toChip = (item: FlowStageBranchItem) => ({
    id: item.id,
    trackId: item.trackId,
    label: item.short,
    color: byTrack(item.trackId).color,
  });

  if (q.includes("保研") || q.includes("推免") || q.includes("夏令营")) {
    const list = FLOWSTAGE_BRANCH_ITEMS.filter((x) => x.trackId === "baoyan");
    return [
      {
        tone: "gold",
        title: "保研推免全链路已就绪",
        en: "Baoyan Pipeline",
        text: "建议按「AI 多维冲稳保定位 → 学术简历工坊 → 夏令营 3 分钟 PPT → 导师模拟复试」依次推进。",
        items: list.map(toChip),
      },
    ];
  }

  if (q.includes("简历") || q.includes("cv") || q.includes("模板")) {
    const list = FLOWSTAGE_BRANCH_ITEMS.filter(
      (x) => x.route === "/resume" || x.id.includes("resume") || x.id.includes("cv")
    );
    return [
      {
        tone: "gold",
        title: "4 大赛道隔离简历工坊 + 13 套中英排版",
        en: "Isolated Resume Studios",
        text: "求职/保研/考研支持 10 套中文格式 + 10-15px 字号滑杆；出国内置 LSE / Oxford / Harvard 英文原版 CV。",
        items: list.map(toChip),
      },
    ];
  }

  if (q.includes("ppt") || q.includes("答辩") || q.includes("路演") || q.includes("竞赛")) {
    const list = FLOWSTAGE_BRANCH_ITEMS.filter(
      (x) => x.trackId === "defense" || x.route === "/ppt"
    );
    return [
      {
        tone: "gold",
        title: "PPT 共创作战室与评委 3 秒 X 光体检",
        en: "Defense & Pitch",
        text: "支持原地点击编辑、对话式 AI 改稿、原生 .pptx 导入导出，以及带稿直接进入全屏路演提词舞台。",
        items: list.map(toChip),
      },
    ];
  }

  if (q.includes("留学") || q.includes("出国") || q.includes("qs") || q.includes("文书")) {
    const list = FLOWSTAGE_BRANCH_ITEMS.filter((x) => x.trackId === "abroad");
    return [
      {
        tone: "mint",
        title: "29 所 QS 名校选校 + PS/RL 文书工具箱",
        en: "Global Study",
        text: "覆盖英美港新澳欧 6 大地区，配套国际英文 CV 与中英成绩单/在读证明翻译清单。",
        items: list.map(toChip),
      },
    ];
  }

  if (q.includes("考研") || q.includes("考公") || q.includes("复试")) {
    const list = FLOWSTAGE_BRANCH_ITEMS.filter(
      (x) => x.trackId === "kaoyan" || x.trackId === "kaogong"
    );
    return [
      {
        tone: "mint",
        title: "考研官方复试线库与考公 4 通道核查",
        en: "Kaoyan & Civil",
        text: "所有分数线与报名入口均直连官方权威信源，配套复试与结构化模拟考场。",
        items: list.map(toChip),
      },
    ];
  }

  // Fuzzy keyword search across all 21 items
  const matched = FLOWSTAGE_BRANCH_ITEMS.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.short.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.en.toLowerCase().includes(q)
  );

  if (matched.length > 0) {
    return [
      {
        tone: "gold",
        title: `图谱命中 ${matched.length} 个相关能力节点`,
        en: "Graph Matches",
        text: "点击下方任意节点，将直接展开对应赛道水母并定位到该模块详情。",
        items: matched.slice(0, 6).map(toChip),
      },
    ];
  }

  return [
    {
      tone: "gold",
      title: "FlowStage 六大去向备战图谱总览",
      en: "Overview",
      text: "共集成 6 大去向、21 个核心模块与 21 个官方权威信源。你可以直接点击下方热门起点或任意游动水母展开。",
      items: [
        FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === "baoyan-position")!,
        FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === "career-resume")!,
        FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === "defense-ppt")!,
        FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === "abroad-matrix")!,
        FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === "kaoyan-lines")!,
        FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === "kaogong-interview")!,
      ].map(toChip),
    },
  ];
}
