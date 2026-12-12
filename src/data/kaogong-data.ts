import type { DataSourceType } from "@/lib/data-provenance";

export type KaogongExamType = "国考" | "省考" | "选调生" | "事业编";

export interface KaogongPosition {
  id: string;
  positionCode?: string; // 官方职位代码（如国考 12 位代码，导入官方职位表或官网拉取时自动提取）
  department?: string; // 用人司局 / 具体科室
  examType: KaogongExamType;
  org: string;
  title: string;
  region: string;
  majorReq: string;
  majorKeywords?: string[];
  acceptsAnyMajor?: boolean;
  degreeReq: "大专及以上" | "本科及以上" | "硕士及以上";
  partyRequired: boolean;
  freshGradOnly: boolean;
  workExpReq?: string; // 基层工作最低年限，如 "无限制" / "二年"
  headcount?: number; // 招考人数
  scoreScale: "200分制" | "100分制";
  entryMin: number;
  entryAvg: number;
  entryMax: number;
  scoreRangeNote?: string; // 真实公开区间说明（如 2025/2026 省级税务系统公开进面区间）
  compRatio: string;
  heatLevel: "极高" | "高" | "适中";
  highlights: string[];
  sourceType?: DataSourceType;
  sourceUrl?: string;
  sourceNote?: string;
  fetchedAt?: string;
}

export type KaogongEligibilityStatus = "eligible" | "ineligible" | "manual_check";

export interface KaogongEligibilityResult {
  status: KaogongEligibilityStatus;
  label: "符合官方条件" | "条件匹配(参考)" | "不符合" | "需人工确认";
  reasons: string[];
}

export function evaluateKaogongEligibility(
  pos: KaogongPosition,
  user: {
    major: string;
    isFreshGrad: boolean;
    isPartyMember: boolean;
    hasMaster: boolean;
    hasTwoYearExp?: boolean;
  }
): KaogongEligibilityResult {
  const hardFails: string[] = [];
  const manualNotes: string[] = [];

  if (pos.freshGradOnly && !user.isFreshGrad) {
    hardFails.push("岗位限定应届毕业生身份");
  }
  if (pos.partyRequired && !user.isPartyMember) {
    hardFails.push("岗位要求中共党员");
  }
  if (pos.degreeReq === "硕士及以上" && !user.hasMaster) {
    hardFails.push("岗位要求硕士及以上学历");
  }
  if (
    pos.workExpReq &&
    /(二年|2年|三年|3年|两年)/.test(pos.workExpReq) &&
    !user.hasTwoYearExp
  ) {
    hardFails.push(`岗位要求「${pos.workExpReq}」基层工作经历`);
  }

  const cleanMajor = user.major.trim();
  const reqLower = pos.majorReq.toLowerCase();
  const acceptsAny =
    Boolean(pos.acceptsAnyMajor) || reqLower.includes("不限");

  if (!cleanMajor) {
    manualNotes.push("尚未填写本人专业，无法核对专业要求，需人工确认");
  } else if (!acceptsAny) {
    const inferredKeywords =
      pos.majorKeywords && pos.majorKeywords.length > 0
        ? pos.majorKeywords
        : pos.majorReq
            .replace(/（.*?）|\(.*?\)/g, "")
            .split(/[\/、，,;\s]+/)
            .map((s) => s.replace(/类$/, "").trim())
            .filter((s) => s.length >= 2);

    const lowerMajor = cleanMajor.toLowerCase();
    const matched = inferredKeywords.some(
      (kw) =>
        lowerMajor.includes(kw.toLowerCase()) ||
        kw.toLowerCase().includes(lowerMajor)
    );
    if (!matched) {
      hardFails.push(
        `专业「${cleanMajor}」未命中岗位要求「${pos.majorReq}」（请以官方专业指导目录为准）`
      );
    } else if (pos.majorReq.includes("法考")) {
      manualNotes.push("岗位附带法律职业资格证（A证）等证书要求，需人工确认");
    }
  }

  if (hardFails.length > 0) {
    return {
      status: "ineligible",
      label: "不符合",
      reasons: hardFails,
    };
  }

  if (manualNotes.length > 0) {
    return {
      status: "manual_check",
      label: "需人工确认",
      reasons: manualNotes,
    };
  }

  if (pos.sourceType === "official") {
    return {
      status: "eligible",
      label: "符合官方条件",
      reasons: [
        `${pos.positionCode ? `官方职位代码 ${pos.positionCode}：` : ""}学历（${pos.degreeReq}）、政治面貌、基层年限与专业「${cleanMajor}」均满足官方原表条件（正式报名仍需核对备注栏细节）`,
      ],
    };
  }

  return {
    status: "eligible",
    label: "条件匹配(参考)",
    reasons: [
      `学历（${pos.degreeReq}）、身份与专业「${cleanMajor}」匹配该招录系统常规要求；导入当年官方 Excel 职位表即可核对具体 12 位职位代码`,
    ],
  };
}

export interface KaogongTipCard {
  id: string;
  subject: "行测" | "申论" | "面试" | "选岗避坑";
  title: string;
  timeBudget?: string;
  keyFormula: string;
  bullets: string[];
}

export type KaogongQuestionCategory =
  | "综合分析"
  | "组织管理"
  | "应急应变"
  | "人际沟通"
  | "情景模拟"
  | "自我认知"
  | "无领导小组";

export interface KaogongInterviewQuestion {
  id: string;
  category: KaogongQuestionCategory;
  format: "结构化面试" | "无领导小组";
  examTag?: string;
  difficulty?: "高频必练" | "进阶拔高";
  timeLimitSec?: number;
  question: string;
  intent: string;
  keyPoints?: string[];
  sampleOpening?: string;
  framework: string[];
  pitfall: string;
  /** Live-generated from real-time authoritative political news */
  isLiveGenerated?: boolean;
  sourceNewsTitle?: string;
  sourceNewsUrl?: string;
  generatedDate?: string;
}

export type KaogongHotTopicCategory =
  | "基层治理"
  | "数字政务"
  | "经济民生"
  | "乡村振兴"
  | "青年担当"
  | "生态法治"
  | "科技文化";

export interface KaogongHotTopic {
  id: string;
  category: KaogongHotTopicCategory;
  topic: string;
  coreQuote: string;
  policyKeywords: string[];
  caseSnippet: string;
  applicableQuestionTypes: KaogongQuestionCategory[];
  /** Live-generated from real-time authoritative political news */
  isLiveGenerated?: boolean;
  sourceNewsTitle?: string;
  sourceNewsUrl?: string;
  generatedDate?: string;
}

