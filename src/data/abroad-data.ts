export type AbroadRegionId =
  | "usa"
  | "uk"
  | "europe"
  | "hk"
  | "macau"
  | "nz";

export interface AbroadRegionProfile {
  id: AbroadRegionId;
  name: string;
  englishName: string;
  duration: string; // 学制
  annualCostRmb: string; // 年均总花销区间
  annualCostMinWan: number; // 万元，用于预算自动匹配
  annualCostMaxWan: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  languageReq: string;
  standardizedTest: string;
  workVisa: string;
  qsHighlight: string;
  bestFor: string;
  pros: string[];
  cons: string[];
}

export interface AbroadTimelineStage {
  step: string;
  period: string;
  title: string;
  summary: string;
  checklist: string[];
}

import type { DataSourceType } from "@/lib/data-provenance";

export interface AbroadUniversityItem {
  id: string;
  regionId: AbroadRegionId;
  name: string;
  englishName: string;
  qsRank: number;
  qsEdition: string;
  qsSourceType: DataSourceType;
  qsSourceUrl?: string;
  duration: string;
  durationYears: number; // 数值化学制，用于精确总预算计算（禁止使用 1.3/2.1 经验系数）
  totalCostWan: number; // 总花费估算（人民币万）
  costSourceType: DataSourceType;
  tuitionNote?: string;
  tuitionSourceUrl?: string;
  minGpaPct: number; // 规则参考本科均分（百分制）
  ieltsReq: number;
  strengths: string[];
  difficulty: "顶尖冲刺" | "高竞争力" | "性价比优选" | "友好稳妥";
}

