import {
  INITIAL_RESUME,
  SAMPLE_RESUME,
  type ResumeProfile,
} from "@/data/mocks/resume-mock";
import {
  PRESET_PPT_TEMPLATES,
  type PptDeckTemplate,
} from "@/data/mocks/ppt-mock";
import type { WorkflowTrack } from "@/lib/flowstage-store";

export const BAOYAN_SAMPLE_RESUME: ResumeProfile = {
  name: "林致远（示例）",
  targetRole: "计算机科学与技术 / 人工智能 · 学术型硕士推免",
  phone: "138-0000-2026",
  email: "zhiyuan.lin@example.edu.cn",
  github: "github.com/zhiyuan-research",
  city: "郑州 / 意向长三角·华中",
  age: "21岁",
  politicalStatus: "中共预备党员",
  showAvatar: true,
  education: {
    school: "示例 211 高校 · 人工智能学院",
    degree: "本科（推免候选人）",
    major: "人工智能",
    period: "2023.09 - 2027.06",
    gpa: "3.82 / 4.0（专业前 6%，示例）",
    honors: "国家励志奖学金、校级一等奖学金、校级三好学生标兵",
  },
  courses:
    "数据结构与算法(96)、机器学习(94)、深度学习与计算机视觉(95)、概率论与数理统计(93)、操作系统(91)、计算机网络(90)",
  projects: [
    {
      id: "by-proj-1",
      name: "轻量级多模态医学影像病灶分割与可解释性研究",
      role: "课题核心成员（本科生科研训练计划）",
      period: "2024.10 - 2026.03",
      techStack: ["PyTorch", "Vision Transformer", "Python", "OpenCV"],
      summary:
        "针对低对比度医学影像边缘模糊与显存受限问题，设计轻量级跨尺度注意力融合模块。",
      highlights: [
        "负责基线模型复现与消融实验设计，在公开基准数据集上对比 UNet++ 与 Swin-UNet 表现",
        "引入边界感知损失函数并完成模块剪枝，在保持分割精度的同时降低参数量与推理开销（具体数值请替换为本人实测结果）",
        "整理实验日志与论文初稿（请按实际投稿/在投/录用状态如实填写作者排序）",
      ],
    },
    {
      id: "by-proj-2",
      name: "「挑战杯」智能文档检索与学术问答辅助系统",
      role: "算法与系统架构负责人",
      period: "2025.01 - 2025.10",
      techStack: ["Python", "RAG", "BM25", "TypeScript"],
      summary: "面向高校师生论文精读场景，实现带页码溯源的混合检索与答辩辅助。",
      highlights: [
        "设计按页分块与 BM25+语义混合检索链路，严格标注原文出处页码以减少幻觉",
        "主导核心算法答辩与路演展示，获省级/国家级学科竞赛奖项（请替换为本人真实获奖证明）",
      ],
    },
  ],
  workExperiences: [
    {
      id: "by-work-1",
      company: "校内人工智能与视觉计算实验室",
      role: "本科生科研助理",
      period: "2024.09 - 至今",
      highlights: [
        "每周参与组会论文精读（CVPR / NeurIPS 方向），累计完成 20+ 篇前沿论文汇报笔记",
        "协助维护实验室 GPU 训练集群与公开数据集预处理脚本，具备独立复现顶会代码能力",
      ],
    },
  ],
  skills: [
    "Python / PyTorch",
    "C++ / 数据结构与算法",
    "计算机视觉与多模态学习",
    "LaTeX 学术排版",
    "CET-6（请填真实分数）",
    "Git / Linux 集群训练",
  ],
  campusExperiences: [
    "学院科创协会技术部负责人：组织 3 场机器学习入门工作坊与挑战杯赛前辅导",
    "本科生学业朋辈导师：协助大一新生辅导《高等数学》与《C++ 程序设计》",
  ],
  certificates: [
    "大学英语六级（CET-6）",
    "全国大学生「挑战杯」竞赛获奖证书（示例，请替换为本人奖项）",
    "全国大学生数学建模竞赛省级奖项（示例）",
  ],
  selfEvaluation:
    "数理与编程基础扎实，具备两年连续科研训练经历与良好英文文献阅读能力；期待在硕士阶段深耕人工智能/计算机视觉方向，踏实完成高质量学术研究。",
};

