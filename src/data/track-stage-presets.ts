import type { WorkflowTrack } from "@/lib/flowstage-store";
import type {
  InterviewerStyle,
  StagePreset,
} from "@/components/features/studio/pre-stage-cockpit";
import type { StudioQuestion } from "@/data/mocks/studio-mock";
import { KAOGONG_INTERVIEW_QUESTIONS } from "@/data/kaogong-data";

export type StageViewId = "dual" | "ppt" | "resume";

export interface TrackStageProfile {
  badge: string;
  headerSubtitle: string;
  examinerRoleTitle: string;
  deepPackButtonLabel: string;
  launchButtonLabel: string;
  showJdMetric: boolean;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  useQuestionBookPreview: boolean;
  defaultStyle: InterviewerStyle;
  presets: StagePreset[];
  viewTabs: { id: StageViewId; label: string }[];
  radarLabels: [string, string, string, string, string];
  sessionTitleSuffix: string;
  styleOptions: { id: InterviewerStyle; label: string; desc: string }[];
  customQuestions: ((resumeName: string, major: string) => StudioQuestion[]) | null;
}

export function getTrackStageProfile(track: WorkflowTrack): TrackStageProfile {
  switch (track) {
    case "baoyan":
      return {
        badge: "保研推免 · 高校教授复试组",
        headerSubtitle: "保研夏令营 / 预推免复试导播台 · 英文自介 + 科研方法论深挖",
        examinerRoleTitle: "高校复试教授",
        deepPackButtonLabel: "AI 生成保研复试押题",
        launchButtonLabel: "登台开始保研复试模拟",
        showJdMetric: false,
        secondaryMetricLabel: "考查重心",
        secondaryMetricValue: "科研 + 英文",
        useQuestionBookPreview: false,
        defaultStyle: "strict",
        presets: [
          {
            id: "baoyan-en-3m",
            label: "3 分钟英文自介",
            sub: "英文开场 + 1 轮导师快问",
            durationSec: 180,
            recommendedStyle: "gentle",
          },
          {
            id: "baoyan-research-10m",
            label: "10 分钟科研深挖",
            sub: "论文/项目创新与消融验证",
            durationSec: 600,
            recommendedStyle: "strict",
          },
          {
            id: "baoyan-full-15m",
            label: "15 分钟夏令营全真",
            sub: "英文 + 专业课 + 读研规划",
            durationSec: 900,
            recommendedStyle: "judge",
          },
          {
            id: "baoyan-pressure-8m",
            label: "8 分钟专业课抽问",
            sub: "核心原理与边界极限追问",
            durationSec: 480,
            recommendedStyle: "strict",
          },
        ],
        viewTabs: [
          { id: "dual", label: "双人视频连线" },
          { id: "resume", label: "学术简历对照" },
          { id: "ppt", label: "自述 PPT 大屏" },
        ],
        radarLabels: ["科研深度", "眼神稳定", "学术表达", "专业功底", "抗压应变"],
        sessionTitleSuffix: "保研复试模拟",
        styleOptions: [
          { id: "gentle", label: "温和意向导师", desc: "围绕科研兴趣、本科背景与读研规划交流" },
          { id: "strict", label: "严谨学术教授", desc: "深挖论文/项目方法论、消融实验与数学原理" },
          { id: "judge", label: "夏令营专家组", desc: "2 分钟英文自介 + 专业核心课快问 + 综合压测" },
        ],
        customQuestions: (name, major) => [
          {
            id: "by-q1",
            sourceRef: "保研夏令营 · 英语口语面",
            tag: "英文自我介绍",
            title: "2-Minute English Self-Introduction",
            question:
              "Please give a 2-minute self-introduction in English, focusing on your academic background, research interests, and why you want to pursue a graduate degree here.",
            coachKeywords: [
              { keyword: "GPA & Ranking", detail: "开门见山报出专业排名与硬核背景" },
              { keyword: "Research Highlight", detail: "用英文精准概括 1 段代表作" },
              { keyword: "Study Plan", detail: "衔接目标导师研究方向" },
            ],
            targetDurationSec: 120,
          },
          {
            id: "by-q2",
            sourceRef: "保研复试 · 科研方法论深挖",
            tag: "科研项目深挖",
            title: "核心科研/项目创新点与消融验证",
            question: `${name || "同学"}，在你简历中最核心的项目或科研经历里，你提出的方法相比已有基线究竟解决了什么本质问题？有没有做过消融实验验证？`,
            coachKeywords: [
              { keyword: "痛点与基线", detail: "清晰交代已有方法的局限性" },
              { keyword: "方法创新", detail: "说明你的核心改进机制" },
              { keyword: "消融数据", detail: "报出可验证的量化对比指标" },
            ],
            targetDurationSec: 120,
          },
          {
            id: "by-q3",
            sourceRef: `专业核心课 · ${major || "学科基础"}`,
            tag: "专业基础抽问",
            title: "专业底层原理与边界局限分析",
            question: `结合你的「${major || "专业核心课"}」背景，请阐述一个你最熟悉的核心算法或底层原理，并说明它在实际科研或工程中的边界局限。`,
            coachKeywords: [
              { keyword: "准确定义", detail: "清晰表述数学或系统机制" },
              { keyword: "假设边界", detail: "指出复杂度或失效前提" },
              { keyword: "权衡思维", detail: "结合真实场景谈取舍" },
            ],
            targetDurationSec: 90,
          },
          {
            id: "by-q4",
            sourceRef: "高校导师组 · 读研潜力评估",
            tag: "读研规划与抗压",
            title: "研一科研切入与实验瓶颈应对",
            question:
              "如果顺利进入课题组，你在研一上学期打算如何快速切入科研？如果遇到实验长期不出结果、导师催进度怎么调整？",
            coachKeywords: [
              { keyword: "文献复现", detail: "展示具体可落地的上手路径" },
              { keyword: "主动汇报", detail: "带分析与备选方案找导师沟通" },
              { keyword: "长期主义", detail: "展现科研定力与抗压心态" },
            ],
            targetDurationSec: 90,
          },
        ],
      };

    case "kaoyan":
      return {
        badge: "考研复试 · 院校复试专家组",
        headerSubtitle: "考研复试导播台 · 英语听说 + 本科毕设深挖 + 专业抽题",
        examinerRoleTitle: "考研复试考官",
        deepPackButtonLabel: "AI 生成考研复试押题",
        launchButtonLabel: "登台开始考研复试模拟",
        showJdMetric: false,
        secondaryMetricLabel: "考查重心",
        secondaryMetricValue: "英语 + 毕设",
        useQuestionBookPreview: false,
        defaultStyle: "strict",
        presets: [
          {
            id: "kaoyan-en-3m",
            label: "3 分钟英语听说",
            sub: "英文自我介绍 + 随机问答",
            durationSec: 180,
            recommendedStyle: "gentle",
          },
          {
            id: "kaoyan-thesis-10m",
            label: "10 分钟毕设深挖",
            sub: "本科毕设架构与难点拆解",
            durationSec: 600,
            recommendedStyle: "strict",
          },
          {
            id: "kaoyan-full-15m",
            label: "15 分钟复试全真",
            sub: "英语 + 专业抽题 + 综合面",
            durationSec: 900,
            recommendedStyle: "judge",
          },
          {
            id: "kaoyan-draw-8m",
            label: "8 分钟专业课抽题",
            sub: "陌生难题现场推导与应变",
            durationSec: 480,
            recommendedStyle: "strict",
          },
        ],
        viewTabs: [
          { id: "dual", label: "双人视频连线" },
          { id: "resume", label: "复试简历对照" },
          { id: "ppt", label: "复试自述 PPT" },
        ],
        radarLabels: ["专业功底", "眼神稳定", "表达流畅", "毕设深度", "临场应变"],
        sessionTitleSuffix: "考研复试模拟",
        styleOptions: [
          { id: "gentle", label: "温和复试导师", desc: "核验本科基础、毕设进展与读研意愿" },
          { id: "strict", label: "专业课严厉考官", desc: "聚焦专业核心课原理、代码/机试细节与毕设漏洞" },
          { id: "judge", label: "复试综合评审组", desc: "英文问答 + 专业抽题 + 综合抗压全流程模拟" },
        ],
        customQuestions: (name, major) => [
          {
            id: "ky-q1",
            sourceRef: "考研复试 · 英语听说测试",
            tag: "英语口语问答",
            title: "English Oral Q&A",
            question:
              "Good afternoon. Could you briefly introduce your undergraduate university, your major, and what inspired you to take the postgraduate entrance exam?",
            coachKeywords: [
              { keyword: "Natural Tone", detail: "自然流畅，避免机械背诵感" },
              { keyword: "Academic Passion", detail: "结合专业兴趣解释考研动机" },
            ],
            targetDurationSec: 90,
          },
          {
            id: "ky-q2",
            sourceRef: "考研复试 · 毕业设计深挖",
            tag: "毕设与工程实践",
            title: "本科毕业设计架构与难点拆解",
            question: `${name || "同学"}，请介绍一下你的本科毕业设计题目。你目前完成了哪几个核心模块？其中最难攻克的技术或理论瓶颈是什么？`,
            coachKeywords: [
              { keyword: "系统架构", detail: "交代毕设总体设计与个人分工" },
              { keyword: "难点攻克", detail: "说明排查与优化的具体过程" },
              { keyword: "量化结果", detail: "报出实测指标与后续完善方向" },
            ],
            targetDurationSec: 120,
          },
          {
            id: "ky-q3",
            sourceRef: `考研复试 · ${major || "专业核心抽题"}`,
            tag: "专业课现场抽题",
            title: "陌生难题的逻辑推导与应变",
            question: `针对「${major || "报考专业"}」初试与复试核心课程，如果抽到一个你没背过的偏难专业问题，你会如何结合已有知识体系进行有条理的推导回答？`,
            coachKeywords: [
              { keyword: "诚实不胡编", detail: "不懂不强装懂，先承认边界" },
              { keyword: "关联推导", detail: "从相近经典概念出发有条理分析" },
            ],
            targetDurationSec: 90,
          },
        ],
      };

    case "kaogong":
      return {
        badge: "考公考编 · 公务员结构化与无领导主考官",
        headerSubtitle: "公务员面试导播台 · 7 大题型 36 道精选真题控时口述",
        examinerRoleTitle: "结构化主考官",
        deepPackButtonLabel: "AI 定制结构化模拟套卷",
        launchButtonLabel: "登台开始结构化面试",
        showJdMetric: false,
        secondaryMetricLabel: "题本覆盖",
        secondaryMetricValue: "7 大题型 · 36 题",
        useQuestionBookPreview: true,
        defaultStyle: "strict",
        presets: [
          {
            id: "kg-single-3m",
            label: "单题演练（3 分钟）",
            sub: "仅加载 1 道题 · 审题 + 作答",
            durationSec: 180,
            recommendedStyle: "gentle",
            questionCount: 1,
          },
          {
            id: "kg-set-10m",
            label: "三题套卷（10 分钟）",
            sub: "加载 3 道不同题 · 逐题切换",
            durationSec: 600,
            recommendedStyle: "strict",
            questionCount: 3,
          },
          {
            id: "kg-full-15m",
            label: "五题全量（15 分钟）",
            sub: "覆盖全部 5 类结构化题型",
            durationSec: 900,
            recommendedStyle: "judge",
            questionCount: 5,
          },
          {
            id: "kg-deep-8m",
            label: "单题深度陈述（8 分钟）",
            sub: "单题多轮追问与观点展开",
            durationSec: 480,
            recommendedStyle: "strict",
            questionCount: 1,
          },
        ],
        viewTabs: [
          { id: "dual", label: "双人视频连线" },
          { id: "resume", label: "结构化审题板" },
        ],
        radarLabels: ["政治站位", "眼神仪态", "语速节奏", "破题逻辑", "实操落地"],
        sessionTitleSuffix: "公考结构化模拟",
        styleOptions: [
          { id: "gentle", label: "引导型考官", desc: "注重思路条理与语言沉稳，适合结构化入门" },
          { id: "strict", label: "结构化主考官", desc: "紧扣政治站位、务实对策与体制内角色意识" },
          { id: "judge", label: "高压控时考官组", desc: "严格把控单题 3 分钟答题节奏与破题完整度" },
        ],
        customQuestions: () =>
          KAOGONG_INTERVIEW_QUESTIONS.map((q) => ({
            id: q.id,
            track: "kaogong",
            sourceType: "original_mock" as const,
            audience: "国考 / 省考 / 选调生结构化备考",
            sourceRef: `公考结构化 · ${q.category}（原创模拟题）`,
            tag: q.category,
            title: `${q.category}模拟题`,
            question: q.question,
            assessmentFocus: q.intent,
            observableRubric: [
              "开头 20 秒内亮明立场或总括破题结论",
              "主体分条论述（至少 2-3 个清晰维度）并结合基层实务",
              "结尾给出可落地的长效机制或改进动作，避免空泛口号",
            ],
            followUpTriggers: [
              {
                pattern: "群众|舆情|投诉|冲突",
                probe: "如果现场情绪激动的群众依然拒绝沟通、并开始录像发到网上，你的第一步具体动作是什么？",
              },
            ],
            coachKeywords: q.framework.map((step, i) => ({
              keyword: `参考思路 0${i + 1}`,
              detail: step,
            })),
            targetDurationSec: 180,
          })),
      };

    case "abroad":
      return {
        badge: "出国留学 · Overseas Admission Panel (EN)",
        headerSubtitle: "Overseas Admission Mock Studio · English Motivation, CV & Research Fit",
        examinerRoleTitle: "Admissions Officer",
        deepPackButtonLabel: "AI 定制全英文面试题",
        launchButtonLabel: "Start English Mock Interview",
        showJdMetric: false,
        secondaryMetricLabel: "Interview Lang",
        secondaryMetricValue: "English (EN)",
        useQuestionBookPreview: false,
        defaultStyle: "judge",
        presets: [
          {
            id: "abroad-intro-5m",
            label: "5 min Motivation",
            sub: "Self-Intro + Why This Program",
            durationSec: 300,
            recommendedStyle: "gentle",
          },
          {
            id: "abroad-research-10m",
            label: "10 min Research Fit",
            sub: "CV Project & Critical Reflection",
            durationSec: 600,
            recommendedStyle: "strict",
          },
          {
            id: "abroad-full-15m",
            label: "15 min Full Mock",
            sub: "Committee Panel Q&A (EN)",
            durationSec: 900,
            recommendedStyle: "judge",
          },
          {
            id: "abroad-kira-3m",
            label: "3 min Kira Timed",
            sub: "Rapid Video Essay Practice",
            durationSec: 180,
            recommendedStyle: "strict",
          },
        ],
        viewTabs: [
          { id: "dual", label: "Video Interview" },
          { id: "resume", label: "English CV" },
        ],
        radarLabels: ["Academic Fit", "Eye Contact", "English Pace", "Critical Depth", "Composure"],
        sessionTitleSuffix: "Overseas Mock Interview",
        styleOptions: [
          { id: "gentle", label: "Admissions Officer", desc: "Warm conversation on motivation, background & program fit" },
          { id: "strict", label: "Research Professor", desc: "Deep technical dive into methodology, publications & research fit" },
          { id: "judge", label: "Committee Panel", desc: "Full 15-minute English graduate admission interview simulation" },
        ],
        customQuestions: (_name, major) => [
          {
            id: "ab-q1",
            sourceRef: "Overseas Admission · Opening (EN)",
            tag: "Self Intro (EN)",
            title: "Academic Background & Motivation",
            question:
              "Welcome! Thank you for joining us today. Could you walk us through your academic background and what makes you excited about applying to our Master's program?",
            coachKeywords: [
              { keyword: "Academic Story", detail: "Connect GPA, coursework & signature project" },
              { keyword: "Program Fit", detail: "Cite specific courses, labs or career alignment" },
            ],
            targetDurationSec: 120,
          },
          {
            id: "ab-q2",
            sourceRef: "Research & Project Probe (EN)",
            tag: "Technical Deep Dive",
            title: "Signature Project Contribution & Reflection",
            question: `Tell me about the most challenging ${major || "technical/research"} project on your CV. What was your exact contribution, and what would you improve if you had another 3 months?`,
            coachKeywords: [
              { keyword: "Ownership", detail: "Use 'I designed / engineered' rather than vague 'we'" },
              { keyword: "Critical Reflection", detail: "Overseas professors love honest limitation analysis" },
            ],
            targetDurationSec: 150,
          },
          {
            id: "ab-q3",
            sourceRef: "Career & Program Fit (EN)",
            tag: "Why Us & Goals",
            title: "Short-Term & Long-Term Career Vision",
            question:
              "What are your short-term and long-term career goals after graduation, and how will our curriculum help you bridge that gap?",
            coachKeywords: [
              { keyword: "Concrete Plan", detail: "Name target industry/role in 2 years & 5 years" },
              { keyword: "Curriculum Match", detail: "Tie your gap directly to the program's strengths" },
            ],
            targetDurationSec: 120,
          },
        ],
      };

    case "defense":
      return {
        badge: "竞赛 / 毕业答辩 · 专家评审团",
        headerSubtitle: "竞赛 / 学术答辩导播台 · 16:9 控时路演 + 评委现场追问",
        examinerRoleTitle: "答辩主委",
        deepPackButtonLabel: "AI 深度生成评委题库",
        launchButtonLabel: "登台开始控时答辩",
        showJdMetric: false,
        secondaryMetricLabel: "答辩模式",
        secondaryMetricValue: "控时路演",
        useQuestionBookPreview: false,
        defaultStyle: "judge",
        presets: [
          {
            id: "defense-5m",
            label: "5 分钟国赛路演",
            sub: "控时汇报 + 评委追问",
            durationSec: 300,
            recommendedStyle: "judge",
          },
          {
            id: "defense-8m",
            label: "8 分钟毕业答辩",
            sub: "完整陈述 + 深度质询",
            durationSec: 480,
            recommendedStyle: "strict",
          },
          {
            id: "defense-3m",
            label: "3 分钟电梯路演",
            sub: "直击痛点与创新壁垒",
            durationSec: 180,
            recommendedStyle: "judge",
          },
          {
            id: "defense-qa-6m",
            label: "6 分钟纯评委质询",
            sub: "高密压力追问专项演练",
            durationSec: 360,
            recommendedStyle: "strict",
          },
        ],
        viewTabs: [
          { id: "ppt", label: "PPT 演练大屏" },
          { id: "dual", label: "双人视频连线" },
        ],
        radarLabels: ["叙事逻辑", "眼神稳定", "控时节奏", "创新壁垒", "质询抗压"],
        sessionTitleSuffix: "PPT 控时答辩",
        styleOptions: [
          { id: "gentle", label: "温和指导教师", desc: "帮助理顺汇报节奏与核心逻辑" },
          { id: "strict", label: "技术深度评委", desc: "追问底层实现、对比实验与边界容错" },
          { id: "judge", label: "国赛主评委", desc: "聚焦创新壁垒、实用落地与商业社会价值" },
        ],
        customQuestions: null,
      };

    case "career":
    default:
      return {
        badge: "求职冲刺 · 企业面试官",
        headerSubtitle: "求职模拟面试导播台 · STAR 深度追问 + JD 岗位对齐",
        examinerRoleTitle: "AI 面试官",
        deepPackButtonLabel: "AI 结合岗位定制题库",
        launchButtonLabel: "登台开始模拟面试",
        showJdMetric: true,
        secondaryMetricLabel: "JD 岗位契合度",
        secondaryMetricValue: "",
        useQuestionBookPreview: false,
        defaultStyle: "strict",
        presets: [
          {
            id: "quick-3m",
            label: "3 分钟快答",
            sub: "自我介绍 + 2 轮快问",
            durationSec: 180,
            recommendedStyle: "gentle",
          },
          {
            id: "interview-15m",
            label: "15 分钟大厂一面",
            sub: "STAR 深挖 + 场景题",
            durationSec: 900,
            recommendedStyle: "strict",
          },
          {
            id: "pressure-8m",
            label: "8 分钟高压深挖",
            sub: "极限漏洞追问压测",
            durationSec: 480,
            recommendedStyle: "strict",
          },
          {
            id: "hr-10m",
            label: "10 分钟 HR 终面",
            sub: "职业规划 + 抗压与反问",
            durationSec: 600,
            recommendedStyle: "judge",
          },
        ],
        viewTabs: [
          { id: "dual", label: "双人视频连线" },
          { id: "resume", label: "简历同屏对照" },
          { id: "ppt", label: "PPT 作品大屏" },
        ],
        radarLabels: ["逻辑结构", "眼神稳定", "语速节奏", "岗位契合", "抗压表现"],
        sessionTitleSuffix: "简历模拟面试",
        styleOptions: [
          { id: "gentle", label: "温和学长引导", desc: "循循善诱，适合首轮破冰与梳理思路" },
          { id: "strict", label: "大厂技术压力官", desc: "紧抓工程细节、性能指标与边界容错" },
          { id: "judge", label: "HR / 综合终面官", desc: "考察成长潜力、抗压协作与岗位匹配度" },
        ],
        customQuestions: null,
      };
  }
}
