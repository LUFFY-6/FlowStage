/**
 * Overseas Application Document & Translation Toolkit
 * Synthesized from authentic international admission conventions (PS / SoP / RL / Proof Translations).
 */

export interface AbroadPsSection {
  step: string;
  title: string;
  wordRatio: string;
  goal: string;
  englishStarter: string;
  pitfall: string;
}

export const ABROAD_PS_FRAMEWORK: AbroadPsSection[] = [
  {
    step: "Part 1",
    title: "Academic Motivation & Hook（申请动机）",
    wordRatio: "15%（约 120 词）",
    goal: "用一个具体的科研/课程/行业问题切入，自然引出你想攻读该硕士/博士项目的核心动机。",
    englishStarter:
      "My interest in trustworthy machine learning crystallized while investigating why lightweight segmentation models failed on low-contrast clinical scans...",
    pitfall: "避免用「Since I was a child, I have loved computers」等泛泛套话开篇。",
  },
  {
    step: "Part 2",
    title: "Academic Foundation & Research Evidence（学术与科研证据）",
    wordRatio: "45%（约 350 词）",
    goal: "精选 1~2 段最硬核的科研或工程经历，按「研究问题 → 个人方法 → 实证结果 → 引发的深层思考」展开，不要把 CV 流水账再抄一遍。",
    englishStarter:
      "Working in the Visual Computing Lab, I independently implemented the ablation benchmark and identified a trade-off between inference latency and boundary recall...",
    pitfall: "切忌只列项目名称和工具栈，必须写清你的独立思考与遇到的真实瓶颈。",
  },
  {
    step: "Part 3",
    title: "Why This Program & Faculty Fit（院校与项目匹配）",
    wordRatio: "25%（约 200 词）",
    goal: "精准点出目标项目 2 门具体核心课程、1~2 位研究方向契合的教授或实验室，说明项目如何补齐你的知识版图。",
    englishStarter:
      "The M.Sc. curriculum at [University], particularly [Course Name] and Prof. [Name]'s work on [Topic], directly bridges my background in...",
    pitfall: "切忌只夸学校排名高、城市好，招生官一眼就能看出群发模板。",
  },
  {
    step: "Part 4",
    title: "Career / PhD Roadmap & Contribution（未来规划与收口）",
    wordRatio: "15%（约 120 词）",
    goal: "明确短期（毕业后 2-3 年岗位/读博）与长期目标，并说明你能为同届 Cohort 或实验室带来的独特视角。",
    englishStarter:
      "Upon graduation, I aim to pursue [Role / PhD track] focusing on [Domain], and I look forward to contributing my systems engineering background to your cohort.",
    pitfall: "避免目标过于宏大空洞（如「改变世界」），务必具体、可执行、前后逻辑闭环。",
  },
];

export interface AbroadRlTemplate {
  id: string;
  role: string;
  bestFor: string;
  structure: string[];
  sampleSnippet: string;
}

export const ABROAD_RL_TEMPLATES: AbroadRlTemplate[] = [
  {
    id: "rl-academic",
    role: "学术推荐信（专业课教授 / 科研导师）",
    bestFor: "英美港新欧绝大多数硕士与博士项目（通常至少需要 1~2 封学术推荐信）",
    structure: [
      "开头：说明推荐人职称、与申请人的认识时长、授课/指导关系及在同届学生中的相对排名（如 Top 5%）",
      "主体 1：通过 1 个具体课堂讨论、作业或实验案例，证明申请人的独立分析与数理建模能力",
      "主体 2：评价申请人的科研韧性、英文文献阅读与团队沟通表现",
      "结尾：明确给出强推荐等级（strongly recommend without reservation）并附官方机构邮箱与署名",
    ],
    sampleSnippet:
      "I am writing to enthusiastically recommend [Name] for admission to your graduate program. Having supervised [Name] in my Machine Learning course and research group over the past 18 months, I rank [him/her] within the top 5% of undergraduates I have taught...",
  },
  {
    id: "rl-industry",
    role: "实习 / 工作推荐信（直属主管 / Tech Lead）",
    bestFor: "授课型硕士（MSc/MEng/MBA/金融/商业分析）补充工程落地与职业成熟度",
    structure: [
      "开头：交代公司部门、主管职位、申请人实习起止时间及核心岗位职责",
      "主体 1：聚焦 1 个上线交付的项目案例，量化说明申请人解决的业务痛点与技术贡献",
      "主体 2：突出快速学习能力、跨团队协作与在高压截止期下的可靠性",
      "结尾：表达对其研究生阶段成功及未来职业潜力的充分信心",
    ],
    sampleSnippet:
      "As [Title] at [Company], I directly supervised [Name] during [his/her] internship. [Name] demonstrated rare ownership by diagnosing a critical latency bottleneck and delivering a production-ready fix ahead of schedule...",
  },
];

export interface AbroadTranslationItem {
  category: "学籍与证明" | "奖学金与荣誉" | "学科竞赛" | "成绩与排名";
  zh: string;
  en: string;
  note?: string;
}

export const ABROAD_TRANSLATION_GLOSSARY: AbroadTranslationItem[] = [
  { category: "学籍与证明", zh: "在读证明", en: "Certificate of Enrollment / Student Status Certificate", note: "需加盖学校教务处或学院公章（中英文对照）" },
  { category: "学籍与证明", zh: "官方中英文成绩单", en: "Official Academic Transcript (Chinese & English)", note: "需注明满分制（4.0/5.0/100）及修读学分" },
  { category: "学籍与证明", zh: "工学学士 / 理学学士 / 文学学士", en: "Bachelor of Engineering (B.Eng.) / B.Sc. / B.A." },
  { category: "学籍与证明", zh: "毕业证书 / 学位证书翻译件", en: "Certificate of Graduation / Bachelor's Degree Certificate" },
  { category: "奖学金与荣誉", zh: "国家奖学金", en: "National Scholarship (Ministry of Education, China)", note: "建议括号注明获奖比例（如 Top 0.2%）" },
  { category: "奖学金与荣誉", zh: "国家励志奖学金", en: "National Inspirational Scholarship" },
  { category: "奖学金与荣誉", zh: "校级一等学业奖学金", en: "First-Class Academic Merit Scholarship" },
  { category: "奖学金与荣誉", zh: "校级三好学生 / 优秀毕业生", en: "Merit Student / Outstanding Graduate" },
  { category: "学科竞赛", zh: "「挑战杯」全国大学生课外学术科技作品竞赛一等奖", en: "First Prize, 'Challenge Cup' National College Students' Academic Science & Technology Competition" },
  { category: "学科竞赛", zh: "全国大学生数学建模竞赛（国赛）一等奖", en: "National First Prize, Contemporary Undergraduate Mathematical Contest in Modeling (CUMCM)" },
  { category: "学科竞赛", zh: "美国大学生数学建模竞赛（美赛）M奖 / H奖", en: "Meritorious Winner / Honorable Mention, MCM/ICM" },
  { category: "学科竞赛", zh: "ACM-ICPC 国际大学生程序设计竞赛区域赛金/银/铜牌", en: "Gold / Silver / Bronze Medalist, ICPC Regional Contest" },
  { category: "成绩与排名", zh: "加权平均分 / 绩点", en: "Weighted Average Score: XX/100 | GPA: X.XX/4.00" },
  { category: "成绩与排名", zh: "专业排名前 5%（10/200）", en: "Ranking: Top 5% (10 / 200 in Major)" },
];