export const KAOYAN_SAMPLE_RESUME: ResumeProfile = {
  ...BAOYAN_SAMPLE_RESUME,
  name: "周明轩（示例）",
  targetRole: "085400 电子信息（计算机技术）· 考研复试",
  education: {
    ...BAOYAN_SAMPLE_RESUME.education,
    degree: "本科（考研复试候选人）",
    gpa: "GPA 3.55 / 4.0（请填写初试总分与各科成绩）",
    honors: "校级二等奖学金、蓝桥杯省级奖项（示例）",
  },
  selfEvaluation:
    "初试专业课基础扎实，具备完整课程设计与毕业设计工程落地经验；抗压能力强、执行踏实，已提前系统复习复试机试与专业英语。",
};

export const ABROAD_SAMPLE_RESUME: ResumeProfile = {
  name: "Siyuan Chen (Sample)",
  targetRole: "M.Sc. in Computer Science / Artificial Intelligence",
  phone: "+86 138-0000-2026",
  email: "siyuan.chen@example.edu",
  github: "github.com/siyuan-cv",
  city: "Shanghai / Beijing, China",
  showAvatar: false,
  education: {
    school: "Sample 211 University",
    degree: "B.Eng. in Artificial Intelligence",
    major: "Artificial Intelligence",
    period: "Sep 2023 – Jun 2027",
    gpa: "3.82 / 4.00 (Top 6%, Weighted Avg: 89.4/100)",
    honors: "National Inspirational Scholarship; First-Class Academic Merit Scholarship",
  },
  courses:
    "Data Structures & Algorithms (96), Machine Learning (94), Computer Vision (95), Probability & Statistics (93), Operating Systems (91), Linear Algebra (95)",
  projects: [
    {
      id: "ab-proj-1",
      name: "Lightweight Cross-Scale Attention for Medical Image Segmentation",
      role: "Undergraduate Research Assistant",
      period: "Oct 2024 – Mar 2026",
      techStack: ["PyTorch", "Python", "Vision Transformer", "CUDA"],
      summary:
        "Investigated boundary-aware segmentation under constrained GPU memory budgets.",
      highlights: [
        "Reproduced UNet++ and Swin-UNet baselines and designed controlled ablation studies across public medical benchmarks",
        "Proposed a lightweight cross-scale fusion module with boundary-aware loss, reducing parameter count while preserving Dice accuracy (replace with your verified metrics)",
        "Co-authored technical manuscript and maintained reproducible training scripts on Linux GPU clusters",
      ],
    },
    {
      id: "ab-proj-2",
      name: "Page-Grounded Academic RAG & Defense Assistant",
      role: "Lead Algorithm & Systems Developer",
      period: "Jan 2025 – Oct 2025",
      techStack: ["Python", "TypeScript", "BM25", "Next.js"],
      summary:
        "Built a document-grounded retrieval pipeline with page-level citation auditing.",
      highlights: [
        "Engineered hybrid BM25 + semantic retrieval with page-level provenance to mitigate hallucinated claims",
        "Delivered full-stack prototype and technical presentation for national collegiate innovation competition",
      ],
    },
  ],
  workExperiences: [
    {
      id: "ab-work-1",
      company: "Visual Computing & AI Lab, Sample University",
      role: "Undergraduate Research Intern",
      period: "Sep 2024 – Present",
      highlights: [
        "Presented 20+ CVPR/NeurIPS papers in weekly lab seminars and collaborated with PhD mentors on experimental evaluation",
        "Automated dataset preprocessing and multi-seed benchmark evaluation pipelines in Python",
      ],
    },
  ],
  skills: [
    "Python, C++, TypeScript, SQL",
    "PyTorch, Scikit-learn, OpenCV, HuggingFace",
    "LaTeX, Git, Linux, Docker",
    "English: IELTS 7.0 / TOEFL 102 (replace with your real score)",
  ],
  campusExperiences: [
    "Technical Lead, AI Student Association — organized 3 hands-on PyTorch & paper-reading workshops",
    "Peer Academic Tutor — mentored 30+ freshmen in Calculus and C++ Programming",
  ],
  certificates: [
    "IELTS Academic (Sample — enter your official score)",
    "National Collegiate Innovation Competition Award (Sample)",
  ],
  selfEvaluation:
    "Focused on trustworthy machine learning and computer vision systems, seeking graduate training in rigorous research methodology and scalable AI engineering.",
};