export const ABROAD_REGIONS: AbroadRegionProfile[] = [
  {
    id: "usa",
    name: "美国",
    englishName: "United States",
    duration: "1.5 - 2 年（部分商科/工程 1 年）",
    annualCostRmb: "45 - 70 万 / 年",
    annualCostMinWan: 45,
    annualCostMaxWan: 70,
    difficulty: 5,
    languageReq: "托福 95-105+ / 雅思 7.0+",
    standardizedTest: "多数顶尖项目建议/要求 GRE / GMAT",
    workVisa: "STEM 专业享 3 年 OPT 工签（非 STEM 1 年）",
    qsHighlight: "QS 前 50 占近半壁江山，科研与硅谷产业全球顶尖",
    bestFor: "预算充足、追求全球顶尖学术资源或冲刺北美科技/金融大厂",
    pros: ["顶尖名校与诺奖级实验室密度全球第一", "STEM 专业 3 年 OPT 缓冲期，起薪全球最高", "跨学科选课与科研转博路径最灵活"],
    cons: ["学费与生活开销最高（两年常破百万）", "签证审核与 H-1B 抽签存在不确定性", "申请材料最繁琐（常需 GRE + 3 封强推）"],
  },
  {
    id: "uk",
    name: "英国",
    englishName: "United Kingdom",
    duration: "1 年授课型（研究型 2 年）",
    annualCostRmb: "35 - 55 万 / 全程",
    annualCostMinWan: 35,
    annualCostMaxWan: 55,
    difficulty: 4,
    languageReq: "雅思 6.5 - 7.5（支持先申后补语言）",
    standardizedTest: "绝大多数专业无需 GRE/GMAT",
    workVisa: "毕业生 PSW 签证（2 年留英求职）",
    qsHighlight: "G5 与王爱曼华常年稳居 QS 前 100，国内落户/名企认可度高",
    bestFor: "追求 1 年高效拿高 QS 硕士、快速回国参加秋招/考公选调",
    pros: ["1 年学制时间成本极低，整体总花销反而低于美国 2 年", "支持无雅思先递交拿 Conditional Offer", "QS 前 100 院校数量多，极契合国内落户与校招 List"],
    cons: ["1 年课程密度极大，几乎无长假期做本地实习", "极度看重本科院校 List（985/211 vs 双非均分差 5-8 分）"],
  },
  {
    id: "europe",
    name: "欧洲大陆",
    englishName: "Continental Europe (DE/CH/NL/FR)",
    duration: "1.5 - 2 年（英授项目丰富）",
    annualCostRmb: "10 - 28 万 / 年",
    annualCostMinWan: 10,
    annualCostMaxWan: 28,
    difficulty: 3,
    languageReq: "雅思 6.5 - 7.0（德国/荷兰/瑞士全英授居多）",
    standardizedTest: "部分顶尖理工（如 ETH/TUM）要求 GRE 或课程匹配度",
    workVisa: "德/荷/法均提供 1-1.5 年找工作签证，蓝卡门槛友好",
    qsHighlight: "苏黎世联邦理工(ETH)、慕尼黑工大(TUM)、代尔夫特(TUD) 工科全球前 30",
    bestFor: "工科/理科硬核背景、看重极高性价比（10-25 万/年）与扎实工业界实习",
    pros: ["德国/法国公立大学免学费或极低注册费，堪称「性价比之王」", "理工与工程教育极其扎实，欧洲工业与汽车/芯片资源丰富", "申根签证畅游欧洲 29 国"],
    cons: ["极度看重本科核心课程学分匹配度（跨专业难度大）", "德国需 APS 审核，毕业论文与考试严谨、延毕率略高"],
  },
  {
    id: "hk",
    name: "中国香港",
    englishName: "Hong Kong SAR",
    duration: "1 年授课型（MPhil 研究型 2 年）",
    annualCostRmb: "28 - 45 万 / 全程",
    annualCostMinWan: 28,
    annualCostMaxWan: 45,
    difficulty: 4,
    languageReq: "雅思 6.5+ / 托福 80+（部分专业接受六级，但港三基本要雅思）",
    standardizedTest: "商科顶尖建议 GMAT，理工一般无需 GRE",
    workVisa: "IANG 签证无条件留港 2 年，满 7 年可拿永居",
    qsHighlight: "港大/港中文/港科大稳居 QS 前 60，港五全部进入世界前 70",
    bestFor: "离家近、兼顾大湾区/内地秋招与留港发展的务实型申请者",
    pros: ["1 年学制 + 离家近，可随时回深圳/内地参加秋招面试", "港五 QS 排名极高，国内体制内与大厂认可度顶级", "IANG 留港与大湾区人才政策红利大"],
    cons: ["近年申请极其内卷，Rolling 滚动录取需 9-10 月尽早投递", "香港租房成本高，1 年节奏紧凑"],
  },
  {
    id: "macau",
    name: "中国澳门",
    englishName: "Macau SAR",
    duration: "2 年硕士",
    annualCostRmb: "12 - 22 万 / 年",
    annualCostMinWan: 12,
    annualCostMaxWan: 22,
    difficulty: 2,
    languageReq: "普遍接受大学英语六级 430+ 或雅思 6.0（双语友好）",
    standardizedTest: "无须 GRE / GMAT（内地应届生部分需考研初试过国家线）",
    workVisa: "大湾区与横琴深合区发展便利，回内地学历 100% 留服认证",
    qsHighlight: "澳门大学稳居 QS 前 250，澳门科技大学跃升迅速",
    bestFor: "预算有限、英语暂未考出雅思或作为考研/港新双保险保底跳板",
    pros: ["学费与生活开销远低于英美港，2 年总费用约 25-40 万", "承认六级成绩，对准备时间紧张的同学极友好", "英文授课环境 + 留服认证，可正常考公选调与读博"],
    cons: ["名校梯队集中在澳大/澳科大/澳城大，选择面较窄", "本地就业体量较小，多数毕业生回内地大湾区发展"],
  },
  {
    id: "nz",
    name: "新西兰",
    englishName: "New Zealand",
    duration: "1 - 2 年（常见 1.5 年）",
    annualCostRmb: "24 - 34 万 / 年",
    annualCostMinWan: 24,
    annualCostMaxWan: 34,
    difficulty: 2,
    languageReq: "雅思 6.5（单项不低于 6.0）",
    standardizedTest: "无需 GRE / GMAT",
    workVisa: "硕士毕业直接获 3 年开放工签，绿色清单职业移民友好",
    qsHighlight: "全部 8 所公立大学均在 QS 前 500，奥克兰大学稳居 QS 前 70",
    bestFor: "追求高生活品质、稳妥拿到 QS 前 100 文凭或有海外长期定居意向",
    pros: ["硕士毕业直接给 3 年开放工签，政策稳定友好", "申请门槛透明、不卡死 985/211 名单，对双非友好", "自然生态与安全系数全球名列前茅"],
    cons: ["本地科技/金融岗位规模不及英美澳", "地理位置偏南半球，回国飞行时间约 11-12 小时"],
  },
];