// 真实公开招录机关大盘参考库（36 条，覆盖 18 省市 + 10 大学科门类，零“某市/某部委”虚构写法）
// 具体 12 位职位代码与单岗招录人数请通过页面上方「导入官方 Excel 职位表」或「粘贴官网链接实时拉取」一键载入当届官方原表。
export const KAOGONG_POSITIONS: KaogongPosition[] = [
  // === 国家税务总局各省市税务局（国考招录第一大户，附 2025/2026 公开省级进面区间） ===
  {
    id: "gk-tax-bj-cs", examType: "国考", org: "国家税务总局北京市税务局", department: "各区税务局及税务分局",
    title: "一级行政执法员（税收信息化与数据分析）", region: "北京",
    majorReq: "计算机类 / 人工智能 / 软件工程 / 数据科学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 108.1, entryAvg: 131.0, entryMax: 146.6,
    scoreRangeNote: "2025–2026 国考北京税务系统公开进面区间 108.1–146.6 分（热门计算机岗常在 128–138 分）",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://beijing.chinatax.gov.cn/",
    highlights: ["国家税务总局北京市税务局常年招录计算机类行政执法岗", "限应届生岗位竞争明显低于不限身份岗", "可在上方导入当年国考官方 Excel 职位表核对具体 12 位代码"],
  },
  {
    id: "gk-tax-bj-econ", examType: "国考", org: "国家税务总局北京市税务局", department: "各区税务局",
    title: "一级行政执法员（财税与审计监管）", region: "北京",
    majorReq: "经济学类 / 财政学类 / 会计学 / 审计学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 108.1, entryAvg: 133.5, entryMax: 146.6,
    scoreRangeNote: "2025–2026 国考北京税务系统公开进面区间 108.1–146.6 分",
    compRatio: "以官方报名统计为准", heatLevel: "极高", sourceType: "third_party",
    sourceUrl: "http://beijing.chinatax.gov.cn/",
    highlights: ["财会与财政学是税务系统招录基数最大的核心专业", "笔试行政执法卷总分 200 分制，面试为税务结构化"],
  },
  {
    id: "gk-tax-sh-cs", examType: "国考", org: "国家税务总局上海市税务局", department: "各区税务局（含黄浦/金山/浦东等）",
    title: "一级主办及以下（信息化管理与税收大数据）", region: "上海",
    majorReq: "计算机类 / 数学类 / 统计学类 / 软件工程", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 91.2, entryAvg: 126.0, entryMax: 145.1,
    scoreRangeNote: "2025–2026 国考上海税务系统公开进面区间 91.2–145.1 分（远郊区局门槛相对友好）",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://shanghai.chinatax.gov.cn/",
    highlights: ["上海各区税务局常设税收信息化专岗", "中心城区与金山/崇明等远郊区局进面分差可达 15–20 分"],
  },
  {
    id: "gk-tax-gd-cs", examType: "国考", org: "国家税务总局广东省税务局", department: "珠三角及粤东西北地市税务局",
    title: "一级行政执法员（信息系统运维与数据岗）", region: "广东",
    majorReq: "计算机类 / 电子信息类 / 网络空间安全", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 99.3, entryAvg: 127.0, entryMax: 144.5,
    scoreRangeNote: "2025–2026 国考广东税务系统公开进面区间 99.3–144.5 分",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://guangdong.chinatax.gov.cn/",
    highlights: ["广东为国考招录大省，珠三角与粤东西北梯度明显", "深圳市税务局单列招录，部分计算机岗要求软考中级证书"],
  },
  {
    id: "gk-tax-sz-cs", examType: "国考", org: "国家税务总局深圳市税务局", department: "各区税务局及稽查局",
    title: "一级行政执法员（智慧税务与系统研发）", region: "广东",
    majorReq: "计算机类 / 软件工程 / 人工智能", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 118.0, entryAvg: 134.0, entryMax: 143.9,
    scoreRangeNote: "2025–2026 国考深圳税务系统公开最高进面分约 143.9 分",
    compRatio: "以官方报名统计为准", heatLevel: "极高", sourceType: "third_party",
    sourceUrl: "http://shenzhen.chinatax.gov.cn/",
    highlights: ["单列市税务局，平台与信息化程度居全国前列", "部分岗位备注要求具备计算机技术与软件专业技术资格"],
  },
  {
    id: "gk-tax-js-cs", examType: "国考", org: "国家税务总局江苏省税务局", department: "南京/苏州/无锡及苏中苏北地市税务局",
    title: "一级行政执法员（计算机与财税数据）", region: "江苏",
    majorReq: "计算机类 / 财会审计类 / 经济学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 102.0, entryAvg: 132.0, entryMax: 146.4,
    scoreRangeNote: "2025–2026 国考江苏税务系统公开进面区间 102.0–146.4 分",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://jiangsu.chinatax.gov.cn/",
    highlights: ["苏南（宁锡苏）竞争激烈，苏北县区基层岗进面分更具性价比", "专业覆盖计算机、财会、法学、汉语言等主流学科"],
  },
  {
    id: "gk-tax-zj-econ", examType: "国考", org: "国家税务总局浙江省税务局", department: "杭州/温州/嘉兴等地市税务局（含宁波单列）",
    title: "一级行政执法员（财税征管与信息分析）", region: "浙江",
    majorReq: "经济学类 / 财政学 / 会计学 / 计算机类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 112.0, entryAvg: 134.0, entryMax: 146.0,
    scoreRangeNote: "2025–2026 国考浙江税务系统公开高分段突破 144–146 分",
    compRatio: "以官方报名统计为准", heatLevel: "极高", sourceType: "third_party",
    sourceUrl: "http://zhejiang.chinatax.gov.cn/",
    highlights: ["长三角热门省市，数字经济与税收治理结合紧密", "宁波市税务局单列招录，可同步关注"],
  },
  {
    id: "gk-tax-sc-cs", examType: "国考", org: "国家税务总局四川省税务局", department: "成都及省内各地市州税务局",
    title: "一级行政执法员（税收信息化与综合业务）", region: "四川",
    majorReq: "计算机类 / 财会类 / 汉语言文学 / 法学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 92.8, entryAvg: 122.0, entryMax: 142.0,
    scoreRangeNote: "2025–2026 国考四川税务系统公开进面区间 92.8–142+ 分（含西部倾斜岗）",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://sichuan.chinatax.gov.cn/",
    highlights: ["川西及部分县区享受西部艰苦边远地区倾斜合格线", "成都市主城区岗位竞争度显著高于周边地市"],
  },
  {
    id: "gk-tax-hb-cs", examType: "国考", org: "国家税务总局湖北省税务局", department: "武汉及省内各地市税务局",
    title: "一级行政执法员（计算机与税收执法）", region: "湖北",
    majorReq: "计算机类 / 软件工程 / 财会审计类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 100.1, entryAvg: 126.0, entryMax: 143.0,
    scoreRangeNote: "2025–2026 国考湖北税务系统公开进面区间 100.1–143+ 分",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://hubei.chinatax.gov.cn/",
    highlights: ["华中地区招录规模稳健，武汉市各区局热度最高", "计算机岗竞争比常低于纯财会与汉语言文秘岗"],
  },
  {
    id: "gk-tax-hn-all", examType: "国考", org: "国家税务总局河南省税务局", department: "郑州及省内各地市县税务局",
    title: "一级行政执法员（财税 / 计算机 / 综合文秘）", region: "河南",
    majorReq: "计算机类 / 财会类 / 汉语言文学 / 法学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 95.1, entryAvg: 128.0, entryMax: 146.6,
    scoreRangeNote: "2025–2026 国考河南税务系统公开进面区间 95.1–146.6 分",
    compRatio: "以官方报名统计为准", heatLevel: "极高", sourceType: "third_party",
    sourceUrl: "http://henan.chinatax.gov.cn/",
    highlights: ["中原人口与考生大省，郑州及热门地市高分段竞争激烈", "利用应届生 + 专业精准限制可有效避开扎堆岗"],
  },
  {
    id: "gk-tax-sd-all", examType: "国考", org: "国家税务总局山东省税务局", department: "济南及省内各地市税务局（含青岛单列）",
    title: "一级行政执法员（税收征管与信息化）", region: "山东",
    majorReq: "计算机类 / 财会类 / 经济学类 / 法学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 93.0, entryAvg: 129.0, entryMax: 144.0,
    scoreRangeNote: "2025–2026 国考山东税务系统公开进面区间 93.0–144+ 分",
    compRatio: "以官方报名统计为准", heatLevel: "极高", sourceType: "third_party",
    sourceUrl: "http://shandong.chinatax.gov.cn/",
    highlights: ["山东考公底蕴深厚，青岛市税务局单列招录", "建议结合当年官方职位表避开高报录比热门区县"],
  },
  {
    id: "gk-tax-sn-cs", examType: "国考", org: "国家税务总局陕西省税务局", department: "西安及关中/陕南/陕北地市税务局",
    title: "一级行政执法员（信息化建设与纳税服务）", region: "陕西",
    majorReq: "计算机类 / 电子信息类 / 财会类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 102.7, entryAvg: 123.0, entryMax: 140.0,
    scoreRangeNote: "2025–2026 国考陕西税务系统公开进面区间 102.7–140 分",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://shaanxi.chinatax.gov.cn/",
    highlights: ["西北核心省份，西安以外地市县区局上岸性价比突出", "适合高校工科及财会应届生报考"],
  },
  {
    id: "gk-tax-cq-cs", examType: "国考", org: "国家税务总局重庆市税务局", department: "中心城区及渝东北/渝东南区县税务局",
    title: "一级行政执法员（税收大数据与综合执法）", region: "重庆",
    majorReq: "计算机类 / 财会类 / 经济学类 / 汉语言文学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 103.2, entryAvg: 125.0, entryMax: 143.0,
    scoreRangeNote: "2025–2026 国考重庆税务系统公开进面区间 103.2–143+ 分",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://chongqing.chinatax.gov.cn/",
    highlights: ["直辖市税务系统，主城九区与渝东北/渝东南分差明显", "招录专业门类齐全，计算机与财会名额充足"],
  },
  {
    id: "gk-tax-fj-cs", examType: "国考", org: "国家税务总局福建省税务局", department: "福州/泉州等地市税务局（含厦门单列）",
    title: "一级行政执法员（信息化与税务征管）", region: "福建",
    majorReq: "计算机类 / 财会类 / 法学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 102.0, entryAvg: 124.0, entryMax: 141.0,
    scoreRangeNote: "闽南及福州热度较高，闽北/闽西县区局竞争相对温和",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://fujian.chinatax.gov.cn/",
    highlights: ["厦门市税务局单列招录，沿海开放城市就业稳定", "具体岗位代码可导入当年国考官方表核验"],
  },
  {
    id: "gk-tax-ln-cs", examType: "国考", org: "国家税务总局辽宁省税务局", department: "沈阳及省内各地市税务局（含大连单列）",
    title: "一级行政执法员（信息系统与综合业务）", region: "辽宁",
    majorReq: "计算机类 / 财会审计类 / 汉语言文学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 96.0, entryAvg: 118.0, entryMax: 138.0,
    scoreRangeNote: "东北地区整体进面门槛低于京沪江浙粤，大连/沈阳相对偏高",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://liaoning.chinatax.gov.cn/",
    highlights: ["大连市税务局单列招录，东北地区招录人数多、性价比高"],
  },
  {
    id: "gk-tax-hunan-cs", examType: "国考", org: "国家税务总局湖南省税务局", department: "长沙及省内各地市税务局",
    title: "一级行政执法员（计算机 / 财税 / 法学）", region: "湖南",
    majorReq: "计算机类 / 财会类 / 法学类 / 汉语言文学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 98.0, entryAvg: 125.0, entryMax: 142.0,
    scoreRangeNote: "长沙市区竞争度高，湘西/湘南县区局进面分相对友好",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://hunan.chinatax.gov.cn/",
    highlights: ["中部招录大省，专业覆盖广泛"],
  },
  {
    id: "gk-tax-ah-cs", examType: "国考", org: "国家税务总局安徽省税务局", department: "合肥及皖南/皖北地市税务局",
    title: "一级行政执法员（信息管理与纳税服务）", region: "安徽",
    majorReq: "计算机类 / 财会类 / 经济学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 101.0, entryAvg: 126.0, entryMax: 142.0,
    scoreRangeNote: "长三角一体化带动合肥及皖南报考热度上升",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://anhui.chinatax.gov.cn/",
    highlights: ["长三角区域内招录名额充足，计算机与财会岗常年稳定招录"],
  },

  // === 海关 / 金融监管总局 / 铁路公安 / 国家统计局 / 证监会（国考垂直系统） ===
  {
    id: "gk-customs-sz", examType: "国考", org: "中华人民共和国深圳海关", department: "隶属海关口岸监管与科技部门",
    title: "海关监管与智能化口岸一级行政执法员", region: "广东",
    majorReq: "计算机类 / 电子信息类 / 自动化 / 法学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 118.0, entryAvg: 132.0, entryMax: 142.0,
    scoreRangeNote: "全国海关系统年招录约 2600–2900 人，深圳海关部分岗位要求英语四六级",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://shenzhen.customs.gov.cn/",
    highlights: ["大湾区核心口岸海关，信息化与查验技术岗位需求稳定", "部分缉私局岗位需加试公安专业科目并测体能"],
  },
  {
    id: "gk-customs-sh", examType: "国考", org: "中华人民共和国上海海关", department: "隶属海关业务与缉私部门",
    title: "口岸查验与法制稽查一级行政执法员", region: "上海",
    majorReq: "法学类 / 经济学类 / 计算机类 / 国际经济与贸易", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 115.0, entryAvg: 130.0, entryMax: 142.0,
    scoreRangeNote: "海关系统注重外语水平与专业对口，具体代码见当年海关招考简章",
    compRatio: "以官方报名统计为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://shanghai.customs.gov.cn/",
    highlights: ["全国最大进出口口岸之一，法学、经贸、计算机专业对口度高"],
  },
  {
    id: "gk-nfra-bj", examType: "国考", org: "国家金融监督管理总局北京监管局", department: "监管处室及科技监管岗",
    title: "金融监管计算机类 / 财经类 / 法律类监管岗", region: "北京",
    majorReq: "计算机类 / 金融学 / 经济学类 / 法学类 / 财会类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 110.0, entryAvg: 124.0, entryMax: 136.0,
    scoreRangeNote: "全国金融监管系统年招录约 2400–2500 人，笔试含专业科目（占 50%）",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "https://www.nfra.gov.cn/",
    highlights: ["需加试金融监管五大类专业科目（财经/财会/法律/计算机/综合）", "专业科目权重高，对口专业背景优势显著"],
  },
  {
    id: "gk-nfra-sh", examType: "国考", org: "国家金融监督管理总局上海监管局", department: "银行保险监管与科技审计处室",
    title: "金融监管计算机类 / 财会类一级主任科员及以下", region: "上海",
    majorReq: "计算机类 / 软件工程 / 会计学 / 金融学", degreeReq: "硕士及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 112.0, entryAvg: 125.0, entryMax: 137.0,
    scoreRangeNote: "加试专业科目，按行测25%+申论25%+专业50%合成笔试成绩",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "https://www.nfra.gov.cn/",
    highlights: ["国际金融中心监管机构，硕士学历+专业科目双重门槛有效降低竞争比"],
  },
  {
    id: "gk-csrc-sh", examType: "国考", org: "中国证券监督管理委员会上海监管局", department: "科技监管与会计/法律监管处",
    title: "计算机监管 / 法律 / 会计类监管岗", region: "上海",
    majorReq: "计算机类 / 软件工程 / 网络安全 / 法学 / 会计学", degreeReq: "硕士及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 112.0, entryAvg: 124.0, entryMax: 135.0,
    scoreRangeNote: "证监会系统加试专业科目（财金/会计/法律/计算机四类）",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://www.csrc.gov.cn/",
    highlights: ["专业科目占比 50%，纯技术/专业功底扎实者进面优势明显"],
  },
  {
    id: "gk-railway-police", examType: "国考", org: "全国各铁路公安局（北京/上海/广州/成都/郑州等）", department: "基层所队及网安技术部门",
    title: "执法勤务岗（网络安全 / 法制 / 侦查）", region: "全国多省",
    majorReq: "计算机类 / 信息安全 / 法学类 / 公安学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 102.0, entryAvg: 118.0, entryMax: 131.0,
    scoreRangeNote: "全国铁路公安年招录约 400–500 人，需加试公安专业科目并参加体能测评",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://www.scs.gov.cn/",
    highlights: ["公安专业科目 + 视力体测双重门槛，进面分明显低于综合管理岗", "覆盖京沪广蓉郑沈等全国主要铁路局驻地"],
  },
  {
    id: "gk-stats-js", examType: "国考", org: "国家统计局江苏调查总队", department: "各市县国家调查队",
    title: "业务科室一级科员（统计调查与数据分析）", region: "江苏",
    majorReq: "统计学类 / 经济学类 / 计算机类 / 数学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 112.0, entryAvg: 127.0, entryMax: 139.0,
    scoreRangeNote: "全国统计调查队系统年招录约 500–1000 人",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://www.stats.gov.cn/",
    highlights: ["垂直管理中央派驻机构，统计学、经济学与计算机专业高度对口"],
  },
  {
    id: "gk-stats-gd", examType: "国考", org: "国家统计局广东调查总队", department: "珠三角及地市调查队",
    title: "综合业务与数据分析一级科员", region: "广东",
    majorReq: "统计学类 / 经济学类 / 计算机类 / 数据科学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 110.0, entryAvg: 125.0, entryMax: 138.0,
    scoreRangeNote: "以当年国家公务员局官方职位表及广东调查总队面试名单为准",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://www.stats.gov.cn/",
    highlights: ["无专业科目加试，仅考行测 + 申论，适合数据与经济类应届生"],
  },
  {
    id: "gk-maritime-tj", examType: "国考", org: "中华人民共和国天津海事局", department: "海事监管与信息通信中心",
    title: "海事信息系统与执法一级行政执法员", region: "天津",
    majorReq: "计算机类 / 通信工程 / 电子信息 / 法学 / 航海类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 105.0, entryAvg: 121.0, entryMax: 134.0,
    scoreRangeNote: "海事系统部分岗位要求大学英语四/六级或相关专业证书",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "https://www.msa.gov.cn/",
    highlights: ["环渤海直属海事局，专业+外语限制精准，竞争比友好"],
  },
  {
    id: "gk-water-hb", examType: "国考", org: "水利部长江水利委员会", department: "水文与信息化管理部门",
    title: "水利工程 / 信息化建设一级主任科员及以下", region: "湖北",
    majorReq: "水利类 / 土木类 / 计算机类 / 地理信息科学", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "二年基层工作经历",
    scoreScale: "200分制", entryMin: 106.0, entryAvg: 120.0, entryMax: 133.0,
    scoreRangeNote: "部分机关岗位要求二年基层工作经历，应届生请核对职位表备注",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://www.cjw.gov.cn/",
    highlights: ["驻汉水利部直属机构，工科水利/土木/GIS/计算机均常设岗"],
  },

  // === 省考 / 定向选调生 / 事业单位（真实省级招录体系） ===
  {
    id: "sk-js-data", examType: "省考", org: "江苏省数据局及各设区市大数据管理机构", department: "政务数据与信息化处室",
    title: "政务数据治理与网络安全一级科员", region: "江苏",
    majorReq: "计算机类 / 数据科学 / 人工智能 / 网络安全", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 124.0, entryAvg: 134.0, entryMax: 144.0,
    scoreRangeNote: "江苏省考 A/B/C 类分级考试（含数字推理特色题型）",
    compRatio: "以江苏省公务员局公告为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "http://jshrss.jiangsu.gov.cn/",
    highlights: ["新兴数据局核心业务贴近计算机/AI 专业背景", "具体岗位以当年江苏省考官方 Excel 职位表为准"],
  },
  {
    id: "sk-gd-zwfw", examType: "省考", org: "广东省政务服务和数据管理局系统", department: "省市级政务服务与数据管理部门",
    title: "智慧政务与数字政府建设一级科员", region: "广东",
    majorReq: "计算机类 / 软件工程 / 电子信息类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 118.0, entryAvg: 130.0, entryMax: 142.0,
    scoreRangeNote: "广东省考含科学推理特色模块，理工科考生具天然优势",
    compRatio: "以广东组织工作网公告为准", heatLevel: "高", sourceType: "third_party",
    sourceUrl: "https://ggfw.hrss.gd.gov.cn/",
    highlights: ["大湾区数字政府建设标杆，可下载当年广东省考职位表在上方一键导入筛选"],
  },
  {
    id: "sk-hn-court", examType: "省考", org: "河南省各级人民法院系统", department: "中级及基层人民法院业务庭",
    title: "法官助理（需法律职业资格 A 证）", region: "河南",
    majorReq: "法学类（需通过法考 A 证）", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 115.0, entryAvg: 127.0, entryMax: 138.0,
    scoreRangeNote: "法考 A 证显著降低竞争比，具体岗位见河南省考官方职位表",
    compRatio: "以河南省人事考试网公告为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://www.hnrsks.com/",
    highlights: ["法学专业 + 法考 A 证双门槛避开三不限内卷", "面试侧重法治思维与群众调解实务"],
  },
  {
    id: "sk-hb-general", examType: "省考", org: "河北省各市县党政机关及乡镇街道", department: "综合文字与基层治理岗位",
    title: "综合管理一级科员（汉语言 / 不限专业）", region: "河北",
    majorReq: "汉语言文学 / 新闻传播学 / 不限专业", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 126.0, entryAvg: 136.0, entryMax: 146.0,
    scoreRangeNote: "警示：三不限岗位竞争激烈，优先结合专业、应届或党员条件筛选",
    compRatio: "以河北省人事考试网公告为准", heatLevel: "极高", sourceType: "third_party",
    sourceUrl: "http://www.hebpta.com.cn/",
    highlights: ["京津冀区域省考，建议优先报有专业或户籍限制的岗位避开三不限"],
  },
  {
    id: "sk-yn-border", examType: "省考", org: "云南省各地州党政机关及县乡单位", department: "基层综合与信息化服务部门",
    title: "基层综合管理与技术支持岗", region: "云南",
    majorReq: "计算机类 / 农林类 / 经济学类 / 不限专业", degreeReq: "大专及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 105.0, entryAvg: 120.0, entryMax: 135.0,
    scoreRangeNote: "西南边疆部分县乡岗位享受倾斜政策，进面分相对温和",
    compRatio: "以云岭先锋网公告为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "https://www.ynrsksw.cn/",
    highlights: ["学历与专业覆盖面宽，适合西南地区考生稳妥保底"],
  },
  {
    id: "xd-js-dir", examType: "选调生", org: "江苏省委组织部 · 名校优生定向选调", department: "省级机关及设区市直属部门",
    title: "名校优生定向选调生", region: "江苏",
    majorReq: "计算机类 / 经济学类 / 法学类 / 工学类", degreeReq: "本科及以上",
    partyRequired: true, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 118.0, entryAvg: 128.0, entryMax: 138.0,
    scoreRangeNote: "面向指定高校应届毕业生，具体高校名单以江苏省委组织部当年公告为准",
    compRatio: "显著低于普通省考", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://jshrss.jiangsu.gov.cn/",
    highlights: ["起点高、组织重点培养，须具备中共党员/学生干部/校级荣誉等条件"],
  },
  {
    id: "xd-sd-dir", examType: "选调生", org: "山东省委组织部 · 优选计划", department: "省市直机关定向培养岗",
    title: "市直机关定向选调生（数字经济与工程类）", region: "山东",
    majorReq: "计算机类 / 人工智能 / 电子信息 / 工学类", degreeReq: "硕士及以上",
    partyRequired: true, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 115.0, entryAvg: 125.0, entryMax: 135.0,
    scoreRangeNote: "以山东省灯塔-党建在线当年优选计划简章为准",
    compRatio: "显著低于普通省考", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "https://www.dtdjzx.gov.cn/",
    highlights: ["重点高校应届硕士通道，入职安排 2 年基层锻炼"],
  },
  {
    id: "xd-sc-dir", examType: "选调生", org: "四川省委组织部 · 急需紧缺专业选调", department: "成渝地区双城经济圈市州机关",
    title: "急需紧缺专业定向选调生", region: "四川",
    majorReq: "计算机类 / 金融学 / 电子信息 / 机械工程 / 医学类", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: true, workExpReq: "无限制",
    scoreScale: "200分制", entryMin: 112.0, entryAvg: 123.0, entryMax: 134.0,
    scoreRangeNote: "不强制党员（学生干部或奖学金等符合任一即可），以四川组工网公告为准",
    compRatio: "显著低于普通省考", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "https://www.scpta.com.cn/",
    highlights: ["面向成渝经济圈紧缺专业，应届生上岸效率高"],
  },
  {
    id: "sy-zj-info", examType: "事业编", org: "浙江省属及地市级大数据/信息中心", department: "全额拨款事业单位专技岗",
    title: "软件研发与政务信息化专技岗", region: "浙江",
    majorReq: "计算机类 / 软件工程 / 人工智能 / 信息安全", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "无限制",
    scoreScale: "100分制", entryMin: 68.0, entryAvg: 74.0, entryMax: 81.0,
    scoreRangeNote: "浙江事业单位联考考《职测》+《综合应用能力》，具体岗位见浙江省人事考试网",
    compRatio: "以官方报名统计为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://zjks.rlsbt.zj.gov.cn/",
    highlights: ["全额拨款事业编，与国省考复习内容高度重合，可兼报保底"],
  },
  {
    id: "sy-med-it", examType: "事业编", org: "各地卫健委直属公立三甲医院信息科", department: "医院信息中心 / 医学工程科",
    title: "医疗大数据与 HIS 系统专技编", region: "全国多省",
    majorReq: "计算机类 / 生物医学工程 / 医学信息工程", degreeReq: "本科及以上",
    partyRequired: false, freshGradOnly: false, workExpReq: "无限制",
    scoreScale: "100分制", entryMin: 65.0, entryAvg: 72.0, entryMax: 79.0,
    scoreRangeNote: "各地卫健委官网独立发布招聘公告，支持在上方粘贴公告链接直接拉取分析",
    compRatio: "以各院招聘公告为准", heatLevel: "适中", sourceType: "third_party",
    sourceUrl: "http://www.cpta.com.cn/",
    highlights: ["公立医院急缺 IT 专技人才，竞争度远低于综合行政岗"],
  },
];