export function isSkeletonResume(profile?: ResumeProfile | null): boolean {
  if (!profile) return true;
  const noProjects = !profile.projects || profile.projects.length === 0;
  const noWork = !profile.workExperiences || profile.workExperiences.length === 0;
  const isUnnamed =
    !profile.name?.trim() ||
    profile.name.trim() === "未命名候选人" ||
    profile.name.trim() === INITIAL_RESUME.name;
  return isUnnamed && noProjects && noWork;
}

export function getDefaultResumeForTrack(
  track: WorkflowTrack,
  _isDemo?: boolean
): ResumeProfile {
  void _isDemo;
  if (track === "baoyan") return BAOYAN_SAMPLE_RESUME;
  if (track === "kaoyan") return KAOYAN_SAMPLE_RESUME;
  if (track === "abroad") return ABROAD_SAMPLE_RESUME;
  return SAMPLE_RESUME;
}

export function getDefaultTemplateIdForTrack(track: WorkflowTrack): string {
  if (track === "baoyan" || track === "kaoyan") {
    return "academic-centered::academic-crimson";
  }
  if (track === "abroad") {
    return "abroad-lse::deep-navy";
  }
  return "classic-top::morandi-slate";
}

// === TRACK-SPECIFIC PRESET PPT DECKS (Zero cross-track reuse!) ===