export const ABROAD_TIMELINE_STAGES: AbroadTimelineStage[] = [
  {
    step: "01",
    period: "大二下 — 大三上",
    title: "核心硬指标筑底（GPA + 背景提升）",
    summary: "海外申请最看重本科均分 GPA，大三阶段必须稳住专业核心课并攒 1-2 段高质量实习或科研。",
    checklist: [
      "计算百分制加权均分与 4.0 制 GPA（目标 85+ 冲名校，80+ 稳主申）",
      "完成 1-2 段与申请方向高度相关的实习 / 实验室科研项目",
      "梳理目标国家清单与家庭年度预算区间",
    ],
  },
  {
    step: "02",
    period: "大三寒假 — 大三下",
    title: "语言考试与标化冲刺（雅思 / 托福 / GRE）",
    summary: "尽量在大三暑假前考出合格语言成绩，避免大四网申季一边刷语言一边改文书手忙脚乱。",
    checklist: [
      "主申英/港/欧/新优先考雅思（目标 6.5-7.0）；主申美优先考托福（目标 100+）",
      "申请美国顶尖理工/商科同步备考 GRE（320+）或 GMAT（680+）",
      "确定 2-3 位熟悉自己的推荐人（授课教授或实习主管）",
    ],
  },
  {
    step: "03",
    period: "大三暑假（6 - 8 月）",
    title: "精准定校与全套英文文书打磨",
    summary: "按「2 所冲刺 + 4 所主申 + 2 所保底」配置梯队，打造高辨识度的英文 CV 与个人陈述 PS。",
    checklist: [
      "准备中英文官方成绩单、在读证明与均分证明（教务处盖章）",
      "在 FlowStage 简历工坊打磨 1 页干练英文学术/求职 CV",
      "完成个人陈述（PS / SOP）与 2-3 封推荐信（RL）初稿润色",
    ],
  },
  {
    step: "04",
    period: "大四上（9 月 — 次年 2 月）",
    title: "网申抢先递交与面试压测",
    summary: "英/港/澳/新多采用 Rolling 滚动录取「先到先得」，务必抢占第一轮黄金窗口。",
    checklist: [
      "9-10 月第一批递交英/港/欧/新网申；11-1 月按 Deadline 递交美国网申",
      "在 FlowStage 演练舞台针对英文自我介绍与专业追问完成 3 轮模拟面",
      "收到多个 Offer 后对比课程设置、奖学金与就业资源，按时缴纳留位费",
    ],
  },
  {
    step: "05",
    period: "大四下（4 - 8 月）",
    title: "换取无条件录取、签证与行前启程",
    summary: "顺利毕业拿到双证后换取 Unconditional Offer，办理学生签证与住宿机票。",
    checklist: [
      "提交最终毕业证、学位证与完整成绩单换取 Uncon / CAS / I-20",
      "准备资金存款证明、体检与学生签证递签",
      "完成海外租房、选课注册与行前打包清单",
    ],
  },
];