export const KAOGONG_TIPS: KaogongTipCard[] = [
  {
    id: "tip-xc-time", subject: "行测", title: "120 分钟黄金配时与模块做题顺序（130/135 题）",
    timeBudget: "三大主模块拿 80%+ 分数",
    keyFormula: "资料分析(25m) → 判断推理(35m) → 言语理解(35m) → 常识(8m) → 数量关系(12m) + 涂卡(5m)",
    bullets: [
      "资料分析、判断推理、言语理解被称为「行测三大模块」，占分 75%+，必须保证正确率 80% 以上。",
      "数量关系绝不死磕难题：挑 5-6 道工程/牛吃草/容斥/最值送分题稳拿，其余结合选项分布蒙题。",
      "每做完一个大模块立刻涂卡，严防最后 5 分钟没涂完卡直接崩盘。",
    ],
  },
  {
    id: "tip-xc-data", subject: "行测", title: "资料分析高效速算与避坑口诀",
    timeBudget: "4 篇 20 题控制在 25 分钟内",
    keyFormula: "截位直除（看选项差距留2~3位） + 百化分（1/6=16.7%, 1/7=14.3%, 1/8=12.5%）",
    bullets: [
      "基期量/增长量优先用「百化分」：增长率 r ≈ 1/n 时，增长量 = 现期 / (n+1)，3 秒出答案。",
      "两期比重比较只看分子增速 a 与分母增速 b：a > b 则比重上升，且变化量一定小于 |a - b|。",
      "警惕时间陷阱（同比 vs 环比、累计 vs 当月）和单位陷阱（亿 vs 万、% vs ‰）。",
    ],
  },
  {
    id: "tip-sl-small", subject: "申论", title: "申论小题「抄材料」高分拿点法（核心分值板块）",
    timeBudget: "得小题者得申论",
    keyFormula: "审题干定范围 → 逐段画高频动词/问题/对策词 → 同义合并按「总括词 + 具体表现」分条列点",
    bullets: [
      "申论小题严格按采分点给分，核心要点主要来自给定材料原词或规范提炼，切忌脱离材料自由发挥。",
      "每条采用「前置核心词（4-8 字）+ 冒号 + 具体精简内容」格式，让阅卷老师 2 秒扫到得分点。",
      "公文写作（倡议书/调研报告/讲话稿）务必格式完整：标题 + 称谓 + 正文（背景+举措+呼吁）+ 落款。",
    ],
  },
  {
    id: "tip-sl-essay", subject: "申论", title: "申论大作文「五段三分」结构化写作框架",
    timeBudget: "55 分钟写出 1,000–1,200 字",
    keyFormula: "标题(亮明中心) → 开头(背景+转折+总论点) → 3 个分论点段(观点+解释+案例+回扣) → 结尾升华",
    bullets: [
      "总论点必须紧扣题干指定句子与全篇材料主旨，切忌跑题偏题（跑题直接降档至 15 分以下）。",
      "三个分论点优先从材料中提炼，形成并列（如产业/生态/治理）或递进（认知/机制/落实）逻辑。",
      "结合最新时政热词（新质生产力、数字化转型、基层减负、高质量发展）提升文章格局感。",
    ],
  },
  {
    id: "tip-pick-avoid", subject: "选岗避坑", title: "考公选岗「三高三避」黄金法则（比多复习 2 个月更管用）",
    timeBudget: "报名倒数第 2 天看实时缴费人数定岗",
    keyFormula: "筛选条件越多越香：专业限制 + 应届生身份 + 党员 + 证书（法考/四六级）",
    bullets: [
      "宁报「条件苛刻招 1 人」的精准专业岗，不碰「三不限招 5 人」的千人炮灰岗。",
      "应届生身份（含择业期）是最大红利，优先抢报「限应届毕业生」与「定向选调生」通道。",
      "务必对比近 3 年进面最低分与平均分，不要只看去年偶发低分的「大小年」陷阱。",
    ],
  },
  {
    id: "tip-ms-30s", subject: "面试", title: "粉笔/华图式结构化面试「30 秒审题抓题眼」速成法",
    timeBudget: "每题思考 45~60 秒 · 答题 2.5~3 分钟",
    keyFormula: "圈身份（我是谁） → 抓矛盾（核心卡点） → 定落点（给具体动作而非空口号）",
    bullets: [
      "拿到题目先画三个词：身份角色、核心对象、限定条件，避免答偏题或张冠李戴。",
      "列草稿只写 3 个主干关键词 + 2 个细节动作（如「建立台账」「分流绿色通道」），切忌在草稿纸上写整段话。",
      "开场第一句直接破题亮观点或给方案，省略「各位考官好，今天我来回答第一题……」等冗长套话。",
    ],
  },
  {
    id: "tip-ms-detemplate", subject: "面试", title: "高分面试「去模板化」三大升级手法",
    timeBudget: "从 75 分模板档冲刺 85+ 高分档",
    keyFormula: "用「具体主体 + 动作 + 效果」替代「加强宣传、完善监管、加大惩罚」三件套",
    bullets: [
      "把「加强宣传」改为「在社区公告栏、微信网格群发布一图读懂，并安排网格员对独居老人上门宣讲」。",
      "综合分析题多用「辩证句式」：既看到技术/政策的提效初衷，也直面基层执行中的温差与梗阻。",
      "人际与应急题坚持「先处理情绪、再解决事情、最后建机制」，体现成熟机关工作思维。",
    ],
  },
  {
    id: "tip-ms-lggd", subject: "面试", title: "无领导小组讨论（LGD）稳拿高分角色定位指南",
    timeBudget: "看题 5m → 个人陈述 2m → 自由讨论 30m → 总结 3m",
    keyFormula: "优先争当「框架引导者 / 推进者」，切忌做抢话攻击者或全程沉默的隐形人",
    bullets: [
      "个人陈述阶段必须给出清晰的分类标准（如「紧迫性 + 覆盖面 + 成本可控」），直接奠定小组讨论框架。",
      "自由讨论陷入僵局时，主动用「我们刚才在 A 和 B 上已达成共识，接下来聚焦 C 的优先级」拉回节奏。",
      "总结陈词宁可让给逻辑最稳的队友并做 20 秒精准补充，也不要强抢总结却讲得磕磕绊绊。",
    ],
  },
  {
    id: "tip-ms-roleplay", subject: "面试", title: "情景模拟题「共情 + 身份 + 落地」三步拿分法",
    timeBudget: "全程第一人称现场感表达 · 2~3 分钟",
    keyFormula: "称呼拉近距离 → 接住对方情绪 → 摆清政策/利害 → 给出当下就能办的实招",
    bullets: [
      "开场立刻入戏（如「大爷，您先坐下喝口水，别着急」），眼神自然面向主考官，切忌第三人称「我会去劝他」。",
      "遇到群众/同事抵触时，先肯定其合理诉求或过往贡献，再切入原则底线与替代解决方案。",
      "结尾务必留出明确的后续跟进承诺（如留联系方式、约定明天回访时间），形成服务闭环。",
    ],
  },
];