export const BAOYAN_NAVY_PPT: PptDeckTemplate = {
  id: "ppt-baoyan-navy",
  category: "保研夏令营",
  name: "保研夏令营 / 预推免自我介绍 · 名校深蓝学术风",
  description: "参考清北/北航/上交/浙大保研汇报规范，8页覆盖成绩排名、科研方法、竞赛荣誉与读研规划",
  visualStyle: "academic-twocol",
  theme: "tsinghua-indigo",
  slides: [
    {
      id: "by-s1",
      layout: "cover",
      eyebrow: "POSTGRADUATE RECOMMENDATION · 推免个人展示",
      title: "个人学术背景与科研汇报",
      subtitle: "申请方向：人工智能 / 计算机科学与技术 · 本科院校与姓名（请替换为本人信息）",
      bullets: [
        "本科专业与学业排名概览（请填写真实排名与 GPA）",
        "核心科研课题与代表性成果亮点",
        "学科竞赛荣誉与研究生阶段学术规划",
      ],
      metrics: [
        { value: "Top X%", label: "专业综合排名" },
        { value: "2 年", label: "连续科研训练" },
        { value: "国奖/竞赛", label: "核心奖项背书" },
      ],
      budgetSeconds: 30,
    },
    {
      id: "by-s2",
      layout: "toc-roadmap",
      eyebrow: "01 · 汇报目录",
      title: "四段式学术汇报脉络",
      subtitle: "紧扣导师组最关注的「数理基础 → 科研潜力 → 工程/竞赛能力 → 读研规划」",
      bullets: [
        "01 教育背景：学业排名、核心专业课成绩与英语能力",
        "02 科研经历：研究问题、核心方法、消融实验与个人贡献",
        "03 竞赛荣誉：国家级/省级学科竞赛与奖学金背书",
        "04 读研规划：意向课题方向与未来三年学术目标",
      ],
      metrics: [],
      budgetSeconds: 20,
    },
    {
      id: "by-s3",
      layout: "bento-grid",
      eyebrow: "02 · 教育背景与课程基础",
      title: "扎实的数理基础与专业核心课表现",
      subtitle: "突出与报考方向直接相关的数学、算法、人工智能核心课成绩与英语水平",
      bullets: [
        "本科院校与专业：请填写本人学校、学院、GPA 及官方排名口径（如 12/200）",
        "核心专业课：数据结构与算法、机器学习、概率论与数理统计、操作系统均保持高分",
        "英语水平：填写 CET-6 / 雅思 / 托福真实成绩，以及英文顶会论文精读与汇报经历",
        "荣誉称号：国家励志奖学金 / 校级奖学金 / 三好学生（按含金量降序精简列举）",
      ],
      metrics: [
        { value: "GPA 3.8+", label: "学业绩点（示例）" },
        { value: "CET-6", label: "英语能力证明" },
      ],
      budgetSeconds: 45,
    },
    {
      id: "by-s4",
      layout: "split-arch",
      eyebrow: "03 · 核心科研经历（一）",
      title: "研究问题、技术路线与个人独立贡献",
      subtitle: "切忌只写「参与科研」，务必讲清「问题定义 → 基线缺陷 → 你的改进 → 个人承担模块」",
      bullets: [
        "研究痛点：清晰定义当前主流方法在目标场景下的瓶颈（如精度、泛化性或算力开销）",
        "核心方法：展示你提出的网络模块/算法改进思路，并说明为何优于备选基线",
        "个人贡献：明确标出自己独立负责的代码实现、数据清洗、实验设计与论文撰写部分",
      ],
      archNodes: ["问题定义", "基线复现", "核心改进模块", "对照与消融实验", "论文/代码产出"],
      metrics: [],
      budgetSeconds: 65,
    },
    {
      id: "by-s5",
      layout: "comparison",
      eyebrow: "04 · 实验验证与成果总结",
      title: "对照实验设计、关键发现与局限反思",
      subtitle: "导师组极看重实验严谨性：如实交代数据集、评估指标与当前方法的边界条件",
      bullets: [
        "在相同硬件与超参条件下完成基线对比与消融实验，验证各改进模块的真实收益",
        "主动说明实验中的失败案例或局限性，体现严谨的科研思维而非盲目夸大",
      ],
      tableRows: [
        { dimension: "基线模型 (Baseline)", before: "标准开源实现", after: "作为统一对照基准" },
        { dimension: "改进方法 (Ours)", before: "引入针对性模块", after: "请填写真实实验指标对比" },
        { dimension: "论文/成果状态", before: "在研/在投/录用", after: "如实标注作者排序与会议期刊" },
      ],
      metrics: [],
      budgetSeconds: 50,
    },
    {
      id: "by-s6",
      layout: "three-cards",
      eyebrow: "05 · 学科竞赛与综合素质",
      title: "以赛促研：工程落地与团队协作能力",
      subtitle: "精选 2~3 项与申请专业最相关的高含金量竞赛，突出个人技术角色",
      bullets: [
        "国家级代表竞赛：如挑战杯 / 互联网+ / 数学建模 / ACM（注明届次、等级与本人职责）",
        "开源与工程能力：熟练使用 PyTorch / C++ / Linux GPU 集群与 Git 协作规范",
        "学术社区与实践：组会论文汇报、科创协会技术分享与朋辈学业辅导经历",
      ],
      metrics: [],
      budgetSeconds: 40,
    },
    {
      id: "by-s7",
      layout: "timeline",
      eyebrow: "06 · 读研规划与目标契合",
      title: "硕士阶段三年学术与科研成长路线",
      subtitle: "展现对目标学院研究方向的提前调研，以及清晰务实的科研节奏规划",
      bullets: [
        "已精读意向课题组近 2 年代表论文，明确希望切入的细分研究问题",
      ],
      timelineSteps: [
        { phase: "研一 · 夯实与切入", title: "课程与文献复现", detail: "完成核心研课、精读顶会文献并快速融入课题组实验管线" },
        { phase: "研二 · 攻坚与产出", title: "独立课题与投稿", detail: "围绕核心痛点完成方法创新与消融验证，冲击高水平会议/期刊" },
        { phase: "研三 · 沉淀与升华", title: "学位论文与深造/转化", detail: "高质量完成硕士学位论文，沉淀开源代码与可复用技术成果" },
      ],
      metrics: [],
      budgetSeconds: 35,
    },
    {
      id: "by-s8",
      layout: "quote-closing",
      eyebrow: "THANK YOU · Q&A",
      title: "感谢各位评委老师聆听，敬请批评指正！",
      subtitle: "联系方式与个人学术主页（GitHub / Google Scholar / 邮箱）",
      bullets: [
        "欢迎老师就我的科研方法、实验细节及专业课程基础进行提问",
      ],
      quoteAuthor: "脚踏实地 · 保持好奇 · 期待加入贵院深造",
      metrics: [],
      budgetSeconds: 15,
    },
  ],
};