export const ABROAD_UNIVERSITIES: AbroadUniversityItem[] = [
  // 美国
  { id: "us-mit", regionId: "usa", name: "麻省理工学院", englishName: "MIT", qsRank: 1, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 120, costSourceType: "rule_estimate", minGpaPct: 92, ieltsReq: 7.5, strengths: ["计算机/AI 方向", "工程与商科"], difficulty: "顶尖冲刺" },
  { id: "us-stanford", regionId: "usa", name: "斯坦福大学", englishName: "Stanford University", qsRank: 6, qsEdition: "QS 2025", qsSourceType: "official", qsSourceUrl: "https://www.topuniversities.com/universities/stanford-university", duration: "2 年", durationYears: 2, totalCostWan: 125, costSourceType: "rule_estimate", minGpaPct: 91, ieltsReq: 7.5, strengths: ["硅谷创新与 AI", "CS/EE 核心项目"], difficulty: "顶尖冲刺" },
  { id: "us-cmu", regionId: "usa", name: "卡内基梅隆大学", englishName: "Carnegie Mellon University", qsRank: 58, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1.5 年", durationYears: 1.5, totalCostWan: 110, costSourceType: "rule_estimate", minGpaPct: 88, ieltsReq: 7.5, strengths: ["CS/机器人/软件工程", "北美科技就业强"], difficulty: "顶尖冲刺" },
  { id: "us-ucb", regionId: "usa", name: "加州大学伯克利分校", englishName: "UC Berkeley", qsRank: 12, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1.5 年", durationYears: 1.5, totalCostWan: 95, costSourceType: "rule_estimate", minGpaPct: 89, ieltsReq: 7.0, strengths: ["公立研究型名校", "EECS/数据科学"], difficulty: "顶尖冲刺" },
  { id: "us-nyu", regionId: "usa", name: "纽约大学", englishName: "New York University", qsRank: 43, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 115, costSourceType: "rule_estimate", minGpaPct: 85, ieltsReq: 7.0, strengths: ["金融/数据科学/CS", "纽约区位优势"], difficulty: "高竞争力" },
  { id: "us-usc", regionId: "usa", name: "南加州大学", englishName: "USC", qsRank: 125, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 108, costSourceType: "rule_estimate", minGpaPct: 84, ieltsReq: 6.5, strengths: ["CS 规模较大", "加州校友网络"], difficulty: "性价比优选" },
  // 英国
  { id: "uk-ic", regionId: "uk", name: "帝国理工学院", englishName: "Imperial College London", qsRank: 2, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 55, costSourceType: "rule_estimate", minGpaPct: 88, ieltsReq: 7.0, strengths: ["G5 理工强校", "AI/金融工程"], difficulty: "顶尖冲刺" },
  { id: "uk-ucl", regionId: "uk", name: "伦敦大学学院", englishName: "UCL", qsRank: 9, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 52, costSourceType: "rule_estimate", minGpaPct: 85, ieltsReq: 7.0, strengths: ["G5 综合名校", "CS/教育/建筑"], difficulty: "高竞争力" },
  { id: "uk-ed", regionId: "uk", name: "爱丁堡大学", englishName: "University of Edinburgh", qsRank: 27, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 46, costSourceType: "rule_estimate", minGpaPct: 84, ieltsReq: 7.0, strengths: ["欧洲 AI 科研重镇", "信息学与计算机"], difficulty: "高竞争力" },
  { id: "uk-man", regionId: "uk", name: "曼彻斯特大学", englishName: "University of Manchester", qsRank: 34, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 42, costSourceType: "rule_estimate", minGpaPct: 83, ieltsReq: 6.5, strengths: ["CS/商科/材料", "授课型 1 年制"], difficulty: "性价比优选" },
  { id: "uk-kcl", regionId: "uk", name: "伦敦国王学院", englishName: "King's College London", qsRank: 40, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 48, costSourceType: "rule_estimate", minGpaPct: 83, ieltsReq: 6.5, strengths: ["伦敦市中心区位", "法学/传媒/计算机"], difficulty: "性价比优选" },
  { id: "uk-bris", regionId: "uk", name: "布里斯托大学", englishName: "University of Bristol", qsRank: 54, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 40, costSourceType: "rule_estimate", minGpaPct: 81, ieltsReq: 6.5, strengths: ["工科底蕴扎实", "计算机/航空工程"], difficulty: "友好稳妥" },
  // 欧洲大陆
  { id: "eu-eth", regionId: "europe", name: "苏黎世联邦理工学院", englishName: "ETH Zurich", qsRank: 7, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 42, costSourceType: "official", tuitionNote: "官网区分适用人群与学期：瑞士/常住居民基准学费 CHF 730/学期，自 2025 秋季起持外国入学资格的新生适用三倍学费 CHF 2,190/学期（不含苏黎世高额生活费）", tuitionSourceUrl: "https://ethz.ch/students/en/studies/financial/tuition-fees.html", minGpaPct: 90, ieltsReq: 7.0, strengths: ["欧陆顶尖理工", "按适用人群与学期收学费（详见官网）"], difficulty: "顶尖冲刺" },
  { id: "eu-tum", regionId: "europe", name: "慕尼黑工业大学", englishName: "TU Munich", qsRank: 28, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 26, costSourceType: "rule_estimate", minGpaPct: 84, ieltsReq: 6.5, strengths: ["德国理工名校", "AI/汽车/机械（非欧盟硕士已收学费，详见官网）"], difficulty: "高竞争力" },
  { id: "eu-tud", regionId: "europe", name: "代尔夫特理工大学", englishName: "TU Delft", qsRank: 49, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 42, costSourceType: "rule_estimate", minGpaPct: 83, ieltsReq: 6.5, strengths: ["荷兰理工名校", "全英授课、芯片与工程"], difficulty: "性价比优选" },
  { id: "eu-uva", regionId: "europe", name: "阿姆斯特丹大学", englishName: "University of Amsterdam", qsRank: 55, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1.5 年", durationYears: 1.5, totalCostWan: 34, costSourceType: "rule_estimate", minGpaPct: 82, ieltsReq: 6.5, strengths: ["传播学领先", "AI/数据科学英授项目"], difficulty: "性价比优选" },
  { id: "eu-rwth", regionId: "europe", name: "亚琛工业大学", englishName: "RWTH Aachen", qsRank: 99, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 20, costSourceType: "rule_estimate", minGpaPct: 80, ieltsReq: 6.5, strengths: ["德国公立理工", "机械/电气/计算机"], difficulty: "友好稳妥" },
  { id: "eu-psl", regionId: "europe", name: "巴黎文理研究大学", englishName: "PSL University", qsRank: 24, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 24, costSourceType: "rule_estimate", minGpaPct: 84, ieltsReq: 6.5, strengths: ["法国高师联盟", "数学/AI/金融"], difficulty: "高竞争力" },
  // 中国香港
  { id: "hk-hku", regionId: "hk", name: "香港大学", englishName: "HKU", qsRank: 17, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 40, costSourceType: "rule_estimate", minGpaPct: 86, ieltsReq: 6.5, strengths: ["计算机/金融/法学", "1 年授课型硕士"], difficulty: "顶尖冲刺" },
  { id: "hk-cuhk", regionId: "hk", name: "香港中文大学", englishName: "CUHK", qsRank: 36, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 38, costSourceType: "rule_estimate", minGpaPct: 85, ieltsReq: 6.5, strengths: ["AI/计算机/新闻/商科", "1 年授课型硕士"], difficulty: "高竞争力" },
  { id: "hk-hkust", regionId: "hk", name: "香港科技大学", englishName: "HKUST", qsRank: 47, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 38, costSourceType: "rule_estimate", minGpaPct: 85, ieltsReq: 6.5, strengths: ["理工与商科", "大数据与创业生态"], difficulty: "高竞争力" },
  { id: "hk-polyu", regionId: "hk", name: "香港理工大学", englishName: "PolyU", qsRank: 57, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 34, costSourceType: "rule_estimate", minGpaPct: 82, ieltsReq: 6.0, strengths: ["设计/工程/计算机", "实用导向"], difficulty: "性价比优选" },
  { id: "hk-cityu", regionId: "hk", name: "香港城市大学", englishName: "CityU HK", qsRank: 62, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1 年", durationYears: 1, totalCostWan: 33, costSourceType: "rule_estimate", minGpaPct: 81, ieltsReq: 6.5, strengths: ["CS/数据科学/法学", "1 年授课型硕士"], difficulty: "性价比优选" },
  // 中国澳门
  { id: "mo-um", regionId: "macau", name: "澳门大学", englishName: "University of Macau", qsRank: 245, qsEdition: "QS 2025", qsSourceType: "official", qsSourceUrl: "https://www.topuniversities.com/universities/university-macau", duration: "2 年", durationYears: 2, totalCostWan: 26, costSourceType: "rule_estimate", minGpaPct: 79, ieltsReq: 6.0, strengths: ["澳门公立高校", "微电子/AI/法学（部分项目接受六级）"], difficulty: "性价比优选" },
  { id: "mo-must", regionId: "macau", name: "澳门科技大学", englishName: "MUST", qsRank: 464, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 32, costSourceType: "rule_estimate", minGpaPct: 76, ieltsReq: 6.0, strengths: ["计算机/商科/酒管", "2 年制硕士"], difficulty: "友好稳妥" },
  { id: "mo-cityu", regionId: "macau", name: "澳门城市大学", englishName: "City University of Macau", qsRank: 800, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "2 年", durationYears: 2, totalCostWan: 28, costSourceType: "rule_estimate", minGpaPct: 74, ieltsReq: 5.5, strengths: ["2 年制硕士", "留服认证"], difficulty: "友好稳妥" },
  // 新西兰
  { id: "nz-auckland", regionId: "nz", name: "奥克兰大学", englishName: "University of Auckland", qsRank: 65, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1.5 年", durationYears: 1.5, totalCostWan: 42, costSourceType: "rule_estimate", minGpaPct: 80, ieltsReq: 6.5, strengths: ["新西兰研究型大学", "1.5 年制硕士"], difficulty: "性价比优选" },
  { id: "nz-otago", regionId: "nz", name: "奥塔哥大学", englishName: "University of Otago", qsRank: 214, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1.5 年", durationYears: 1.5, totalCostWan: 38, costSourceType: "rule_estimate", minGpaPct: 76, ieltsReq: 6.5, strengths: ["医学/数据科学/商科", "1.5 年制硕士"], difficulty: "友好稳妥" },
  { id: "nz-vuw", regionId: "nz", name: "惠灵顿维多利亚大学", englishName: "Victoria University of Wellington", qsRank: 244, qsEdition: "QS 2025", qsSourceType: "pending_verification", duration: "1.5 年", durationYears: 1.5, totalCostWan: 37, costSourceType: "rule_estimate", minGpaPct: 75, ieltsReq: 6.5, strengths: ["首都区位", "AI/软件工程/公共政策"], difficulty: "友好稳妥" },
];