export const KAOGONG_INTERVIEW_QUESTIONS: KaogongInterviewQuestion[] = [
  // ==================== 1. 综合分析（8 题） ====================
  {
    id: "kg-q1", category: "综合分析", format: "结构化面试",
    examTag: "国考·综合管理", difficulty: "高频必练", timeLimitSec: 180,
    question: "近年来多地政务大厅引入 AI 智能客服和 24 小时自助终端，但部分老年群众反映「找不到人工窗口、不会操作机器」。对此你怎么看？",
    intent: "考察辩证看待政务数字化转型的政治站位与为民服务意识",
    keyPoints: ["政务提效", "数字鸿沟", "适老化改造", "兜底窗口"],
    sampleOpening: "政务大厅引入 AI 终端是提升行政效能的必然趋势，但技术跑得再快，也不能把不会用智能手机的老年人甩在后面。",
    framework: [
      "表态定调：肯定政务智能化是提升行政效能的大势所趋，同时直面「数字鸿沟」体现治理温度短板。",
      "多维剖析：技术迭代快与适老化设计滞后、考核偏重线上办理率忽视特殊群体获得感。",
      "务实对策：保留人工绿色通道与帮办代办专员、推进界面适老化与方言语音改造、建立群众满意度回访机制。",
    ],
    pitfall: "切忌一味批判 AI 化或只讲空话套话，要给出基层可落地的具体工作举措。",
  },
  {
    id: "kg-q6", category: "综合分析", format: "结构化面试",
    examTag: "省考·基层治理", difficulty: "高频必练", timeLimitSec: 180,
    question: "不少基层干部反映，现在各类政务 APP、工作微信群过多，每天疲于打卡、填表、留痕，被称为「指尖上的形式主义」。对此你如何评价？",
    intent: "考察对「为基层减负」中央政策的理解与实事求是的工作作风",
    keyPoints: ["指尖形式主义", "重痕不重绩", "数据共享", "考核导向"],
    sampleOpening: "「指尖上的形式主义」本质是把数字化工具异化成了层层加码的留痕考核，消耗了基层干部服务群众的宝贵精力。",
    framework: [
      "直指危害：占用基层大量走访群众和解决实事的时间，挫伤干事积极性，滋生「重留痕、轻实效」的歪风。",
      "深挖根源：上级部门「多头派单、数据不互通」、免责思维下把拍照打卡当成唯一履职证据。",
      "系统破题：清理合并冗余政务 APP 与僵尸工作群；打通部门数据底座实现「一表通用」；考核从「看照片台账」转向「看群众口碑」。",
    ],
    pitfall: "不要把责任全推给基层干部个人，核心矛盾在于考核指挥棒和条块数据壁垒。",
  },
  {
    id: "kg-q7", category: "综合分析", format: "结构化面试",
    examTag: "省考·文旅经济", difficulty: "高频必练", timeLimitSec: 180,
    question: "多地文旅局长拍短视频、变装代言家乡走红网络，带动了短期旅游热度，但也有人质疑「官员当网红不务正业」。对此你怎么看？",
    intent: "考察创新思维、流量治理能力与辩证看待新生事物的格局",
    keyPoints: ["主动作为", "流量变留量", "服务配套", "合规边界"],
    sampleOpening: "文旅局长放下身段推介家乡，体现的是干部主动拥抱新媒体、拼经济促消费的担当，关键在于热度之后能否接得住。",
    framework: [
      "肯定创新：打破传统政务宣传刻板印象，低成本撬动高曝光，为地方文旅和农产品打开新窗口。",
      "正视隐忧：若重营销轻服务（宰客、交通拥堵、体验差）会导致口碑反噬；同时需严守公职人员形象与廉洁底线。",
      "长效路径：把线上「网红流量」转化为线下「服务留量」，完善景区配套与投诉快处机制，建立规范的政务新媒体内容审核制度。",
    ],
    pitfall: "切忌非黑即白，既要鼓励干部担当创新，也要强调「主责主业是做好文旅供给与市场监管」。",
  },
  {
    id: "kg-q8", category: "综合分析", format: "结构化面试",
    examTag: "国考·税务系统", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "随着平台经济兴起，越来越多年轻人选择外卖骑手、网约车、自媒体等灵活就业，但社保覆盖率低、职业保障不足的问题也日益凸显。你怎么看？",
    intent: "考察对新就业形态保障政策的把握与民生关切",
    keyPoints: ["新就业形态", "蓄水池作用", "职业伤害保障", "平台责任"],
    sampleOpening: "灵活就业已成为稳就业的重要「蓄水池」，既要鼓励多元择业活力，更要为新就业群体织密权益保障网。",
    framework: [
      "客观看待：灵活就业降低了就业门槛、释放了数字经济活力，但也面临劳动关系模糊、社保参保门槛高、算法压榨等痛点。",
      "制度发力：放开灵活就业人员在就业地参保户籍限制，扩大新就业形态职业伤害保障试点。",
      "多方共治：压实互联网平台优化派单算法与抽成透明责任；人社与工会联合提供免费技能培训与劳动维权绿色通道。",
    ],
    pitfall: "不要把灵活就业贬低为「不体面的过渡工作」，要从高质量发展和民生兜底双重视角作答。",
  },
  {
    id: "kg-q9", category: "综合分析", format: "结构化面试",
    examTag: "国考·综合管理", difficulty: "高频必练", timeLimitSec: 180,
    question: "「预制菜进校园」曾引发家长强烈担忧，核心集中在食品安全、营养均衡和知情权选择权上。对此你怎么看？",
    intent: "考察回应社会关切、坚守民生底线与透明治理的思维",
    keyPoints: ["校园食安底线", "知情权与选择权", "国标监管", "家校共治"],
    sampleOpening: "家长对预制菜进校园的焦虑，本质是对孩子餐桌安全和知情权的合理关切，校园食品安全容不得半点模糊空间。",
    framework: [
      "站稳立场：理解家长担忧，明确教育部「审慎推进、严守校园食安底线」的政策导向，绝不能以牺牲营养与安全换取供餐便利。",
      "剖析症结：行业标准尚不统一、冷链监管存在盲区、部分学校招标不透明剥夺了家长的知情权。",
      "治理对策：加快完善预制菜国家标准与标识制度；推行校园食堂「明厨亮灶 + 家长陪餐 + 食材溯源」；坚持现制现售为主、严控外包准入。",
    ],
    pitfall: "切忌替预制菜行业辩护而忽视家长情绪，也不要全盘否定食品工业现代化。",
  },
  {
    id: "kg-q10", category: "综合分析", format: "结构化面试",
    examTag: "选调生·哲理题", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "习近平总书记多次强调要「致广大而尽精微」。结合你报考的岗位，谈谈你对这句话的理解。",
    intent: "考察政治理论素养、大局观与精细化落实能力的结合",
    keyPoints: ["胸怀大局", "落细落实", "基层实践", "久久为功"],
    sampleOpening: "「致广大」是谋事要有大局观和长远眼光，「尽精微」是干事要有绣花功夫和较真精神，二者缺一不可。",
    framework: [
      "精准破题：阐释「广大」代表把握国之大者与政策初衷，「精微」代表把每一项民生小事做细做实。",
      "反面警示：只「致广大」不「尽精微」易沦为空谈口号；只「尽精微」不「致广大」易陷入事务主义、只见树木不见森林。",
      "结合岗位：在今后工作中既要吃透上级政策方向，又要沉下身子建立民生台账、盯紧服务「最后一公里」。",
    ],
    pitfall: "哲理题最忌全篇空洞背诵名人名言，必须落回到机关/基层具体工作场景。",
  },
  {
    id: "kg-q11", category: "综合分析", format: "结构化面试",
    examTag: "省考·干部作风", difficulty: "高频必练", timeLimitSec: 180,
    question: "近期多地设立「蜗牛奖」并开展「躺平式干部」专项整治，对此有人拍手称快，也有人担心会伤及基层干部自尊心。你怎么看？",
    intent: "考察对干部激励约束机制与容错纠错制度的深刻理解",
    keyPoints: ["严管厚爱", "能上能下", "容错纠错", "担当作为"],
    sampleOpening: "整治「躺平式干部」释放的是鲜明的实干导向，但要真正激发队伍活力，必须坚持严管与厚爱结合、约束与激励并重。",
    framework: [
      "肯定初衷：打破「干多干少一个样、多干多错不如不干」的潜规则，倒逼庸政懒政者动起来。",
      "审慎纠偏：警惕「一刀切」式贴标签，区分「不敢干、不会干」与「恶意推诿躺平」，防止误伤踏实干事的同志。",
      "长效机制：完善科学精准的差异化考核与能上能下机制；落实「三个区分开来」容错纠错，为敢闯敢干的干部撑腰鼓劲。",
    ],
    pitfall: "只谈惩罚不谈容错激励会显得格局单一，必须把「严管 + 厚爱」讲透。",
  },
  {
    id: "kg-q12", category: "综合分析", format: "结构化面试",
    examTag: "国考·海关/经管", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "一些城市推出「首违不罚」「轻微免罚」柔性执法清单，有人认为这优化了营商环境，也有人担心会削弱法律威慑力。你怎么看？",
    intent: "考察依法行政思维、法治温度与优化营商环境的平衡能力",
    keyPoints: ["柔性执法", "过罚相当", "营商环境", "底线红线"],
    sampleOpening: "「首违不罚」不是放松监管，而是把「处罚与教育相结合」的法治原则落到实处，让执法既有力度更有温度。",
    framework: [
      "阐明价值：减轻小微企业和个体工商户因无心之失带来的生存压力，变「以罚代管」为「合规引导」。",
      "守住边界：明确适用前提必须是「初次违法、危害后果轻微且及时改正」，涉及食品药品安全、安全生产等底线红线绝不姑息。",
      "规范落实：公开免罚清单与裁量基准防止权力寻租；建立「免罚+责令整改+回访核查」闭环，确保执法公信力。",
    ],
    pitfall: "严禁把柔性执法曲解成「可以通融讲人情」，必须强调依法依规、清单透明。",
  },

  // ==================== 2. 组织管理（6 题） ====================
  {
    id: "kg-q2", category: "组织管理", format: "结构化面试",
    examTag: "省考·综合管理", difficulty: "高频必练", timeLimitSec: 180,
    question: "领导安排你负责组织一次「高校毕业生反诈与就业权益保护」进校园宣讲活动，你会如何策划并确保实效？",
    intent: "考察计划组织协调能力、资源整合与落地闭环思维",
    keyPoints: ["精准调研", "场景互动", "部门联动", "长效转化"],
    sampleOpening: "要让大学生真正听进去、用得上，这场宣讲不能搞成枯燥念文件，而要围绕毕业生最高发的求职陷阱做沉浸式拆解。",
    framework: [
      "明确目标与调研：摸清大学生高发骗局（刷单、付费内推、培训贷），联合高校就业处与辖区民警共创内容。",
      "过程精准执行：采用「真实案例短视频 + 现场互动问答 + 维权清单扫码带走」替代枯燥念稿。",
      "长效复盘巩固：收集问卷反馈，将常见问题整理成推文在学院社群二次传播并形成活动总结报领导。",
    ],
    pitfall: "切忌套用「事前事中事后」模板化背诵，必须紧扣「大学生就业反诈」给出有画面感的细节。",
  },
  {
    id: "kg-q13", category: "组织管理", format: "结构化面试",
    examTag: "省考·基层治理", difficulty: "高频必练", timeLimitSec: 180,
    question: "辖区多个老旧小区拟推进加装电梯工程，但高低楼层居民分歧很大。领导让你开展一次前期专项调研，你怎么保证调研结果真实可用？",
    intent: "考察精准调研能力、代表性抽样与利益诉求梳理能力",
    keyPoints: ["分层抽样", "利益诉求", "实地勘测", "形成对策报告"],
    sampleOpening: "加装电梯的核心难点不在技术，而在低层采光噪音担忧与高层出行刚需的利益平衡，调研必须直击不同楼层的真实诉求。",
    framework: [
      "精准设计维度：围绕「出资分摊比例、低层采光/隐私补偿、后期维保费用、建筑结构可行性」设计分类问卷与访谈提纲。",
      "多元覆盖调研：按高/中/低楼层和老年住户分层入户走访，联合住建/规划技术人员实地勘测，并召开楼栋居民议事会听取反对意见。",
      "汇总转化应用：梳理高频争议点与可借鉴的周边成功小区补偿方案，形成带数据支撑的调研报告供领导决策。",
    ],
    pitfall: "不要只发线上问卷（很多独居老人不会填），必须强调入户走访和重点听取低层反对意见。",
  },
  {
    id: "kg-q14", category: "组织管理", format: "结构化面试",
    examTag: "国考·税务系统", difficulty: "高频必练", timeLimitSec: 180,
    question: "税务部门推出了针对小微企业的减税降费「免申即享」新政策，但不少企业主仍不知情或不敢申报。领导让你负责开展一次政策精准宣传，你会怎么做？",
    intent: "考察政策落地推广能力、目标群体画像与精准滴灌思维",
    keyPoints: ["画像推送", "算清红利账", "答疑专班", "效果追踪"],
    sampleOpening: "政策宣传最怕「大水漫灌」，小微企业主最关心的是「我符不符合条件、能省多少钱、怎么操作不踩雷」。",
    framework: [
      "精准画像摸排：依托税收大数据筛选符合条件但尚未享受红利的企业名单，按行业归类痛点。",
      "通俗分众宣讲：制作「1 分钟短视频 + 一图算清减免账」，线上通过电子税务局精准弹窗，线下联合工业园区和行业协会办专场答疑。",
      "跟进闭环服务：设立「政策体验师」回访机制，统计政策知晓率与实际享惠率，把企业卡点反馈给业务科室优化流程。",
    ],
    pitfall: "切忌只说「拉横幅、发传单」，要体现税务系统的「数据画像 + 精准滴灌」特色。",
  },
  {
    id: "kg-q15", category: "组织管理", format: "结构化面试",
    examTag: "选调生·乡村振兴", difficulty: "高频必练", timeLimitSec: 180,
    question: "你所在的乡镇农产品品质好但销路窄，领导决定举办一期「乡村电商助农直播培训班」，交由你牵头负责，你会怎么组织？",
    intent: "考察接地气的乡村组织执行力与产销衔接思维",
    keyPoints: ["选拔学员", "实操教学", "物流品控", "持续陪跑"],
    sampleOpening: "办乡村电商培训不能「上课听得热血沸腾、下课不知道怎么开播」，必须以「能出单、能持续」为验收标准。",
    framework: [
      "摸底选人定课：优先动员返乡青年、合作社骨干和种植大户报名；按本地特色农产品特点定制「短视频拍摄 + 直播话术 + 售后发货」实操课。",
      "实战演练赋能：邀请本地助农达人和电商平台讲师现场带教，直接在田间地头搭简易直播间实战模拟，解决农产品包装和冷链物流痛点。",
      "陪跑巩固实效：组建学员交流群持续答疑，对接县域电商公共服务中心提供流量扶持，定期复盘销售额并总结推广。",
    ],
    pitfall: "不要忽视物流、包装和品控环节，否则即使直播卖出去也会因差评砸了招牌。",
  },
  {
    id: "kg-q16", category: "组织管理", format: "结构化面试",
    examTag: "省考·应急管理", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "汛期将至，街道计划组织一次针对低洼小区和地下车库的「防汛应急实战演练」，由你负责筹备，如何确保演练不走过场？",
    intent: "考察安全底线思维、多方协同与实战化筹备能力",
    keyPoints: ["贴近实战", "分工明确", "盲演检验", "物资核查"],
    sampleOpening: "防汛演练最忌「按剧本摆拍」，必须针对低洼易涝点和老弱居民转移这两个最危险环节做真刀真枪的压力测试。",
    framework: [
      "排查隐患定方案：提前核查低洼小区排水口、抽水泵、沙袋挡水板等物资完好率，联合消防、物业、社区网格员明确预警、封控、转移职责。",
      "实战化模拟推演：设定「暴雨致地库倒灌 + 停电 + 独居老人被困」复合场景，检验抢险队响应速度、挡水板架设时间与居民避险路线引导。",
      "复盘补齐短板：演练后立刻召开复盘会，记录物资缺口与衔接卡点，限期整改并形成小区防汛应急明白卡发放到户。",
    ],
    pitfall: "演练本身也要注意参演人员和居民安全，提前做好告示防止引发周边群众恐慌。",
  },
  {
    id: "kg-q17", category: "组织管理", format: "结构化面试",
    examTag: "事业编·社区服务", difficulty: "高频必练", timeLimitSec: 180,
    question: "为解决双职工家庭暑假「看护难」，社区打算开办免费「暑期爱心托管班」，领导交给你负责，你会如何筹备并保障安全与质量？",
    intent: "考察民生实事落地能力、风险防控与资源整合能力",
    keyPoints: ["安全底线", "志愿资源", "分龄课程", "家社联动"],
    sampleOpening: "暑期托管班是双职工家庭的刚需，要把好事办好，必须把「孩子安全零事故」放在第一位，同时兼顾课程趣味性。",
    framework: [
      "摸排需求与场地核验：通过网格群统计适龄儿童人数与接送时间，优先保障困难家庭和双职工子女；对社区活动室做安全排查并购买意外险。",
      "整合师资与课程：招募返乡大学生志愿者、退休教师及辖区民警，开设「作业辅导 + 安全科普 + 兴趣手作」课程，杜绝变相学科补课。",
      "严密日常管理：实行实名接送签字、每日体温及点名台账制度，建家长微信群每日反馈动态，期满收集满意度优化下期。",
    ],
    pitfall: "安全责任（接送核验、消防、饮食/饮水、保险）和「不搞变相学科培训」是两大必答红线。",
  },

  // ==================== 3. 应急应变（6 题） ====================
  {
    id: "kg-q3", category: "应急应变", format: "结构化面试",
    examTag: "国考·综合管理", difficulty: "高频必练", timeLimitSec: 180,
    question: "你在政务窗口值班时，因系统升级突发卡顿导致排队群众情绪激动，有人掏出手机拍视频发抖音称「窗口故意拖延不办事」，你现场怎么办？",
    intent: "考察突发舆情与现场冲突的冷静控场与底线思维",
    keyPoints: ["稳控情绪", "公开透明", "应急分流", "舆情跟进"],
    sampleOpening: "面对群众拍视频质疑，第一原则是绝不争执、绝不抢手机，而是立刻公开故障原因并给出替代办事方案。",
    framework: [
      "第一时间稳控情绪：立刻起身诚恳致歉，主动说明系后台系统突发故障而非拖延，请拍视频群众先核实情况。",
      "启动应急分流：引导急办业务转至备用通道或先行人工登记收件、承诺「办结后免费邮寄/电话通知」，减少滞留。",
      "联动处置与复盘：同步联系技术科抢修并向科长汇报，必要时由宣传部门跟进说明；事后完善离线预案。",
    ],
    pitfall: "严禁强行抢夺群众手机或与群众争执，必须坚持「公开透明 + 解决实际办事诉求」原则。",
  },
  {
    id: "kg-q18", category: "应急应变", format: "结构化面试",
    examTag: "省考·基层应急", difficulty: "高频必练", timeLimitSec: 180,
    question: "你正在社区组织老年人免费体检活动，现场排队人很多，突然有一位老人晕倒在地，周围群众围观议论纷纷导致秩序混乱，你怎么办？",
    intent: "考察生命至上原则、现场分工调度与情绪安抚能力",
    keyPoints: ["生命至上", "专业施救", "疏散围观", "恢复秩序"],
    sampleOpening: "人命关天，当务之急是立刻请现场医护施救并拨打 120，同时迅速疏散围观人群保证空气流通。",
    framework: [
      "紧急救助：第一时间呼喊现场体检医生上前评估急救，同步拨打 120 急救电话，通过体检登记表快速联系老人家属。",
      "稳控现场：安排同事拉起临时隔离带疏散围观群众，提醒大家不要盲目搬动老人，并解释现场已有专业医护处置，消除恐慌。",
      "善后优化：派专人陪同老人就医并向领导汇报；检查现场是否因空腹时间过长或通风不良导致，立即增设座椅、温糖水并优化叫号分流。",
    ],
    pitfall: "严禁非专业人员盲目挪动或喂水给昏迷老人，必须第一时间交给现场医生和 120。",
  },
  {
    id: "kg-q19", category: "应急应变", format: "结构化面试",
    examTag: "国考·机关事务", difficulty: "高频必练", timeLimitSec: 180,
    question: "你负责筹备一场重要的招商推介会，开场前 10 分钟大屏投影突然黑屏无法显示宣传片和 PPT，参会企业代表已陆续入座，你怎么办？",
    intent: "考察高压下的快速止损、备用方案切换与临场协调能力",
    keyPoints: ["排查抢修", "流程微调", "替代展示", "汇报保障"],
    sampleOpening: "距离开场只剩 10 分钟，必须双线并行：一边让技术员紧急排障，一边立刻启动无大屏备份流程确保会议准时开场。",
    framework: [
      "快速排障：立即通知会场技术人员检查信号线、切换备用主机或备用接口，评估 5 分钟内能否恢复。",
      "灵活微调议程：迅速向主持人和分管领导简要汇报，提议将原定先放宣传片的环节后移，先由领导致欢迎辞或进行纸质招商手册解读争取抢修时间。",
      "兜底与复盘：同步将电子版推介资料生成二维码发至嘉宾群，确保信息传递不断档；会后复盘设备联调规范。",
    ],
    pitfall: "不能干等技术员修好而让全场嘉宾冷场干坐，要立刻拿出流程微调和电子资料兜底方案。",
  },
  {
    id: "kg-q20", category: "应急应变", format: "结构化面试",
    examTag: "省考·舆情处置", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "辖区微信群里突然疯传「本地自来水厂管道泄漏导致水质严重污染」的聊天截图，超市出现居民抢购矿泉水现象，你是街道值班干部，怎么处理？",
    intent: "考察突发公共事件核实、权威辟谣与稳价保供处置能力",
    keyPoints: ["快速核实", "权威发声", "稳供稳心", "依法溯源"],
    sampleOpening: "面对涉水谣言引发的抢购潮，绝不能在未核实前盲目辟谣，必须「快速核查真相 + 权威透明发声」同步推进。",
    framework: [
      "第一时间核查上报：立刻联系区水务局、自来水公司及环保监测部门核实管网与水质检测真实情况，并同步报告街道主要领导。",
      "权威及时发声：若确认系谣言，立刻联动官方公众号、社区网格群发布水质检测报告和官方辟谣通报（若确有局部故障则如实公布停水范围与供水车点位）。",
      "稳控秩序与溯源：安排网格员到超市和小区现场劝导，配合市场监管部门严查趁机哄抬物价，配合公安网安部门依法查处造谣源头。",
    ],
    pitfall: "切忌未向专业部门核实就直接发声明称「肯定是假的」，如果真有泄漏会造成严重信任危机。",
  },
  {
    id: "kg-q21", category: "应急应变", format: "结构化面试",
    examTag: "省考·市场监管", difficulty: "高频必练", timeLimitSec: 180,
    question: "节前农贸市场突然有十几名群众聚集在管理办公室门口，情绪激动地反映有商户缺斤短两且态度恶劣，要求立即严惩，你作为现场工作人员怎么办？",
    intent: "考察群体性投诉控场、依法取证与及时回应诉求的能力",
    keyPoints: ["安抚隔离", "推选代表", "现场核查", "公开结果"],
    sampleOpening: "节前缺斤短两直接触碰群众切身利益，现场要先稳住聚集人群、防止冲突升级，再用现场复称和依法处理给群众一个交代。",
    framework: [
      "稳控局面：主动迎上前表明身份、诚恳表态「一定依法核查到底」，引导大家到宽敞接待区并请推选 2–3 名代表详细说明情况，避免堵塞通道。",
      "现场固定证据：立即携标准砝码和公平秤前往涉事摊位核查，调取市场监控，对确有使用「鬼秤」行为的当场封存计量器具并依法立案。",
      "公开反馈与举一反三：当场责令涉事商户退一赔三并向群众通报处理进展；随即开展全市场计量器具拉网抽查，在入口增设醒目公平秤。",
    ],
    pitfall: "切忌偏袒市场商户或敷衍「登记完回去等通知」，必须给出当场核查的实质动作。",
  },
  {
    id: "kg-q22", category: "应急应变", format: "结构化面试",
    examTag: "国考·铁路公安/交通", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "突发强暴雨导致辖区下穿立交桥严重积水，多辆私家车熄火被困、后方车流严重拥堵，你第一时间赶到现场，如何开展处置？",
    intent: "考察险情优先级判断、多部门联动与现场交通管控能力",
    keyPoints: ["救人第一", "断路封控", "联动排涝", "引导绕行"],
    sampleOpening: "积水路段最危险的是水深不明和车内人员被困，处置必须严格遵循「先救人、再封路、后排涝疏导」的顺序。",
    framework: [
      "优先转移被困人员：立即查看熄火车辆内是否有老人、儿童等受困人员，配合消防/救援人员破窗或搀扶转移至高处安全地带。",
      "迅速封控防次生灾害：在积水路段上游足够距离设置警示锥和绕行标志，严防后续车辆盲目涉水进入加重拥堵或引发触电风险。",
      "多方联动与信息发布：同步呼叫市政排涝车、交警拖车和电力部门排查漏电隐患，联动交通广播和导航平台发布绕行提示，待水位安全后有序放行。",
    ],
    pitfall: "不要先想着拖车通车而忽略车内人员安全与漏电隐患。",
  },

  // ==================== 4. 人际沟通（5 题） ====================
  {
    id: "kg-q4", category: "人际沟通", format: "结构化面试",
    examTag: "国考·综合管理", difficulty: "高频必练", timeLimitSec: 180,
    question: "你是新入职公务员，负责起草一份重要调研报告，同事老王交来的数据存在明显错漏且态度敷衍说「差不多就行，以前都这样」，你怎么办？",
    intent: "考察原则性与灵活性的平衡、团队协作情商",
    keyPoints: ["尊重前辈", "坚守底线", "主动补位", "私下沟通"],
    sampleOpening: "老王经验丰富，但重要调研报告的数据真实性是底线，这件事既要守住质量红线，也要给老同事留足面子。",
    framework: [
      "保持尊重与冷静：理解老同志工作繁忙或经验惯性，不在公开场合指责令其难堪，但坚守数据真实底线。",
      "主动补位沟通：先自行核对出具体存疑数据与正确口径，私下诚恳向老王请教历史背景，委婉说明新汇报标准。",
      "协同完善并总结：共同补齐准确数据按时提交，既保住报告质量又维护好同事关系。",
    ],
    pitfall: "切忌直接打小报告向领导告状，也不能无原则妥协交上去一份错误报告。",
  },
  {
    id: "kg-q23", category: "人际沟通", format: "结构化面试",
    examTag: "省考·机关协同", difficulty: "高频必练", timeLimitSec: 180,
    question: "领导安排你牵头一项需要 A、B 两个兄弟科室配合的专项工作，但两个科室都以「人手紧张、不属于核心职责」为由互相推诿，进度严重滞后，你怎么办？",
    intent: "考察跨部门沟通协调能力、换位思考与推动工作的韧性",
    keyPoints: ["主动担当", "拆解减负", "明确边界", "适时请示"],
    sampleOpening: "跨部门推诿往往源于职责边界不清或担心工作量过大，作为牵头人，我不能跟着抱怨，而要主动把任务拆细、把共赢点讲清。",
    framework: [
      "反思并梳理方案：先检查自己发出的配合清单是否过于笼统，主动把能由本科室承担的汇总、文字工作揽下来，只向 A、B 科室提最精准的核心协作需求。",
      "逐一诚恳沟通：分别找两科室对接人面对面交流，理解对方近期工作压力，说明该专项的时限要求以及完成后对各科室考核的共同益处。",
      "协同推进与请示：约定清晰的时间节点和接口人；若经充分沟通仍存在体制性职责交叉卡点，整理好客观方案请示分管领导统筹定调。",
    ],
    pitfall: "切忌一开始就拿领导压人，也不能把所有跨部门专业工作全硬揽到自己头上导致质量失控。",
  },
  {
    id: "kg-q24", category: "人际沟通", format: "结构化面试",
    examTag: "国考·税务系统", difficulty: "高频必练", timeLimitSec: 180,
    question: "科室例会上，领导因一份报错的材料当众严厉批评了你，但实际上那份材料是另一位同事临时修改后未经你复核直接提交的。此时你怎么办？",
    intent: "考察抗压格局、大局意识与恰当的沟通时机选择",
    keyPoints: ["先稳大局", "坦诚担责", "会后沟通", "完善流程"],
    sampleOpening: "在例会现场当众辩解或甩锅给同事，只会让会议跑偏、激化矛盾；正确的做法是先认领把关不严的责任、保住大局，会后再客观还原情况。",
    framework: [
      "会中顾全大局：保持冷静虚心接受批评，表态立刻核对修正错误材料，绝不当众顶撞领导或指责同事。",
      "立刻补救纠错：会后第一时间找那位同事一起核对修改原因，火速补交准确版本，把工作损失降到最低。",
      "会后理性沟通：找合适时机私下向领导客观说明材料流转过程，同时检讨自身未做好最终复核的疏漏，并和同事约定好今后定稿双人确认流程。",
    ],
    pitfall: "切忌当众反驳「不是我改的」，也不要事后闷在心里产生怨气而不优化协作流程。",
  },
  {
    id: "kg-q25", category: "人际沟通", format: "结构化面试",
    examTag: "事业编·团队协作", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "你和同批入职的小李共同完成了一项创新工作，但在向领导汇报时，小李几乎把核心功劳都归到了自己身上，完全没提你的贡献，你心里很不舒服，怎么办？",
    intent: "考察阳光心态、职场边界感与建设性沟通能力",
    keyPoints: ["调整心态", "看重成长", "坦诚交流", "留痕展示"],
    sampleOpening: "付出被忽略心里有落差很正常，但这件事不能演变成同事间的内耗，既要保持格局，也要学会用专业方式让自己的工作被看见。",
    framework: [
      "冷静调适情绪：不因一次汇报就当场拆台或背后议论小李，先肯定项目成功落地本身就是对团队的认可。",
      "坦诚私下沟通：选轻松时机和小李复盘这次合作，肯定他汇报的亮点，同时温和表达希望今后汇报前能一起对一下分工展示，让双方优势都被看到。",
      "优化工作方式：日常重要节点通过书面简报、工作群同步进展，既提升协作透明度，也自然呈现各自的专业贡献。",
    ],
    pitfall: "既不要做忍气吞声的「老好人」，也不要立刻在领导面前争功告状。",
  },
  {
    id: "kg-q26", category: "人际沟通", format: "结构化面试",
    examTag: "选调生·群众工作", difficulty: "高频必练", timeLimitSec: 180,
    question: "驻村期间，你提出引进新品种果树助农增收的计划，但村支书和几位老党员认为「风险太大、折腾不起」，明确表示不支持，你怎么办？",
    intent: "考察基层尊重规律、虚心求教与科学示范推广的工作方法",
    keyPoints: ["尊重经验", "调研风险", "小规模试点", "利益保障"],
    sampleOpening: "村支书和老党员熟悉村情民意，他们的顾虑不是故意刁难，而是替乡亲们守住「输不起」的底线，我必须先虚心听懂他们的担忧。",
    framework: [
      "虚心请教找症结：主动上门向村支书和老党员请教当地土壤气候、往年试种失败教训以及村民对投入成本的真实顾虑。",
      "科学论证降风险：联系县农技站专家实地测土评估，核算种苗补贴、农险保障和保底收购渠道，用翔实数据打消顾虑。",
      "先试后推赢信任：不搞全村「一刀切」，先由村集体或愿意尝鲜的种植能手拿少量试验田试种，见效后再带动全村推广。",
    ],
    pitfall: "选调生最忌带着「高学历救世主」心态强推方案，必须尊重基层干部和农民的实践经验。",
  },

  // ==================== 5. 情景模拟（4 题） ====================
  {
    id: "kg-q27", category: "情景模拟", format: "结构化面试",
    examTag: "省考·综合执法", difficulty: "高频必练", timeLimitSec: 180,
    question: "【情景模拟】一位在学校门口占道摆摊卖早点的阿姨情绪激动地说：「家里困难就靠这摊子养活，你们城管就知道欺负穷人！」请你现场劝说她，把考官当成这位阿姨。",
    intent: "考察文明执法温度、共情沟通与疏堵结合的实际解决能力",
    keyPoints: ["共情安抚", "讲清安全隐患", "提供合法疏导点", "主动帮扶"],
    sampleOpening: "阿姨，您先别着急，也先歇口气！大清早起来出摊这么辛苦，我知道您都是为了家里生计，我们真不是来为难您的。",
    framework: [
      "共情降温：肯定阿姨起早贪黑养家的不易，递纸巾/帮她稳住摊车，立刻化解对立情绪。",
      "讲透道理：指出现在正值上学早高峰，校门口占道容易造成车辆刮擦，万一碰着孩子或您的热锅谁都担待不起。",
      "给出路帮扶：告知前方 200 米社区专门划了早市便民疏导点，摊位费减免且人流量一样大；现场帮她一起推车过去，并帮她对接社区咨询困难家庭帮扶政策。",
    ],
    pitfall: "必须全程第一人称现场对话，语气真诚恳切，切忌生硬背诵法条或只驱赶不给生路。",
  },
  {
    id: "kg-q28", category: "情景模拟", format: "结构化面试",
    examTag: "国考·税务系统", difficulty: "高频必练", timeLimitSec: 180,
    question: "【情景模拟】一位小餐馆老板怒气冲冲地来到办税大厅说：「听说国家又减税了，怎么我这季度还要交钱？你们是不是政策没落实到位！」请你现场向他解释并安抚，把考官当成餐馆老板。",
    intent: "考察一线窗口服务耐心、专业政策通俗解读与核查解决能力",
    keyPoints: ["微笑迎候", "现场查账", "通俗讲清政策", "后续辅导"],
    sampleOpening: "老板您好，您先别上火，快请坐！经营餐馆本来就不容易，您对税费有疑问直接来问我们特别好，咱们这就把账单调出来一项一项帮您核对清楚。",
    framework: [
      "接住情绪：肯定老板诚信经营和及时来核实的态度，递上温水请其坐下，消除对抗感。",
      "核对讲清口径：假设调取申报记录后，用大白话讲清增值税免税额度（如月销售额 10 万/季 30 万以下免征）与开具专票/其他附加税的区别，不飙晦涩法条。",
      "帮办与防漏：若确实有可享受未勾选的优惠立刻现场协助更正退抵；留下网格员联系方式，邀请加入政策辅导群避免下次踩坑。",
    ],
    pitfall: "切忌居高临下地说「是你自己政策没看懂」，要把专业税收条款翻译成老板听得懂的账本语言。",
  },
  {
    id: "kg-q29", category: "情景模拟", format: "结构化面试",
    examTag: "选调生·乡村工作", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "【情景模拟】村里修建通村公路需占用张大爷家一小块菜地，补偿标准全村统一，但张大爷堵在施工队前说「不加倍补偿就不让修」。请你现场劝说张大爷。",
    intent: "考察基层群众工作技巧、情感连接与原则底线坚守",
    keyPoints: ["拉家常破冰", "算长远收益账", "守统一标准底线", "帮解决实际困难"],
    sampleOpening: "张大爷，天这么热您快到树荫下歇歇，别站机器跟前多危险！这块菜地您种了这么多年，眼看着要动土换谁都心疼。",
    framework: [
      "情感认同：肯定张大爷辛勤种菜的不易，绝不指责其「阻挠施工、思想落后」。",
      "守底线算大账：诚恳说明补偿标准是全村公开统一、谁也不能私下开口子；帮他算清路修通后农产品外运、看病就医和儿孙回家都方便的长远账。",
      "务实解难题：针对张大爷「以后吃菜不方便」的实际顾虑，提出协调村里边角空闲地给他种菜、并帮他按时足额落实青苗补偿款。",
    ],
    pitfall: "严禁私下许诺「给您多批点钱」破坏公平原则，要靠情感认同 + 解决替代需求破局。",
  },
  {
    id: "kg-q30", category: "情景模拟", format: "结构化面试",
    examTag: "事业编·社区工作", difficulty: "高频必练", timeLimitSec: 180,
    question: "【情景模拟】社区推广居家适老化改造补贴项目，但独居的李奶奶坚决拒绝上门改造，说「我身子骨硬朗得很，花钱折腾干啥，万一是骗子呢」。请你上门劝说李奶奶。",
    intent: "考察面向老年群体的沟通亲和力、消除防备心与贴心服务意识",
    keyPoints: ["亮明身份", "打消防骗顾虑", "说明零负担实惠", "尊重意愿"],
    sampleOpening: "李奶奶，我是社区小王呀，上次重阳节还来给您送过慰问品，您瞧这是我的社区工作证！您防骗意识这么强特别好，咱们今天就纯聊聊天，绝不让您花冤枉钱。",
    framework: [
      "亮证赢信任：主动出示工作证、拉近邻里熟人关系，夸赞奶奶反诈意识强，甚至提出当场给奶奶子女打视频电话一起核实。",
      "讲清实惠与便捷：说明政府补贴后安装卫生间扶手、防滑垫基本不用自己掏钱，且半天就能装完不拆墙不折腾。",
      "尊重选择留后手：请奶奶去看看隔壁已改造老邻居的效果，若今天还没想好绝不强求，留好社区座机和自己手机号随时上门。",
    ],
    pitfall: "切忌说「您年纪大了万一摔倒怎么办」触碰老人忌讳，要多说「让您住得更舒心省力」。",
  },

  // ==================== 6. 自我认知（4 题） ====================
  {
    id: "kg-q5", category: "自我认知", format: "结构化面试",
    examTag: "国考·信息/综合岗", difficulty: "高频必练", timeLimitSec: 180,
    question: "你是计算机/工科专业背景，互联网企业起薪更高，为什么选择报考公务员（或基层选调生）？如果入职后发现工作琐碎枯燥怎么办？",
    intent: "考察报考动机真诚度、岗位匹配度与抗压稳定性",
    keyPoints: ["价值选择", "专业赋能", "脚踏实地", "长期主义"],
    sampleOpening: "互联网高薪确实有吸引力，但在实践经历中我越来越清楚，相比商业产品迭代，我更看重用技术能力解决公共治理里的真实痛点。",
    framework: [
      "真诚回应动机：结合个人实习/实践经历，强调希望将数字化/专业能力转化为服务公共治理的长期社会价值。",
      "拆解专业赋能：说明技术思维（流程拆解、数据分析、效率工具）正是当下智慧政务与基层减负急需的能力。",
      "直面琐碎心态：基层工作千头万绪，把每一件小事做扎实就是服务群众的切口，同时善于用信息化方法提效。",
    ],
    pitfall: "切忌说「为了稳定/躺平/听父母的话」，也不要假大空喊口号，要结合自身真实经历。",
  },
  {
    id: "kg-q31", category: "自我认知", format: "结构化面试",
    examTag: "省考·通用岗", difficulty: "高频必练", timeLimitSec: 180,
    question: "请你用三个关键词概括自己的优势，并坦诚说一个你目前最大的不足，以及你将如何在未来岗位中克服它？",
    intent: "考察自我认知清晰度、岗位匹配度与反思成长能力",
    keyPoints: ["优势有例证", "不足要真实", "改进有抓手", "紧扣岗位"],
    sampleOpening: "如果用三个词概括自己，我会选「务实执行、数据敏感、耐心共情」，而我目前最需要持续打磨的短板是基层政策实务经验还不够深厚。",
    framework: [
      "优势落地举证：每个优势词用 1 句真实学习/实习/志愿经历佐证，避免堆砌空洞形容词。",
      "真诚谈不足：挑选「非致命但真实可改进」的短板（如基层实务经验不足、面对突发复杂场面还需历练），绝不抖机灵说「我最大的缺点是太追求完美」。",
      "改进闭环：给出具体行动——入职后主动向业务骨干请教、建立政策与错题笔记本、在一线窗口和调研中加速补齐短板。",
    ],
    pitfall: "严禁把「强迫症/太拼命/太老实」这种伪缺点拿来敷衍考官，会被直接扣真诚度分。",
  },
  {
    id: "kg-q32", category: "自我认知", format: "结构化面试",
    examTag: "选调生·基层岗", difficulty: "高频必练", timeLimitSec: 180,
    question: "如果被录用后分配到偏远乡镇基层，条件艰苦、离家较远，且周围同龄人很少，你会不会产生心理落差甚至萌生离职想法？",
    intent: "考察吃苦耐劳精神、基层扎根意愿与情绪自我调节能力",
    keyPoints: ["早有心理预期", "基层是练兵场", "融入群众", "干出成绩"],
    sampleOpening: "在填报志愿时我就对基层条件做过充分了解，心理落差或许在所难免，但我更把偏远乡镇看作年轻干部最难得的「成长练兵场」。",
    framework: [
      "直面现实不唱高调：坦承刚到陌生偏远环境会面临生活不便和孤独感，但报考前已与家人充分沟通并做好思想准备。",
      "主动融入破局：把精力投入到走村入户、学方言、摸村情中，在帮乡亲解决实际问题中找到成就感和归属感。",
      "长期扎根定力：利用业余时间持续学习业务和强身健体，用实打实的基层历练证明自己的选择，绝不半途而废。",
    ],
    pitfall: "不要假装「一点落差都不会有」，诚恳承认困难并展示扎根的理性准备反而更可信。",
  },
  {
    id: "kg-q33", category: "自我认知", format: "结构化面试",
    examTag: "国考·通用岗", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "请分享一次你经历过的重大挫折或失败，当时你是怎么走出来的？这件事对你今后从事公职工作有什么启发？",
    intent: "考察逆商抗压能力、复盘反思习惯与成熟度",
    keyPoints: ["真实挫折", "具体行动", "复盘收获", "迁移到公职"],
    sampleOpening: "我印象最深的一次挫折是在大学牵头一项团队项目时，因前期需求沟通不充分导致中期返工，差点错过截止节点。",
    framework: [
      "简述真实事件：用 30 秒讲清背景与挫折本身（切忌选涉及诚信/违纪的负面事件）。",
      "聚焦破局动作：重点讲述自己如何稳住心态、重新拆解问题、联动队友加班补救并最终挽回局面的过程。",
      "提炼岗位启发：落脚到公职工作中「事前充分调研、过程留有冗余、遇事不逃避先担责」的职业素养。",
    ],
    pitfall: "不要把 80% 时间花在诉苦抱怨外部环境，重点必须放在「你做了什么改变 + 你学到了什么」。",
  },

  // ==================== 7. 无领导小组讨论（3 题） ====================
  {
    id: "kg-q34", category: "无领导小组", format: "无领导小组",
    examTag: "国考/省考·无领导", difficulty: "高频必练", timeLimitSec: 180,
    question: "【无领导·多项选择】某老旧社区获得一笔有限的民生微实事专项经费，现提出 6 项改造方案：①加装公共充电桩 ②改造无障碍坡道 ③新建智慧图书角 ④增设高空抛物监控 ⑤翻新儿童游乐区 ⑥建立社区老年助餐点。请从中选出最优先落地的 2 项并说明理由。",
    intent: "考察资源约束下的价值排序标准、民生轻重缓急判断与团队共识达成",
    keyPoints: ["安全底线优先", "刚需覆盖面广", "分类标准先行", "兼顾长效"],
    sampleOpening: "面对有限经费，我建议小组先确立「安全底线 > 高频民生刚需 > 锦上添花」的排序原则，据此我优先推荐①加装公共充电桩和⑥老年助餐点（或④高空抛物监控）。",
    framework: [
      "先立标准再选项目：提出「生命安全红线、受众覆盖面、解决迫切度、资金可持续性」四维评判标准，立刻掌握讨论框架。",
      "论证核心选项：充电桩/高空监控直击老旧小区消防与安全痛点；老年助餐点/无障碍坡道直击老龄化高频刚需。",
      "兼顾其余需求：对未入选项目提出替代方案（如智慧图书角引入社会公益捐赠、儿童区纳入下年度预算），方便说服不同观点队友。",
    ],
    pitfall: "无领导最忌一上来只报序号不讲标准，或者死磕自己选项拒绝妥协导致小组无法达成一致。",
  },
  {
    id: "kg-q35", category: "无领导小组", format: "无领导小组",
    examTag: "省考·基层减负无领导", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "【无领导·排序题】为切实破解基层负担过重问题，现拟定 5 项举措：A.清理整合政务 APP 与工作群 B.建立乡镇履职事项清单 C.大幅压减督查检查考核频次 D.打通部门数据壁垒实现一表通用 E.充实基层编制与一线激励。请按重要性与落地紧迫度从高到低排序。",
    intent: "考察系统治理思维、治标与治本的辩证逻辑与说服力",
    keyPoints: ["治本固权责", "减负抓源头", "技术赋能", "长期激励"],
    sampleOpening: "基层减负必须「先明权责划边界、再砍考核减留痕、后靠数据和编制长效巩固」，因此我建议按「制度治本 → 立即止血 → 长效赋能」的逻辑排序。",
    framework: [
      "构建逻辑链条：B（明确履职清单）是从源头划清权责边界的治本之策，排第一；C（压减督查考核）直击层层加码指挥棒，排第二。",
      "衔接技术与实操：A（清理 APP/工作群）立竿见影、D（数据打通一表通用）解决重复填表，二者紧随其后；E（编制与激励）受财政编制周期约束，作为长期保障。",
      "讨论引导技巧：若队友把 A 排第一，可顺势区分「短期见效（A）」与「源头治本（B）」，快速促成小组统一标准。",
    ],
    pitfall: "排序题必须有自洽的主线逻辑（如源头→过程→保障），切忌每个选项孤立说一堆好话。",
  },
  {
    id: "kg-q36", category: "无领导小组", format: "无领导小组",
    examTag: "选调生/国企·资源分配", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "【无领导·开放方案】某县希望在 3 年内吸引并留住 500 名高校毕业生返乡就业创业，预算有限。请围绕「引才、育才、留才」三个环节，讨论并形成一套可落地的县域青年人才方案。",
    intent: "考察结构化方案设计能力、换位思考青年痛点与团队协同产出能力",
    keyPoints: ["产业岗位是核心", "安居生活配套", "成长晋升通道", "闭环分工"],
    sampleOpening: "年轻人回不回乡、留不留得住，补贴只是敲门砖，核心还是「有对口发展的产业岗位 + 住得舒心的生活配套 + 看得见的成长空间」。",
    framework: [
      "引才精准对接：梳理本地特色产业（电商、文旅、现代农业、装备制造）岗位清单，联合高校开展「暑期返乡实习 + 定向招引」。",
      "育才搭建平台：设立县域青年创业孵化基地，提供免费工位、导师陪跑、低息贴息贷款和容错扶持。",
      "留才暖心保障：提供人才公寓/租房补贴、解决子女教育与婚恋交友痛点，把优秀返乡青年纳入村社后备力量与荣誉表彰体系。",
    ],
    pitfall: "开放式方案题最容易天马行空变成喊口号，讨论中必须主动揽下「时间节点 + 预算分配 + 验收指标」的落地补全角色。",
  },
  // ==================== 扩充精选真题（第 37~60 题：紧扣 2025-2026 国省考热点） ====================
  {
    id: "kg-q37", category: "综合分析", format: "结构化面试",
    examTag: "国考·AI 政务治理", difficulty: "高频必练", timeLimitSec: 180,
    question: "近期多地政务服务中心上线了「AI 政务大模型数字人」辅助审批与政策答疑，群众点赞办事快了，也有人担心「算法出错谁负责、数据隐私谁来守」。对此你怎么看？",
    intent: "考察对「人工智能+政务」的辩证研判、数据安全底线思维与权责边界意识",
    keyPoints: ["赋能提效", "责任兜底", "人机协同", "数据脱敏"],
    sampleOpening: "AI 进政务大厅，是大势所趋的「效率革命」，但政务服务的本质是公权力运行，必须守牢「AI 辅助提效、人工终审担责、数据最小化脱敏」三条红线。",
    framework: [
      "肯定正向价值：AI 可 7×24 小时解答高频政策、自动预审材料清单，显著压缩基层窗口重复机械劳动。",
      "直面风险隐忧：大模型存在「幻觉误答」风险，一旦涉及补贴资格、执法依据若无人复核将损害公信力；公民敏感信息上云亦需防泄漏。",
      "提出治理对策：划定 AI 辅助与人工终审权责清单；优先部署私有化/政务专网模型并全程留痕审计；保留人工兜底窗口与纠错申诉通道。",
    ],
    pitfall: "切忌盲目吹捧 AI 全能或因噎废食排斥新技术，核心落点必须是「技术向善 + 人工兜底 + 权责清晰」。",
  },
  {
    id: "kg-q38", category: "综合分析", format: "结构化面试",
    examTag: "省考·银发经济与养老", difficulty: "高频必练", timeLimitSec: 180,
    question: "社区老年食堂开办初期十分红火，但不少地方半年后出现「年轻人抢着来吃、老年人嫌菜品单一、运营商持续亏损」的困境。你怎么看待这一现象？",
    intent: "考察民生项目可持续运营思维与公共服务精准供给能力",
    keyPoints: ["公益属性与市场机制", "差异化定价", "长效造血", "助餐全覆盖"],
    sampleOpening: "社区食堂能吸引年轻人，恰恰说明饭菜干净实惠，问题不在「年轻人来吃」，而在于没有处理好「公益普惠」与「市场造血」的平衡。",
    framework: [
      "辩证看待现象：年轻人就餐扩大了客流与营业额，客观上分摊了房租人工成本，不能简单「一刀切禁止」。",
      "深挖亏损与不满根源：补贴方式单一（重建设轻运营）、适老低糖低盐菜品不足、错峰机制缺失导致高峰拥挤。",
      "开出破局良方：推行「老人刷卡享补贴、青年市场价付费」的阶梯定价与错峰就餐；引入国企/连锁餐饮降本增效，叠加配餐上门服务覆盖失能老人。",
    ],
    pitfall: "不要把老年人和年轻人对立起来，高分回答应看到「全龄友好共享食堂」反哺助老运营的系统思路。",
  },
  {
    id: "kg-q39", category: "综合分析", format: "结构化面试",
    examTag: "国考·新就业形态保障", difficulty: "高频必练", timeLimitSec: 180,
    question: "外卖骑手、网约车司机等新就业群体人数突破数千万，但「算法困在系统里」、职业伤害保障不足、休息难饮水难仍较突出。谈谈你的看法。",
    intent: "考察民生关怀温度、平台经济规范治理与多方共治视角",
    keyPoints: ["算法向善", "职业伤害险", "暖新驿站", "党建引领"],
    sampleOpening: "新就业群体是城市运转的「毛细血管」，既要靠算法调度释放数字经济活力，更要靠制度托底让劳动者体面奔跑、有尊严地融入城市。",
    framework: [
      "点明群体价值：快递外卖撑起了便捷生活与就业蓄水池，关爱新就业群体就是守护城市烟火气。",
      "剖析症结所在：平台「最严算法」将效率压力单向传导给骑手；传统劳动关系认定门槛高导致工伤维权难。",
      "给出协同方案：推动平台优化配送时长与异常天气免责算法；扩大新就业形态职业伤害保障试点；整合党群服务中心建好「暖新驿站」解决饮水充电休憩刚需。",
    ],
    pitfall: "不要空泛指责资本逐利，要紧扣「政府监管划线 + 平台算法向善 + 工会社区托底」的治理格局。",
  },
  {
    id: "kg-q40", category: "综合分析", format: "结构化面试",
    examTag: "省考·基层小马拉大车", difficulty: "高频必练", timeLimitSec: 180,
    question: "基层普遍反映存在「小马拉大车」现象：上级部门动辄下放审批和执法事项，却不配套编制、经费与专业人员，导致基层接不住、管不好。你怎么看？",
    intent: "考察体制机制理解深度与基层治理现代化思维",
    keyPoints: ["权责一致", "履职清单", "资源下沉", "精准赋权"],
    sampleOpening: "「小马拉大车」的病根在于权责错配——把责任甩给基层、把资源留在上级，破局关键是「明晰清单减重、资源下沉壮马」。",
    framework: [
      "直击现实痛点：无条件属地管理让基层疲于应付专业性强的执法与安全检查，既降低执法质量又挫伤干部积极性。",
      "深挖体制根源：条块分割导致部分职能部门以「重心下移」之名行「转嫁责任」之实，缺乏接放权动态评估。",
      "提出治本之策：严格落实乡镇（街道）履职事项清单，清单之外不得随意摊派；对确需下放的事项同步下沉编制、经费与法制培训，接不住的坚决收回上级。",
    ],
    pitfall: "紧扣中央「破解基层治理小马拉大车突出问题」政策主线，体现对基层实情的真切理解。",
  },
  {
    id: "kg-q41", category: "综合分析", format: "结构化面试",
    examTag: "国考·低空经济与新赛道", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "今年各地竞相布局「低空经济」，无人机物流、空中游览、农林植保热度很高，但部分地区缺乏产业基础也盲目上马产业园。对此你怎么看？",
    intent: "考察高质量发展观、因地制宜发展新质生产力的政策领悟力",
    keyPoints: ["战略新兴产业", "防止一哄而上", "场景牵引", "安全监管"],
    sampleOpening: "低空经济是撬动未来万亿市场的「新蓝海」，但培育新质生产力切忌「照抄作业、一哄而上」，必须以真实应用场景和安全底座为前提量体裁衣。",
    framework: [
      "肯定产业潜力：低空经济串联高端制造、通航运营与文旅物流，是拓展立体经济空间的新引擎。",
      "警示盲目跟风风险：脱离本地产业链和空域需求大建空壳园区，易造成财政浪费和同质化内卷。",
      "提出科学路径：坚持分类指导——制造强市主攻飞控电池整机，农业文旅大县先聚焦植保、应急救援和景区观光等刚需场景，同时完善低空空域协同管理与安全标准。",
    ],
    pitfall: "不要停留在概念解释，要拿「因地制宜、先立后破、场景驱动」把经济治理思维亮出来。",
  },
  {
    id: "kg-q42", category: "综合分析", format: "结构化面试",
    examTag: "省考·直播助农与品控", difficulty: "高频必练", timeLimitSec: 180,
    question: "不少基层干部化身「助农主播」推销当地农特产品，短期销量暴涨，但随后出现「品控不稳、发货慢、以次充好」引发退货潮。你怎么看？",
    intent: "考察乡村振兴产业思维与政府角色边界意识",
    keyPoints: ["流量与品质", "供应链建设", "政府引导不包办", "区域公用品牌"],
    sampleOpening: "干部带货带来的是「破圈流量」，但能留住复购的永远是「过硬品质和稳定供应链」——助农不能止步于直播间吆喝，更要补齐背后标准化短板。",
    framework: [
      "肯定干部担当：干部站台降低了农产品信任成本，打破了酒香也怕巷子深的困局。",
      "分析翻车原因：小散农户缺乏分级分选、冷链仓储和售后标准，流量洪峰瞬间击穿脆弱供应链。",
      "构建长效机制：建立「分级质检 + 溯源码 + 统一冷链」标准体系；政府从「亲自卖货」逐步转向「建标准、育本土新农人主播、强市场监管」。",
    ],
    pitfall: "要区分政府「搭台定规矩」与市场「专业做运营」的边界，避免建议干部长期专职当网红。",
  },
  {
    id: "kg-q43", category: "综合分析", format: "结构化面试",
    examTag: "国考·医保基金安全", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "国家医保局依托大数据筛查出多起「空刷医保卡、倒卖回流药」骗保案，引发社会高度关注。请谈谈如何守好老百姓的「看病钱」「救命钱」。",
    intent: "考察法治监管思维、大数据治理应用与民生底线意识",
    keyPoints: ["零容忍执法", "药品追溯码", "智能监控", "社会共治"],
    sampleOpening: "医保基金一分一厘都是老百姓的「救命钱」，任何骗保行为都是触碰民生底线的违法犯罪，必须以「大数据精准查处 + 全链条溯源 + 严厉震慑」织密防护网。",
    framework: [
      "阐明危害本质：倒卖回流药不仅蛀空基金池，更让过期变质药品重回市场危及群众生命安全。",
      "抓准技术利器：全面推行药品「一药一码」追溯码扫码结算，用大数据模型自动预警异常高频开药与串换诊疗。",
      "强化综合治理：行刑衔接提高违法成本并纳入失信黑名单；完善举报奖励机制，同时做好慢病患者合理购药保障，堵偏门、开正门。",
    ],
    pitfall: "注意兼顾「严打骗保」与「不误伤参保群众正常就医便利」，展现政策平衡感。",
  },
  {
    id: "kg-q44", category: "综合分析", format: "结构化面试",
    examTag: "省考·博物馆热与文化供给", difficulty: "高频必练", timeLimitSec: 180,
    question: "「博物馆热」持续升温，热门文博场馆一票难求，黄牛倒票屡禁不止，而一些中小型特色博物馆却门可罗雀。对此你怎么看？",
    intent: "考察公共文化服务均等化思维与精细化管理能力",
    keyPoints: ["冷热不均", "严打黄牛", "延时错峰", "中小馆活化"],
    sampleOpening: "博物馆一票难求，折射出群众对高质量精神文化产品的旺盛需求；破解「旱的旱死、涝的涝死」，既要治黄牛扩供给，更要激活中小场馆的差异化魅力。",
    framework: [
      "看到积极底色：青年一代把逛博物馆当成新风尚，是文化自信生动落地的体现。",
      "双线破解供需矛盾：对头部热门馆，严打外挂抢票黄牛、实行强实名候补制，暑期节假日适度延时开馆并推出云端数字展厅。",
      "赋能中小特色馆：推动大馆小馆联展巡展，结合本地非遗与城市记忆打造沉浸式研学与文创 IP，引导客流合理分流。",
    ],
    pitfall: "避免只谈抓黄牛，要从「供给侧结构性改革」高度回应热门馆扩容与冷门馆盘活两个维度。",
  },
  {
    id: "kg-q45", category: "组织管理", format: "结构化面试",
    examTag: "国考·政策宣讲落地", difficulty: "高频必练", timeLimitSec: 180,
    question: "国家出台了新一轮「消费品以旧换新」财政补贴政策，但辖区内不少中老年居民和中小家电商户不清楚补贴规则、不会在线申领。领导让你组织一次精准宣讲与对接活动，你怎么做？",
    intent: "考察惠民政策落地执行力、分众宣传与闭环服务意识",
    keyPoints: ["分众精准", "现场代办", "政企联动", "防骗提醒"],
    sampleOpening: "惠民政策落地最怕「文件发了、群众不知、手续嫌烦」，这次活动我将紧扣「听得懂、算得清、现场就能办」三个目标来组织。",
    framework: [
      "前期摸底备课：联合商务与街道梳理补贴品类、标准和申领流程，把专业文件翻译成「一图读懂算账单」大字版折页；排查合规参与商户名单。",
      "分众精准落地：针对商户开「政策兑付+合规经营」专场培训会；针对居民把展台搬进社区广场和菜市场，设「青年志愿者帮办代办台」手把手教老人领券核销。",
      "长效跟进防坑：公布咨询专线并同步提示谨防「先涨价后补贴」与诈骗链接；一周后回访商户核销率与居民满意度，形成简报上报。",
    ],
    pitfall: "组织管理题切忌「开会—发传单—总结」老三样，必须直击「老人不会申领、商户怕垫资」的真堵点。",
  },
  {
    id: "kg-q46", category: "组织管理", format: "结构化面试",
    examTag: "省考·电动自行车安全整治", difficulty: "高频必练", timeLimitSec: 180,
    question: "老旧小区电动自行车「飞线充电、进楼入户」隐患突出，此前简单贴条清理遭到居民强烈抵触。现由你牵头开展专项整治与设施改造，你会如何推进？",
    intent: "考察「疏堵结合」治理思路与群众工作协调能力",
    keyPoints: ["先疏后堵", "选址共商", "价格透明", "常态巡查"],
    sampleOpening: "居民冒着风险飞线充电，根源往往是「车棚不够、收费太贵、离家太远」。因此这次整治我坚持「先建桩疏导、再严管兜底、全程居民共商」。",
    framework: [
      "摸清底数找痛点：联合物业、网格员统计小区电动车保有量、现有充电口缺口及居民能接受的充电电价。",
      "疏堵结合建机制：召开楼栋议事会共同敲定闲置边角地增建防雨充电棚与智能断电桩，落实居民电价标准降低充电成本；同步加装电梯智能阻车感应器。",
      "柔性执法守底线：先设 15 天劝导过渡期，党员志愿者带头规范停放；过渡期后联合消防开展常态夜查，对屡劝不改的依法处置并公示整改台账。",
    ],
    pitfall: "严禁一上来就强行剪线罚款，没有解决「去哪充、充得起」的整治必然反弹。",
  },
  {
    id: "kg-q47", category: "组织管理", format: "结构化面试",
    examTag: "国考·高校毕业生招聘会", difficulty: "高频必练", timeLimitSec: 180,
    question: "你单位计划面向辖区高校毕业生举办一场「专精特新企业春季专场招聘会」，但往年存在「企业招不到对口人、学生觉得岗位薪资不透明」的问题。你如何筹办？",
    intent: "考察就业服务精细化组织与供需精准匹配能力",
    keyPoints: ["岗位核验", "提前匹配", "直播带岗", "入职回访"],
    sampleOpening: "招聘会不能只追求「现场人头攒动」，关键要看「人岗匹配度与真实签约率」，我将通过「事前硬核核岗 + 事中沉浸对接 + 事后跟踪服务」办出实效。",
    framework: [
      "把好企业岗位关：要求参会企业必须明确标注真实薪资区间、社保福利与晋升通道，剔除虚假引流岗；提前收集高校专业分布实现分行业专区排布。",
      "线上线下双赋能：提前 7 天上线电子岗位手册支持学生预约面试；现场除双选展位外，增设「简历义诊台、政策补贴宣讲区、探企直播带岗间」。",
      "闭环统计促签约：现场收集投递与初面意向表，会后 15 天回访企业录用情况，对未签约毕业生精准推送二次推荐与见习岗位。",
    ],
    pitfall: "要紧扣题目给的两个具体痛点（不对口、薪资不透明）给出针对性动作，切忌套用万能筹备模板。",
  },
  {
    id: "kg-q48", category: "组织管理", format: "结构化面试",
    examTag: "省考·深度调研真问题", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "单位要对辖区中小微企业「融资难、回款慢、用工缺」开展一次真实情况调研，领导特意叮嘱「绝不能走经典路线、看盆景式样板」。你如何组织？",
    intent: "考察「四不两直」调研方法论与实事求是工作作风",
    keyPoints: ["四不两直", "分层抽样", "匿名问卷", "问题清单"],
    sampleOpening: "调研的生命力在于「真」，要防止被安排看盆景，必须靠「科学随机抽样 + 四不两直暗访 + 多源数据交叉印证」把企业不敢当面说的大实话带回来。",
    framework: [
      "重构抽样方式：按行业、营收规模、经营年限分层随机抽取样本，既看高成长企业，更重点覆盖经营承压的小微商户与个体户。",
      "组合调研手段：采取不发通知、不打招呼的「四不两直」上门深访，配合匿名线上问卷消除企业顾虑；同步调取税务开票、银行信贷审批和社保用工数据交叉核验。",
      "形成可办清单：调研报告不写空泛成绩，直接列出「问题类型—具体卡点—涉及部门—解决建议」四张清单，提请跨部门协调会逐项销号。",
    ],
    pitfall: "不要把调研写成「座谈会+问卷」应付了事，必须突出如何打破「报喜不报忧」的机制设计。",
  },
  {
    id: "kg-q49", category: "应急应变", format: "结构化面试",
    examTag: "国考·极端暴雨城市内涝", difficulty: "高频必练", timeLimitSec: 180,
    question: "突降特大暴雨，辖区一条下穿立交桥迅速积水并有多辆私家车熄火被困，周边路口交通瘫痪，有群众在短视频平台直播称「无人救援」。作为街道应急值班干部，你怎么办？",
    intent: "考察极端灾害先救人原则、现场联动调度与舆情同步处置能力",
    keyPoints: ["生命至上", "封路排险", "协同救援", "实时发声"],
    sampleOpening: "面对涉水被困险情，必须坚持「救人第一、先断流防次生灾害、边救援边透明发声」，争分夺秒把人员安全转移放在绝对首位。",
    framework: [
      "立即联动救人：第一时间上报并同步呼叫消防、公安交警、排水防涝与 120 赶赴现场；携带救生绳、救生衣、警戒带先期抵达，大声引导被困车主果断弃车向高处安全地带撤离。",
      "严防次生事故：配合交警在立交桥入口上游 200 米处设硬质路障封控绕行，协调电力部门排查涉水路灯电箱断电防触电，启动大功率移动泵车强排积水。",
      "同步回应直播舆情：在确保安全前提下向现场群众和直播网友亮明身份、说明救援力量已到场与安置点位置，并请区融媒持续发布积水消退和交通绕行提示，事后复盘易涝点改造。",
    ],
    pitfall: "切忌先去要求主播删视频！生命安全永远排第一，用实打实的救援行动和透明信息自然化解误解。",
  },
  {
    id: "kg-q50", category: "应急应变", format: "结构化面试",
    examTag: "省考·景区宰客突发舆情", difficulty: "高频必练", timeLimitSec: 180,
    question: "节假日高峰期，有外地游客发视频控诉本地夜市摊贩「缺斤少两、强买强卖」，2 小时内冲上同城热搜，评论区骂声一片。你是市场监管局值班负责人，如何处置？",
    intent: "考察突发消费舆情快速核查、先行赔付与城市形象修复能力",
    keyPoints: ["快速核查", "先行赔付", "举一反三", "公开通报"],
    sampleOpening: "旅游口碑建立需要几年，毁掉只需一件事。面对热搜投诉，我坚持「最快速度核实、最严尺度执法、最暖态度安抚、全夜市拉网排查」。",
    framework: [
      "30 分钟响应核查：立即指派执法小组携标准砝码直奔涉事摊位取证，同时私信联系发帖游客致歉、了解完整经过并承诺全程跟进。",
      "依法从严与暖心赔付：查实缺斤少两立即依法责令停业整顿、顶格处罚；启动消费维权「先行赔付」快速退赔，向游客诚恳表达城市歉意。",
      "透明通报加长效治本：第一时间通过官方账号发布简洁客观的处理通报，不护短不推诿；当晚对整个夜市全面校秤并增设「公平秤 + 扫码一键投诉牌」，把危机转化为监管公信力。",
    ],
    pitfall: "严禁未查明就定性「恶意抹黑」或联系删帖，公开透明、依法顶格处置才是最好的公关。",
  },
  {
    id: "kg-q51", category: "应急应变", format: "结构化面试",
    examTag: "国考·政务系统高峰宕机", difficulty: "高频必练", timeLimitSec: 180,
    question: "社保资格认证与补贴申领截止前一天，政务大厅叫号与审批系统突然全线瘫痪，大厅聚集上百名焦急群众，有人开始拍视频起哄。作为大厅值班主任，你怎么处理？",
    intent: "考察服务窗口现场稳控、离线降级预案与柔性安抚能力",
    keyPoints: ["稳控情绪", "离线收件", "政策延期", "抢修通报"],
    sampleOpening: "群众焦急的根本原因是「怕错过明天截止时间领不到钱」。只要第一时间给出「收件不断档 + 顺延不吃亏」的定心丸，现场秩序就能立刻稳住。",
    framework: [
      "亮明身份稳大局：立刻拿扩音器诚恳致歉说明系统故障正在紧急抢修，并当场承诺「今天到场群众全部优先保障，绝不让大家白跑、绝不因系统故障影响补贴资格」。",
      "启动离线应急预案：立即转为「纸质登记 + 拍照留存 + 容缺收件」模式，加开绿色人工收件窗口，先帮行动不便的老人与赶时间群众登记办理，承诺系统恢复后工作人员代为录入并短信通知。",
      "双线协同善后：一边督促运维团队抢修并每 15 分钟播报进度，一边紧急请示上级发布「申领截止期顺延公告」；事后压测扩容并完善离线兜底机制。",
    ],
    pitfall: "不要让上百人干等系统修好！高分关键是「离线容缺收件 + 申请截止期顺延」直接消除群众焦虑源。",
  },
  {
    id: "kg-q52", category: "应急应变", format: "结构化面试",
    examTag: "省考·校园食品安全举报", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "家长微信群疯传某中学食堂疑似使用过期食材的照片，几十名家长情绪激动赶到学校门口讨要说法。作为教育局与市监联合工作组成员，你现场怎么处置？",
    intent: "考察涉校敏感事件底线思维、留样封存规范与家校透明沟通能力",
    keyPoints: ["封存留样", "代表参与", "权威检测", "严守底线"],
    sampleOpening: "校园食品安全是不可触碰的红线，家长焦虑完全可以理解。现场处置的核心是「封存溯源见真章、邀请家长代表共查、检测结果第一时间公开」。",
    framework: [
      "迅速控场分流：热情迎上前引导家长代表移步会议室，明确表态政府与家长立场完全一致，对食品安全问题「零容忍、绝不姑息」。",
      "规范取证查核：市监执法人员当场封存可疑食材、调取近 7 日进货台账与后厨监控、查验 48 小时食品留样并紧急送第三方权威机构快检；邀请 3~5 名家长代表全程见证监督。",
      "闭环整改问责：核查学生当日用餐身体状况，如有不适立即绿色通道就医；第一时间公布检测和核查结论，查实问题依法严惩涉事供应商与失职人员，并推行「明厨亮灶」家长陪餐常态化。",
    ],
    pitfall: "切忌替学校拍胸脯保证「肯定没问题」，一切以封存取证和权威检验结果说话。",
  },
  {
    id: "kg-q53", category: "人际沟通", format: "结构化面试",
    examTag: "国考·跨部门推诿扯皮", difficulty: "高频必练", timeLimitSec: 180,
    question: "你负责牵头一项跨部门「一件事一次办」数据打通任务，但兄弟单位以「数据涉密、没有先例、人手紧张」为由一再推托，眼看考核节点临近。你怎么办？",
    intent: "考察跨部门沟通破冰能力、同理心换位与向上借力智慧",
    keyPoints: ["工作为重", "化解顾虑", "最小试点", "机制协调"],
    sampleOpening: "兄弟单位推托往往不是针对个人，而是担心「担安全责、增额外活」。破解僵局不能靠发公文硬压，要靠「帮对方拆解风险 + 找共同利益 + 必要时请领导协调」。",
    framework: [
      "主动登门听顾虑：带着具体需求和初步脱敏方案当面拜访对方业务骨干，把「要全量数据」改为「最小必要字段 + 接口只核验不留存」，直击其安全担忧。",
      "减轻对方工作量：我方主动承担联调测试文档与接口适配脚本编写，先选 1 个高频简单事项做「小步快跑试点」，让对方看到双赢考核加分。",
      "依规推进守节点：若确涉及上级权限与定密边界，整理好技术安全评估报告与堵点清单，客观如实向分管领导汇报，申请召开跨部门协调会明确时间表和责任分工。",
    ],
    pitfall: "既不能一遇阻力就去「告状」，也不能无限期妥协耽误工作节点，要展现有理有据有温度的推进力。",
  },
  {
    id: "kg-q54", category: "人际沟通", format: "结构化面试",
    examTag: "省考·新老同事理念冲突", difficulty: "高频必练", timeLimitSec: 180,
    question: "你是新入职选调生，用数字化工具把原本 3 天才能统计完的村情台账缩减到 2 小时，却被搭档的老同事吐槽「年轻人光会搞电脑花架子，不接地气」。你怎么处理？",
    intent: "考察谦虚务实心态、尊重基层前辈经验与取长补短融合能力",
    keyPoints: ["虚心反思", "尊重前辈", "融合互补", "实绩说话"],
    sampleOpening: "老同事这句话虽然听着刺耳，但其实是在善意提醒我：基层工作不能只看电脑里的数字，更要看数字背后活生生的人。我一定会虚心接纳、主动融合。",
    framework: [
      "先做自我检视：反思自己是否只顾埋头做表格、忽略了向老同事同步逻辑，或表格里的冷数据确实漏掉了某些特殊困难户的隐情。",
      "主动请教破冰：找合适时机诚恳请老同事把关刚做好的台账，请教他最熟悉的村情门道，同时主动陪他一起入户走访，把田间地头的活情况补充进数据里。",
      "实现新老互补：待老同事看到数字化工具确实帮他省下了熬夜抄表的时间，再顺势教他一键查询的小技巧，形成「老经验把方向 + 新工具提效率」的黄金搭档。",
    ],
    pitfall: "切忌急于自证「我效率比你高」，在体制内尊重前辈积累、把技术变成服务搭档的帮手才是高情商。",
  },
  {
    id: "kg-q55", category: "人际沟通", format: "结构化面试",
    examTag: "国考·领导决策有盲区", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "领导安排你按既定方案推进一项社区微改造，但你实地走访发现，该方案会把居民最常休憩的几棵老树砍掉，极可能引发强烈反对。此时方案已准备上会，你怎么办？",
    intent: "考察坚持原则与服从组织的辩证统一、有效向上沟通艺术",
    keyPoints: ["实事求是", "带方案汇报", "私下沟通", "群众路线"],
    sampleOpening: "对领导负责和对群众负责本质上是高度一致的。发现方案存在脱离群众的重大隐患，绝不能明知撞墙还闷头执行，而要带着「实证+替代优化方案」及时私下向领导建言。",
    framework: [
      "迅速核实摸清实情：第一时间拍照记录老树位置、树龄及周边居民日常使用情况，并向园林部门咨询移栽或原地保留的可行性。",
      "准备替代优化方案：不光提问题，更连夜联合设计方拟出「绕树建环形休憩长廊」的微调方案，并算清成本变化与工期影响。",
      "讲究方式向上汇报：赶在上会前私下向领导客观汇报现场照片、群众关切和两套备选方案的利弊对比；既维护领导决策权威，又帮单位提前避开舆情大坑。",
    ],
    pitfall: "切忌在大会上公开顶撞领导，也切忌只汇报「群众反对」却不带替代解决方案。",
  },
  {
    id: "kg-q56", category: "情景模拟", format: "结构化面试",
    examTag: "国考·劝说拆违/占道商户", difficulty: "高频必练", timeLimitSec: 180,
    question: "【情景模拟】老城区背街小巷改造中，一位经营了 20 年早餐铺的张大叔把灶台违建占了半条消防通道，执法人员上门时他情绪激动说「拆了我就没法养家」。请现场模拟你如何劝说张大叔。",
    intent: "考察一线群众沟通共情力、法理情融合与现场破冰化解能力",
    keyPoints: ["共情拉近", "讲透安全底线", "帮找出路", "柔性过渡"],
    sampleOpening: "张大叔，您先消消气、快坐下歇会儿！您这早餐铺开了二十年，街坊邻居谁没吃过您的热豆浆油条，今天我来真不是砸您饭碗的，咱坐下来一起想个既安全又能让您接着挣钱的法子。",
    framework: [
      "共情降温拉近距离：先肯定老铺 20 年服务街坊的口碑和养家不易，递杯水把对抗氛围降下来。",
      "摆事实讲透法理情：带他实地看半条消防通道被占后，一旦隔壁着火消防车进不来的致命风险，帮他算「安全账 + 法律账」，说明不拆隐患大家睡觉都不踏实。",
      "给足出路促成配合：现场告知社区已协调好 50 米外便民早餐疏导点或帮他设计店内合规灶台改造方案，申请 7 天搬迁缓冲期并派志愿者帮手，把「要我拆」变成「帮我换个更亮堂的地方干」。",
    ],
    pitfall: "情景模拟必须直接用第一人称开口说话，切忌变成第三人称「我会先安抚他再讲道理」的旁白叙述！",
  },
  {
    id: "kg-q57", category: "情景模拟", format: "结构化面试",
    examTag: "省考·安抚焦虑求职毕业生", difficulty: "高频必练", timeLimitSec: 180,
    question: "【情景模拟】你在人社局就业服务窗口值班，一名应届毕业生连续投了上百份简历石沉大海，情绪崩溃在窗口落泪说「感觉自己白读了四年大学」。请现场安抚并引导他。",
    intent: "考察服务窗口共情力、就业政策熟悉度与正向心理疏导能力",
    keyPoints: ["倾听接纳", "重塑信心", "政策工具箱", "跟进陪伴"],
    sampleOpening: "同学，来，先抽张纸巾坐下来喝口温水，慢慢说。投了一百多份没回音，换谁心里都会特别委屈崩溃，但这绝对不是因为你四年白读了，而是咱还没找到对路的发力方式。",
    framework: [
      "真诚共情接纳情绪：不居高临下说教，肯定他坚持投递的韧性，告诉他求职空窗期挫败非常普遍。",
      "拆解问题重塑信心：当场帮他看一眼简历，点出 1~2 个具体可改的亮点（如实习/毕设量化表达），把「全盘否定自己」拆成「具体可优化的小动作」。",
      "掏出人社政策工具箱：现场给他建「一对一就业帮扶档案」，对接免费的「青年就业见习补贴岗、精准技能培训班、下周专精特新线下双选会」，加好服务微信约定三天后复盘新简历。",
    ],
    pitfall: "不要空喊「加油别灰心、条条大路通罗马」的鸡汤，必须拿出人社部门实打实的帮扶政策和具体下一步动作。",
  },
  {
    id: "kg-q58", category: "自我认知", format: "结构化面试",
    examTag: "国考·基层历练与职业观", difficulty: "高频必练", timeLimitSec: 150,
    question: "你所报考的岗位前两年需要下沉到偏远乡镇驻村，条件艰苦、工作琐碎且远离大城市。你为什么还要报考？如果真的觉得落差很大，你会怎么调整？",
    intent: "考察报考动机真实性、抗压韧性与扎根基层的价值认同",
    keyPoints: ["动机真诚", "岗位认知", "实干成长", "心理调适"],
    sampleOpening: "我知道乡镇一线没有写字楼的空调咖啡，更多的是泥土味和鸡毛蒜皮，但我正是看重「基层是最好的练兵场」，想把书本知识真正踩到泥土里去检验。",
    framework: [
      "坦诚动机不唱高调：结合自身成长经历或调研实习体会，说明对公共服务与基层治理的真实认同，而非盲目跟风求稳。",
      "直面落差给调适法：把大目标拆成「给村里办成一件实事」的小成就感（比如帮老人办妥医保、修通一盏路灯），用群众的笑脸对冲环境落差。",
      "锚定长期成长路径：前三个月虚心拜老支书和群众为师学方言摸村情，一年内立足专业所长探索数字化便民或助农增收微创新，把艰苦历练变成一生受用的底气。",
    ],
    pitfall: "严禁空喊「我不怕苦、我从小就立志奉献」的假大空表态，越坦诚面对落差、越给出具体扎根动作，考官越信服。",
  },
  {
    id: "kg-q59", category: "自我认知", format: "结构化面试",
    examTag: "省考·专业跨界与胜任力", difficulty: "高频必练", timeLimitSec: 150,
    question: "你的大学专业偏理工/纯理论，与咱们综合管理岗日常写材料、做群众工作看似不太对口。你觉得自己的优势和短板分别是什么？入职后如何快速补齐？",
    intent: "考察自我剖析客观度、可迁移能力提炼与岗位适配学习力",
    keyPoints: ["可迁移优势", "坦承短板", "补齐计划", "人岗匹配"],
    sampleOpening: "专业名称虽不完全重合，但我在理工科训练出的「数据分析、逻辑拆解与工程落地能力」，恰恰是当下推进数字政务和精准调研的稀缺能力。",
    framework: [
      "亮出跨界独特优势：用 1 个具体经历证明自己具备数据整理、结构化思考、快速抓取问题核心的能力。",
      "坦诚短板不避重就轻：如实承认自己在机关公文规范语体与复杂基层调解经验上仍是新手，不把优点包装成假缺点。",
      "给出 90 天成长路线：前 30 天精读近三年单位核心文件与优秀公文仿写练笔；60 天内跟着前辈多下基层多听群众原话；90 天尝试用数字化报表把科室重复统计效率提上来。",
    ],
    pitfall: "千万别说「我的缺点是太追求完美」，考官听腻了；诚实承认公文/经验短板并亮出可执行的补课表最拉好感。",
  },
  {
    id: "kg-q60", category: "无领导小组", format: "无领导小组",
    examTag: "国考/省考·多难选择排序", difficulty: "进阶拔高", timeLimitSec: 180,
    question: "【无领导·多项选择】某市财政专项拨款 1000 万元用于年度「青年友好型城市」建设，现从 6 个候选项目中选出最优先的 3 项：A.新建 200 套青年人才驿站（免费住 14 天） B.举办大型城市音乐节吸引年轻游客 C.补贴专精特新企业设立高校实习岗 D.改造 10 个社区 24 小时自习室与夜校 E.发放婚育购房消费券 F.打造青年创业免息贷款担保池。请选出 3 项并达成一致。",
    intent: "考察有限财政预算下的公共政策优先级判断、统筹兼顾思维与团队破冰共识能力",
    keyPoints: ["预算杠杆效应", "全周期链路", "受惠面广", "求同存异"],
    sampleOpening: "1000 万预算体量不大，必须花在「撬动杠杆最大、覆盖青年来—留—成长全链条」的刀刃上，建议按「降落脚成本（A）+ 稳就业核心（C）+ 强日常归属（D）」组合发力。",
    framework: [
      "亮明筛选标准（定调抢占制高点）：用「财政杠杆率、普惠覆盖面、直击核心痛点」三把尺子快速排除单次消费或杯水车薪选项（如 E 1000 万发购房券杯水车薪、B 偏短期文旅）。",
      "构建全链条组合：A（人才驿站）解决求职第一站落脚难题；C（补贴实习岗）用小资金撬动企业真岗位解决就业刚需；D（夜校自习室）低成本惠及最广大的在职与备考青年提升幸福感（若团队偏重创业，可将 D 与 F 比较取舍）。",
      "促成共识话术：当队友纠结 C 还是 F 时，可指出「大多数青年先就业后创业，C 覆盖面更广、风险更低，同时可在 C 的结余或二期对接金融贴息支持 F」，迅速统一全场意见。",
    ],
    pitfall: "无领导千万不要只顾自说自话忽略预算约束（1000 万做购房补贴根本不够分），把财政算账意识亮出来瞬间脱颖而出。",
  },
];