export const BAOYAN_CRIMSON_PPT: PptDeckTemplate = {
  ...BAOYAN_NAVY_PPT,
  id: "ppt-baoyan-crimson",
  category: "保研夏令营",
  name: "名校大气红 · 保研推免个人陈述",
  description: "参考北大/复旦/人大/武大经典大气红学术模板，庄重沉稳、重点突出",
  theme: "swiss-crimson",
  visualStyle: "editorial-magazine",
};

export const BAOYAN_EN_PPT: PptDeckTemplate = {
  id: "ppt-baoyan-en",
  category: "保研夏令营",
  name: "English Baoyan Interview Pitch · 全英文保研自我介绍",
  description: "参考东南大学及多校全英文保研模板，6页清晰覆盖 Academic Profile / Research / Study Plan",
  visualStyle: "apple-keynote",
  theme: "nordic-slate",
  slides: [
    {
      id: "by-en-1",
      layout: "cover",
      eyebrow: "GRADUATE ADMISSION INTERVIEW · SELF-INTRODUCTION",
      title: "Academic Profile & Research Highlights",
      subtitle: "Applicant Name · B.Eng. in AI / Computer Science · Target Department",
      bullets: [
        "Solid mathematical & algorithmic foundation",
        "Two-year undergraduate research & competition track record",
        "Clear motivation and graduate study plan",
      ],
      metrics: [
        { value: "Top X%", label: "Class Ranking" },
        { value: "IELTS / CET-6", label: "English Proficiency" },
      ],
      budgetSeconds: 25,
    },
    {
      id: "by-en-2",
      layout: "bento-grid",
      eyebrow: "01 · EDUCATION & HONORS",
      title: "Academic Foundation & Core Coursework",
      subtitle: "Highlight GPA, ranking percentile, and core major courses relevant to the target lab",
      bullets: [
        "University & Major: B.Eng. in Artificial Intelligence (GPA & Ranking)",
        "Core Coursework: Data Structures, Machine Learning, Probability, Operating Systems",
        "Honors & Scholarships: National / University Academic Merit Scholarships",
      ],
      metrics: [],
      budgetSeconds: 40,
    },
    {
      id: "by-en-3",
      layout: "split-arch",
      eyebrow: "02 · RESEARCH EXPERIENCE",
      title: "Problem Formulation, Methodology & Contribution",
      subtitle: "Walk the faculty committee through what you personally designed and evaluated",
      bullets: [
        "Motivation: Clearly state the gap in existing baselines",
        "Approach: Outline your model architecture or algorithmic improvement",
        "Personal Role: Distinguish your individual coding, experiments, and writing",
      ],
      archNodes: ["Problem", "Baseline", "Proposed Method", "Ablation Study"],
      metrics: [],
      budgetSeconds: 60,
    },
    {
      id: "by-en-4",
      layout: "three-cards",
      eyebrow: "03 · COMPETITIONS & TECHNICAL SKILLS",
      title: "Engineering Practice & Interdisciplinary Awards",
      subtitle: "Concise evidence of execution speed, coding fluency, and teamwork",
      bullets: [
        "National Competitions: Challenge Cup / Mathematical Modeling (state role & outcome)",
        "Technical Stack: Python, PyTorch, C++, Linux, LaTeX",
        "Academic Communication: Weekly paper reading & technical presentations",
      ],
      metrics: [],
      budgetSeconds: 35,
    },
    {
      id: "by-en-5",
      layout: "timeline",
      eyebrow: "04 · GRADUATE STUDY PLAN",
      title: "Research Motivation & Three-Year Roadmap",
      subtitle: "Show why this department's research agenda aligns with your long-term goals",
      bullets: ["Prepared to contribute from day one with reproducible engineering discipline"],
      timelineSteps: [
        { phase: "Year 1", title: "Coursework & Replication", detail: "Master advanced foundations and reproduce lab baselines" },
        { phase: "Year 2", title: "Core Research & Publication", detail: "Execute novel experiments and submit to peer-reviewed venues" },
        { phase: "Year 3", title: "Thesis & Impact", detail: "Complete master's thesis and open-source research artifacts" },
      ],
      metrics: [],
      budgetSeconds: 35,
    },
    {
      id: "by-en-6",
      layout: "quote-closing",
      eyebrow: "THANK YOU · Q&A",
      title: "Thank You for Your Time & Consideration",
      subtitle: "I would be glad to answer any questions regarding my research and coursework.",
      bullets: ["Email & GitHub contact information"],
      quoteAuthor: "Ready for Faculty Q&A",
      metrics: [],
      budgetSeconds: 15,
    },
  ],
};

export const KAOYAN_RETEST_PPT: PptDeckTemplate = {
  id: "ppt-kaoyan-retest",
  category: "考研复试",
  name: "考研复试 5 分钟个人展示 · 简约学术风",
  description: "专为硕士统考复试面试设计，7页聚焦本科基础、毕业设计、实践经历与复试读研规划",
  visualStyle: "academic-twocol",
  theme: "ceramic-minimal",
  slides: [
    {
      id: "ky-s1",
      layout: "cover",
      eyebrow: "GRADUATE RETEST PRESENTATION · 考研复试个人陈述",
      title: "个人学业背景与复试汇报",
      subtitle: "报考专业与方向 · 姓名 · 本科毕业院校（请替换为本人信息）",
      bullets: [
        "本科专业基础与初试备考沉淀",
        "毕业设计 / 代表性课程项目展示",
        "研究生阶段学习与实践规划",
      ],
      metrics: [
        { value: "初试总分", label: "专业课基础扎实" },
        { value: "5 分钟", label: "精准控时汇报" },
      ],
      budgetSeconds: 25,
    },
    {
      id: "ky-s2",
      layout: "bento-grid",
      eyebrow: "01 · 教育背景与专业基础",
      title: "本科培养体系与核心课程掌握情况",
      subtitle: "简明交代本科成绩、英语水平与考研核心科目复习收获",
      bullets: [
        "本科院校与专业：说明主修方向、GPA 及与报考专业的衔接基础",
        "核心专业课：数据结构、计算机组成、操作系统、网络或对应学科核心课成绩",
        "英语与文献能力：四六级成绩及专业英文文献阅读准备情况",
      ],
      metrics: [],
      budgetSeconds: 45,
    },
    {
      id: "ky-s3",
      layout: "split-arch",
      eyebrow: "02 · 毕业设计 / 代表性项目",
      title: "系统架构设计、关键实现与测试验证",
      subtitle: "复试老师最常深挖本科毕设，提前把架构图、核心难点与个人代码量讲透",
      bullets: [
        "选题背景与需求边界：清楚说明要解决的实际问题",
        "核心技术实现：展示模块划分、关键算法/数据库设计及遇到的 Bug 排查过程",
        "验证结果与改进空间：客观说明当前测试表现与后续优化思路",
      ],
      archNodes: ["需求定义", "架构与核心模块", "难点排查", "实测验证"],
      metrics: [],
      budgetSeconds: 70,
    },
    {
      id: "ky-s4",
      layout: "three-cards",
      eyebrow: "03 · 竞赛、实践与工程素养",
      title: "课外实践经历与问题解决能力",
      subtitle: "突出动手能力、代码/实验规范与团队协作精神",
      bullets: [
        "学科竞赛/课程设计获奖经历（注明本人负责模块）",
        "实习或实验室参与经历（简述真实任务与收获）",
        "常用工具与开发/实验环境熟练度",
      ],
      metrics: [],
      budgetSeconds: 45,
    },
    {
      id: "ky-s5",
      layout: "timeline",
      eyebrow: "04 · 读研规划",
      title: "入学后的学习节奏与实践计划",
      subtitle: "体现对目标学院培养方案的了解与踏实稳健的读研态度",
      bullets: ["结合专硕/学硕培养特点，制定清晰可落地的阶段目标"],
      timelineSteps: [
        { phase: "入学前", title: "补齐工具与文献", detail: "提前联系导师方向，补齐前置编程/实验工具链" },
        { phase: "研一", title: "修满学分与进组", detail: "扎实完成专业课程，尽早参与实验室或企业实践课题" },
        { phase: "研二-研三", title: "成果产出与毕业论文", detail: "围绕核心课题完成高质量论文或工程项目交付" },
      ],
      metrics: [],
      budgetSeconds: 40,
    },
    {
      id: "ky-s6",
      layout: "quote-closing",
      eyebrow: "THANK YOU · Q&A",
      title: "感谢各位复试老师！恳请老师提问指正",
      subtitle: "已做好专业课追问、项目细节与英文问答准备",
      bullets: ["保持沉稳、实事求是，不会的问题坦诚说明思考思路"],
      quoteAuthor: "脚踏实地 · 潜心向学",
      metrics: [],
      budgetSeconds: 15,
    },
  ],
};