export const KAOGONG_HOT_TOPICS: KaogongHotTopic[] = [
  {
    id: "ht-jiceng-jianfu",
    category: "基层治理",
    topic: "整治「指尖上的形式主义」与为基层减负",
    coreQuote: "把基层干部从繁文缛节、文山会海和过度留痕中解脱出来，让干部把更多时间和精力花在抓落实、办实事、服务群众上。",
    policyKeywords: ["履职事项清单", "重实绩轻留痕", "数据多跑路", "减负不减责", "实事求是"],
    caseSnippet: "多地全面清理整合基层政务 APP 与工作群，推行「一表通」数据底座，基层填报表格数量压减 50% 以上，腾出精力常态化入户走访。",
    applicableQuestionTypes: ["综合分析", "无领导小组", "组织管理"],
  },
  {
    id: "ht-digital-gov",
    category: "数字政务",
    topic: "「高效办成一件事」与政务服务适老化",
    coreQuote: "政务服务既要有数字赋能的「速度」，更要有兜底帮办的「温度」，绝不能让技术进步成为老年人的新门槛。",
    policyKeywords: ["一网通办", "免申即享", "帮办代办", "数字鸿沟", "适老化改造"],
    caseSnippet: "浙江、江苏等地在推进「最多跑一次」的同时，政务大厅普遍保留人工现金窗口与「银龄导办员」，并为高龄老人提供上门办证服务。",
    applicableQuestionTypes: ["综合分析", "应急应变", "情景模拟"],
  },
  {
    id: "ht-new-quality",
    category: "经济民生",
    topic: "因地制宜发展新质生产力与产业升级",
    coreQuote: "发展新质生产力不是忽视、放弃传统产业，而是要防止一哄而上、泡沫化，坚持先立后破、因地制宜、分类指导。",
    policyKeywords: ["科技创新引领", "传统产业数智化", "先立后破", "产学研融合", "专精特新"],
    caseSnippet: "传统制造强市依托工业互联网与 AI 质检改造中小工厂，既保住了原有就业基本盘，又显著提升了产品附加值与出口竞争力。",
    applicableQuestionTypes: ["综合分析", "自我认知", "无领导小组"],
  },
  {
    id: "ht-rural-youth",
    category: "乡村振兴",
    topic: "青年返乡入乡创业与「新农人」培育",
    coreQuote: "乡村振兴关键在人。要让农业成为有奔头的产业、让农民成为有吸引力的职业、让农村成为安居乐业的美丽家园。",
    policyKeywords: ["乡村运营师", "农村电商", "土特产文章", "联农带农", "产销衔接"],
    caseSnippet: "多县通过「乡村 CEO」招募计划与共享冷链物流中心，帮助返乡大学生把本地水果、非遗手作打造为区域公用品牌，带动村集体增收。",
    applicableQuestionTypes: ["组织管理", "人际沟通", "无领导小组"],
  },
  {
    id: "ht-wenlv",
    category: "经济民生",
    topic: "文旅深度融合：把「网红流量」变「城市留量」",
    coreQuote: "一时的爆火靠营销，长久的口碑靠服务。最好的文旅宣传片，其实是每一位游客口口相传的舒心体验。",
    policyKeywords: ["主客共享", "宠客服务", "市场监管", "文化 IP 赋能", "消费新场景"],
    caseSnippet: "热点文旅城市通过开通景区免费接驳专线、推行先行赔付机制、严打宰客乱涨价，将节假日短期热度转化为全年持续复游率。",
    applicableQuestionTypes: ["综合分析", "应急应变", "组织管理"],
  },
  {
    id: "ht-business-env",
    category: "经济民生",
    topic: "优化营商环境与「无事不扰、有求必应」",
    coreQuote: "法治是最好的营商环境。要坚持「首违不罚」的执法温度与「亲清统一」的政商关系，让市场主体安心经营、放心投资。",
    policyKeywords: ["首违不罚", "综合查一次", "政策直达快享", "亲清政商关系", "助企纾困"],
    caseSnippet: "多地推行涉企行政检查「综合查一次」联合执法，减少重复入企干扰，同时建立重点企业服务专员机制实现诉求闭环响应。",
    applicableQuestionTypes: ["综合分析", "组织管理", "情景模拟"],
  },
  {
    id: "ht-one-old-young",
    category: "经济民生",
    topic: "聚焦「一老一小」织密社区民生兜底网",
    coreQuote: "「一老一小」牵动千万家庭。民生工作要从群众最急难愁盼的小事切入，把老年助餐、普惠托育、暑期托管办到家门口。",
    policyKeywords: ["15 分钟生活圈", "社区老年食堂", "普惠托育", "居家适老化", "兜底保障"],
    caseSnippet: "不少街道盘活社区闲置用房引入社会化运营机构，打造「社区食堂 + 日间照料 + 暑期托管」复合空间，实现公益性与可持续运营双赢。",
    applicableQuestionTypes: ["组织管理", "无领导小组", "情景模拟"],
  },
  {
    id: "ht-fengqiao",
    category: "基层治理",
    topic: "坚持和发展新时代「枫桥经验」化解基层矛盾",
    coreQuote: "把矛盾化解在基层、化解在萌芽状态，坚持「小事不出村、大事不出镇、矛盾不上交」，依靠群众、服务群众。",
    policyKeywords: ["网格化治理", "诉源治理", "人民调解", "议事协商", "源头化解"],
    caseSnippet: "社区依托「板凳议事会」「老娘舅调解室」将物业纠纷、加装电梯分歧、邻里噪音提前纳入多方协商，大幅降低信访投诉量。",
    applicableQuestionTypes: ["人际沟通", "应急应变", "情景模拟"],
  },
  {
    id: "ht-green-eco",
    category: "乡村振兴",
    topic: "绿水青山就是金山银山与绿色低碳转型",
    coreQuote: "生态保护与经济发展不是对立关系，而是辩证统一；要以高品质生态环境支撑高质量发展。",
    policyKeywords: ["生态产品价值实现", "碳达峰碳中和", "绿色制造", "人居环境整治", "长效管护"],
    caseSnippet: "生态涵养区通过林下经济、生态康养旅游与碳汇交易，让保护生态的村庄真正吃上「生态饭」，走出绿色共富新路。",
    applicableQuestionTypes: ["综合分析", "组织管理"],
  },
  {
    id: "ht-youth-duty",
    category: "青年担当",
    topic: "青年干部「自找苦吃」与实干担当作为",
    coreQuote: "刀要在石上磨、人要在事上练。年轻干部要主动到改革发展稳定一线、基层群众身边经风雨、见世面、壮筋骨。",
    policyKeywords: ["致广大而尽精微", "调查研究", "一线历练", "严管厚爱", "久久为功"],
    caseSnippet: "驻村选调生坚持用好「民情日记」，走遍全村每一户脱贫户与困难家庭，把抽象政策翻译成乡亲听得懂的方言，赢得群众真心认可。",
    applicableQuestionTypes: ["自我认知", "综合分析", "人际沟通"],
  },
  {
    id: "ht-employment",
    category: "经济民生",
    topic: "就业优先战略与新就业形态权益保障",
    coreQuote: "就业是最大的民生工程。既要拓宽高校毕业生市场化社会化就业渠道，也要为灵活就业与新就业形态劳动者筑牢保障底线。",
    policyKeywords: ["稳就业保民生", "职业伤害保障", "产教融合", "技能培训", "权益维护"],
    caseSnippet: "多地打造「家门口就业服务驿站」和零工市场，免费提供技能夜校培训与岗位精准匹配，同步上线劳动维权一键投诉渠道。",
    applicableQuestionTypes: ["综合分析", "组织管理"],
  },
  {
    id: "ht-public-trust",
    category: "基层治理",
    topic: "突发事件公开透明处置与政府公信力建设",
    coreQuote: "权威信息跑得越快，谣言传播的空间就越小。面对群众关切，不遮掩、不推诿、第一时间核实发声才是守护公信力的根本。",
    policyKeywords: ["权威发声", "公开透明", "及时回应", "源头整改", "群众满意"],
    caseSnippet: "面对极端天气或民生热点舆情，相关部门建立「30 分钟核实响应 + 持续滚动通报 + 解决进展回访」机制，迅速稳定社会预期。",
    applicableQuestionTypes: ["应急应变", "综合分析"],
  },
  // ==================== 扩充精选时政金句（第 13~30 专题） ====================
  {
    id: "ht-ai-governance",
    category: "数字政务",
    topic: "「人工智能+」赋能政务与坚守人本安全底线",
    coreQuote: "让大模型跑在数据底座上，让责任锚定在人工终审上；以技术之智提效能，以制度之严防风险，方能行稳致远。",
    policyKeywords: ["人工智能+", "算法向善", "政务专网", "人机协同", "数据安全"],
    caseSnippet: "多地政务大厅引入私有化大模型做政策预审与表单智能填报，同步明确「AI 仅作辅助参考、最终审批须人工复核签章」权责清单。",
    applicableQuestionTypes: ["综合分析", "组织管理", "无领导小组"],
  },
  {
    id: "ht-silver-economy",
    category: "经济民生",
    topic: "积极应对人口老龄化与「银发经济」高质量发展",
    coreQuote: "莫道桑榆晚，为霞尚满天。养老事业要托住兜底保障的「下限」，银发经济要打开品质享老的「上限」。",
    policyKeywords: ["银发经济", "居家社区养老", "适老化改造", "长护险", "全龄友好"],
    caseSnippet: "多城推广「15 分钟养老服务圈」，整合社区食堂、日间照料与智慧跌倒监测设备，同时通过政府补贴引导企业研发适老智能穿戴产品。",
    applicableQuestionTypes: ["综合分析", "组织管理", "无领导小组"],
  },
  {
    id: "ht-new-employment",
    category: "经济民生",
    topic: "关爱新就业形态劳动者与算法向善治理",
    coreQuote: "城市不能只享受新就业群体带来的速度与便利，更要以制度兜底和温情驿站，让每一位奔跑在路上的劳动者有保障、有尊严、有归属。",
    policyKeywords: ["新就业形态", "职业伤害保障", "算法向善", "暖新驿站", "权益兜底"],
    caseSnippet: "人社部门扩大外卖骑手、网约车司机职业伤害险试点，推动平台建立恶劣天气免责机制，并依托党群驿站提供免费饮水、充电与热饭服务。",
    applicableQuestionTypes: ["综合分析", "人际沟通", "情景模拟"],
  },
  {
    id: "ht-small-horse",
    category: "基层治理",
    topic: "破解基层治理「小马拉大车」突出问题",
    coreQuote: "上面千条线，下面一根针。只有把责权清单划清楚、把资源力量沉下去，才能让基层这匹「小马」轻装上阵、跑出实效。",
    policyKeywords: ["履职事项清单", "权责一致", "资源下沉", "精准赋权", "减负增能"],
    caseSnippet: "试点县区全面梳理乡镇基本履职、配合履职与上级收回事项三张清单，清理滥挂牌与无依据证明，同步向一线倾斜编制与经费。",
    applicableQuestionTypes: ["综合分析", "人际沟通", "无领导小组"],
  },
  {
    id: "ht-low-altitude",
    category: "科技文化",
    topic: "低空经济与未来产业的科学培育路径",
    coreQuote: "抢抓未来产业新赛道，切忌「一哄而上、照搬照抄」，必须以真实场景为牵引、以安全法规为护栏，因地制宜培育核心竞争力。",
    policyKeywords: ["低空经济", "未来产业", "场景驱动", "空域协同", "安全监管"],
    caseSnippet: "沿海创新城市依托无人机完整产业链率先开通血液样本与岛屿低空物流航线，山区县则务实聚焦农林植保与森林火情巡检刚需。",
    applicableQuestionTypes: ["综合分析", "无领导小组"],
  },
  {
    id: "ht-green-lowcarbon",
    category: "生态法治",
    topic: "绿水青山就是金山银山与绿色低碳转型",
    coreQuote: "生态环境保护与经济发展从来不是非此即彼的单选题，走好生态优先、绿色发展之路，守住的是绿水青山，赢得的是长远未来。",
    policyKeywords: ["双碳目标", "生态产品价值", "绿色转型", "循环经济", "美丽中国"],
    caseSnippet: "多地探索森林碳汇交易、光伏+生态修复与绿色工厂认证，把优良生态转化为生态旅游、康养民宿和碳汇收益，实现护绿与增收双赢。",
    applicableQuestionTypes: ["综合分析", "组织管理", "无领导小组"],
  },
  {
    id: "ht-rule-of-law",
    category: "生态法治",
    topic: "严格规范公正文明执法与柔性执法温度",
    coreQuote: "执法既有雷霆万钧的「力度」，更要有春风化雨的「温度」；严守法律底线不松懈，推行首违不罚显包容，方能赢得群众由衷信服。",
    policyKeywords: ["法治政府", "首违不罚", "轻微免罚", "执法公示", "法理情融合"],
    caseSnippet: "多地市场监管与城管部门公布「轻微违法免罚清单」，对首次非恶意违规先教育整改再回访，同步严厉打击食品药品等触碰底线行为。",
    applicableQuestionTypes: ["综合分析", "情景模拟", "应急应变"],
  },
  {
    id: "ht-museum-culture",
    category: "科技文化",
    topic: "中华优秀传统文化创造性转化与「文博热」",
    coreQuote: "让收藏在博物馆里的文物、陈列在广阔大地上的遗产、书写在古籍里的文字都活起来，才能让文化自信真正融入当代青年的血脉。",
    policyKeywords: ["文化自信", "两创方针", "非遗活化", "数字文博", "公共文化均等"],
    caseSnippet: "多家省级博物馆推出全息数字展与国潮文创 IP，同时联动县级特色小馆开展流动展览与研学课堂，让高水准文化服务直达基层。",
    applicableQuestionTypes: ["综合分析", "组织管理"],
  },
  {
    id: "ht-rural-brand",
    category: "乡村振兴",
    topic: "做好「土特产」文章与农产品标准化品牌化",
    coreQuote: "把小小土特产做成富民大产业，靠的不是一时流量吆喝，而是过硬的品质标准、稳定的冷链物流和叫得响的区域公用品牌。",
    policyKeywords: ["土特产文章", "全产业链", "品质溯源", "冷链物流", "联农带农"],
    caseSnippet: "特色果蔬产区统一建立甜度分级、溯源二维码和县域共享冷库，把过去论斤贱卖的散装农产品升级为精品礼盒，农户亩均增收超 30%。",
    applicableQuestionTypes: ["综合分析", "组织管理", "无领导小组"],
  },
  {
    id: "ht-urban-renewal",
    category: "基层治理",
    topic: "城市更新「微改造」与人民城市人民建",
    coreQuote: "城市更新不是大拆大建的「推倒重来」，而是留住烟火气与乡愁的「绣花微改造」——改什么、怎么改，群众最有发言权。",
    policyKeywords: ["人民城市", "城市微更新", "绣花功夫", "完整社区", "共建共治共享"],
    caseSnippet: "老旧小区改造前先开院坝议事会，优先补齐加装电梯、适老坡道、口袋公园与充电车棚等急难愁盼，做到「改到群众心坎上」。",
    applicableQuestionTypes: ["组织管理", "人际沟通", "综合分析"],
  },
  {
    id: "ht-medicare-guard",
    category: "经济民生",
    topic: "守好医保「救命钱」与三医协同惠民改革",
    coreQuote: "医保基金是人民群众的「看病钱」「救命钱」，既要以「零容忍」铁腕斩断骗保黑手，更要以集采降价和异地直结减轻百姓就医负担。",
    policyKeywords: ["医保基金监管", "药品追溯码", "药品集采", "异地就医直结", "三医协同"],
    caseSnippet: "全国推进药品追溯码扫码结算与大数据智能监控，精准拦截倒卖回流药，同时扩大跨省门诊慢特病直接结算覆盖范围。",
    applicableQuestionTypes: ["综合分析", "应急应变"],
  },
  {
    id: "ht-tech-selfreliance",
    category: "科技文化",
    topic: "高水平科技自立自强与产学研深度融合",
    coreQuote: "关键核心技术是要不来、买不来、讨不来的。只有打通从实验室「最初一公里」到产业化「最后一公里」的堵点，创新之花才能结出产业之果。",
    policyKeywords: ["科技自立自强", "揭榜挂帅", "成果转化", "企业创新主体", "原创攻关"],
    caseSnippet: "多地推行科技攻关「揭榜挂帅」与「先使用后付费」专利转化机制，鼓励高校科研人员深入企业联合攻克工业软件、新材料卡脖子难题。",
    applicableQuestionTypes: ["综合分析", "自我认知", "无领导小组"],
  },
  {
    id: "ht-youth-grassroots",
    category: "青年担当",
    topic: "青年干部扎根基层「自找苦吃」与实干成长",
    coreQuote: "刀在石上磨，人在事上练。青年干部只有主动到条件艰苦、矛盾集中、群众最需要的地方去「自找苦吃」，才能练就担当重任的铁肩膀。",
    policyKeywords: ["自找苦吃", "调查研究", "实事求是", "真抓实干", "群众路线"],
    caseSnippet: "选调生与年轻干部坚持「驻村入户记民情日记」，从修好村口路灯、化解邻里矛盾、帮销滞销水果等小事做起，用脚步丈量民情。",
    applicableQuestionTypes: ["自我认知", "人际沟通", "综合分析"],
  },
  {
    id: "ht-data-elements",
    category: "数字政务",
    topic: "激活数据要素潜能与打破「数据孤岛」",
    coreQuote: "数据只有流动起来才能释放倍增价值，政务数据唯有在安全合规前提下跨部门共享互通，才能真正变「群众跑腿」为「数据跑路」。",
    policyKeywords: ["数据要素×", "公共数据授权", "打破信息孤岛", "最小必要脱敏", "一网统管"],
    caseSnippet: "多省建设统一政务数据共享交换平台，新生儿出生、企业开办、退休等高频事项实现跨部门联办，提交材料压减 70% 以上。",
    applicableQuestionTypes: ["综合分析", "人际沟通", "组织管理"],
  },
  {
    id: "ht-food-safety",
    category: "生态法治",
    topic: "守护「舌尖上的安全」与校园餐全链条监管",
    coreQuote: "食品安全是天大的民生，校园餐更是不容有失的底线工程，必须用「最严谨的标准、最严格的监管、最严厉的处罚」让家长放心、社会安心。",
    policyKeywords: ["四个最严", "明厨亮灶", "全链条溯源", "陪餐制度", "社会监督"],
    caseSnippet: "各地学校食堂全面接入「互联网+明厨亮灶」AI 抓拍系统，实行大宗食材集中招标溯源与校领导、家长代表常态化陪餐制度。",
    applicableQuestionTypes: ["应急应变", "组织管理", "综合分析"],
  },
  {
    id: "ht-county-economy",
    category: "乡村振兴",
    topic: "壮大县域富民产业与推进城乡融合发展",
    coreQuote: "县域是城尾乡头的关键纽带。把特色产业兴在县城、把优质教育医疗沉到县城，就能让更多群众实现「家门口就业、家门口幸福」。",
    policyKeywords: ["县域经济", "城乡融合", "以城带乡", "就近城镇化", "县域医共体"],
    caseSnippet: "多县依托县域紧密型医共体与城乡公交一体化缩小公共服务差距，同时承接特色轻工与农产品深加工，吸引外出务工人员返乡安居。",
    applicableQuestionTypes: ["综合分析", "无领导小组"],
  },
  {
    id: "ht-trade-in",
    category: "经济民生",
    topic: "大规模设备更新与消费品「以旧换新」扩内需",
    coreQuote: "以旧换新既是惠企利民的「及时雨」，也是畅通国民经济循环、推动绿色节能升级的「助推器」，要让真金白银的补贴直达快享。",
    policyKeywords: ["扩内需促消费", "以旧换新", "直达快享", "绿色低碳消费", "循环回收"],
    caseSnippet: "商务与街道联合开展家电汽车以旧换新进社区行动，实行「立减直补+旧机上门回收」一站式服务，既激发消费潜力又促进节能换代。",
    applicableQuestionTypes: ["组织管理", "综合分析"],
  },
  {
    id: "ht-youth-innovation",
    category: "青年担当",
    topic: "青年友好型城市与人才「引育留用」全生态",
    coreQuote: "城市对青年更友好，青年在城市更有为。留住年轻人不能只靠一次性补贴，更要靠公平竞争的舞台、安居乐业的生态和干事创业的容错空间。",
    policyKeywords: ["青年友好型城市", "人才驿站", "安居保障", "青年夜校", "双向奔赴"],
    caseSnippet: "多个新一线与地级市推出求职免费入住 14 天「青年人才驿站」、普惠青年夜校与初创免息担保贷款，以满满诚意实现城市与青年双向奔赴。",
    applicableQuestionTypes: ["无领导小组", "自我认知", "综合分析"],
  },
];