export const ABROAD_PITCH_PPT: PptDeckTemplate = {
  ...BAOYAN_EN_PPT,
  id: "ppt-abroad-en",
  category: "出国留学",
  name: "Overseas MSc/PhD Academic Profile & Research Pitch (EN)",
  description: "专为海外高校套磁面试与学术汇报打造，6页全英文国际极简风",
  theme: "aurora-obsidian",
};

export const CAREER_PORTFOLIO_PPT: PptDeckTemplate = {
  id: "ppt-career-portfolio",
  category: "求职作品集",
  name: "求职核心项目作品集与技术答辩（7 页）",
  description: "专为大厂二面/终面作品集汇报设计，聚焦业务痛点、架构权衡、压测证据与工程规范",
  visualStyle: "bento-tech",
  theme: "aurora-obsidian",
  slides: [
    {
      id: "cr-s1",
      layout: "cover",
      eyebrow: "CAREER PORTFOLIO & TECHNICAL DEEP-DIVE",
      title: "核心项目作品集与架构复盘",
      subtitle: "候选人姓名 · 意向岗位（前端 / 后端 / AI / 产品 / 设计）",
      bullets: [
        "1 个最具代表性的核心业务/工程项目深度拆解",
        "真实性能/体验瓶颈定位与方案 A/B 权衡",
        "可复核的上线收益与工程复盘沉淀",
      ],
      metrics: [
        { value: "核心项目", label: "端到端主导落地" },
        { value: "量化验证", label: "基线前后对比" },
      ],
      budgetSeconds: 30,
    },
    {
      id: "cr-s2",
      layout: "bento-grid",
      eyebrow: "01 · 业务背景与痛点定位",
      title: "真实场景约束与核心问题拆解",
      subtitle: "用 30 秒交代清楚用户痛点、技术/排期约束以及你的职责边界",
      bullets: [
        "业务场景与规模：明确服务对象、核心链路与上线前的真实卡点",
        "量化基线：展示优化前的真实测量工具、测试环境与基线指标",
        "个人职责边界：清晰区分团队协作部分与本人独立攻坚模块",
      ],
      metrics: [],
      budgetSeconds: 45,
    },
    {
      id: "cr-s3",
      layout: "split-arch",
      eyebrow: "02 · 方案选型与架构设计",
      title: "系统架构全景与关键模块演进",
      subtitle: "面试官最看重「为什么选方案 B 而不是方案 A」的权衡逻辑",
      bullets: [
        "核心数据流与分层设计：清晰呈现前后端/算法/缓存边界",
        "方案 A/B 权衡：对比开发成本、可维护性与极限性能表现",
        "高可用与异常兜底：说明弱网、超时、降级与回滚预案",
      ],
      archNodes: ["客户端/交互层", "服务编排层", "缓存/检索加速", "监控与降级兜底"],
      metrics: [],
      budgetSeconds: 65,
    },
    {
      id: "cr-s4",
      layout: "comparison",
      eyebrow: "03 · 优化前后可复核对比",
      title: "同等测试口径下的真实工程收益",
      subtitle: "给出可追溯的工具口径（Lighthouse / 压测脚本 / 埋点），杜绝拍脑袋数字",
      bullets: [
        "明确测试环境、样本量与统计口径（均值 vs P95）",
      ],
      tableRows: [
        { dimension: "核心耗时 / 性能", before: "改造前实测基线", after: "改造后实测结果（请填真实值）" },
        { dimension: "稳定性 / 错误率", before: "边界异常未兜底", after: "补齐降级与监控告警" },
        { dimension: "研发/交付效率", before: "手工重复排查", after: "沉淀自动化脚本与规范" },
      ],
      metrics: [],
      budgetSeconds: 50,
    },
    {
      id: "cr-s5",
      layout: "three-cards",
      eyebrow: "04 · 踩坑复盘与岗位契合",
      title: "真实踩坑教训与入职前 90 天展望",
      subtitle: "坦诚复盘曾走过的弯路，展现资深感与快速融入团队的自驱力",
      bullets: [
        "最深刻的一次线上/联调踩坑：根因定位与长效防呆机制",
        "如果重做一次会如何改进：体现架构演进视角",
        "与目标岗位 JD 的核心匹配点及入职快速交付切入点",
      ],
      metrics: [],
      budgetSeconds: 45,
    },
    {
      id: "cr-s6",
      layout: "quote-closing",
      eyebrow: "Q&A · THANK YOU",
      title: "感谢面试官的时间，欢迎就项目细节深挖提问",
      subtitle: "可现场演示在线 Demo / 架构图 / 核心代码片段",
      bullets: ["期待加入团队共同解决更有挑战的工程问题"],
      quoteAuthor: "务实落地 · 持续复盘",
      metrics: [],
      budgetSeconds: 15,
    },
  ],
};

export const TRACK_PRESET_PPT_DECKS: Record<WorkflowTrack, PptDeckTemplate[]> = {
  baoyan: [BAOYAN_NAVY_PPT, BAOYAN_CRIMSON_PPT, BAOYAN_EN_PPT],
  kaoyan: [KAOYAN_RETEST_PPT, BAOYAN_NAVY_PPT],
  abroad: [ABROAD_PITCH_PPT, BAOYAN_EN_PPT],
  career: [CAREER_PORTFOLIO_PPT, PRESET_PPT_TEMPLATES[0]],
  defense: PRESET_PPT_TEMPLATES,
  kaogong: [CAREER_PORTFOLIO_PPT, PRESET_PPT_TEMPLATES[0]],
};

export const ALL_EXTRA_TRACK_PPT_TEMPLATES: PptDeckTemplate[] = [
  BAOYAN_NAVY_PPT,
  BAOYAN_CRIMSON_PPT,
  BAOYAN_EN_PPT,
  KAOYAN_RETEST_PPT,
  ABROAD_PITCH_PPT,
  CAREER_PORTFOLIO_PPT,
];

export function getDefaultPptDeckForTrack(track: WorkflowTrack): PptDeckTemplate {
  const list = TRACK_PRESET_PPT_DECKS[track];
  return list && list.length > 0 ? list[0] : PRESET_PPT_TEMPLATES[0];
}
