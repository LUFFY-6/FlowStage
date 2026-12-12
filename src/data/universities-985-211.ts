export type UniversityTier = "985" | "211";
export const KAOYAN_TIERS: readonly UniversityTier[] = ["985", "211"] as const;

export type UniversityRegion =
  | "京津冀"
  | "长三角"
  | "珠三角"
  | "华中"
  | "西南"
  | "西北"
  | "东北"
  | "环渤海";

export const MAJOR_CATEGORIES = [
  "计算机与软件",
  "人工智能与数据科学",
  "电子信息与通信",
  "经管与金融",
  "机械与自动化",
  "法学与新闻传播",
  "教育与心理",
  "医学与药学",
  "数理与统计",
  "材料化工与生命科学",
  "土木与建筑",
  "能源电气与交通",
  "人文与语言",
  "艺术与设计",
  "其他专业",
] as const;

export type MajorCategory = (typeof MAJOR_CATEGORIES)[number];

export const UNIVERSITY_REGIONS: UniversityRegion[] = [
  "京津冀",
  "长三角",
  "珠三角",
  "华中",
  "西南",
  "西北",
  "东北",
  "环渤海",
];

export const KAOYAN_YEARS = ["2022", "2023", "2024", "2025", "2026"] as const;

import type { DataSourceType } from "@/lib/data-provenance";
import { VERIFIED_COMPUTING_CUTOFFS } from "./kaoyan-verified-cutoffs";
import { REFERENCE_KAOYAN_CUTOFFS } from "./kaoyan-reference-cutoffs";
import { BULK_KAOYAN_CUTOFFS } from "./kaoyan-program-cutoffs";
import { classifyKaoyanProgram } from "./kaoyan-classification";

export type KaoyanLineType =
  | "national"
  | "university_basic"
  | "department_cutoff";

export interface KaoyanProgramCutoff {
  id: string;
  universityId: string;
  year: number;
  department: string;
  departmentCode?: string;
  majorCode: string;
  majorName: string;
  direction: string;
  degreeType: "专业硕士" | "学术硕士";
  majorCategory: MajorCategory;
  lineType: KaoyanLineType;
  cutoffScore: number;
  examSubjectNote?: string;
  subjectThresholdNote?: string;
  admissionRuleNote?: string;
  subjectCutoffs?: [politics: number, language: number, subjectOne: number, subjectTwo: number];
  studyMode?: string;
  sourceType: DataSourceType;
  sourceUrl: string;
  sourceTitle: string;
}

export interface BaoyanOfficialNotice {
  universityId: string;
  year: number;
  department: string;
  title: string;
  summary: string;
  sourceType: "official";
  sourceUrl: string;
}

/**
 * 已逐条核验的考研官方分数线记录（严格按 年份 + 院系 + 专业代码 + 方向 + 招生类型 独立维护）
 * 严禁把单项目分数线套用到整所学校，严禁用固定偏移量伪造跨专业或缺失年份。
 */
const EXISTING_OFFICIAL_CUTOFFS: KaoyanProgramCutoff[] = [
  {
    id: "tsinghua-2026-085400-01-pm",
    universityId: "tsinghua",
    year: 2026,
    department: "计算机科学与技术系",
    majorCode: "085400",
    majorName: "电子信息",
    direction: "01 计算机科学与技术",
    degreeType: "专业硕士",
    majorCategory: "计算机与软件",
    lineType: "department_cutoff",
    cutoffScore: 332,
    examSubjectNote: "初试业务课涉及 826（非 408 统考）",
    sourceType: "official",
    sourceUrl: "https://www.cs.tsinghua.edu.cn/info/1048/7064.htm",
    sourceTitle: "清华大学计算机科学与技术系 2026 年硕士研究生复试入围细则",
  },
  ...VERIFIED_COMPUTING_CUTOFFS,
];

/**
 * 已逐条核验的保研/推免官方通知样本
 */
export const VERIFIED_BAOYAN_NOTICES: BaoyanOfficialNotice[] = [
  {
    universityId: "tsinghua",
    year: 2026,
    department: "计算机科学与技术系",
    title: "清华大学计算机系推荐免试研究生招生简章/选拔通知",
    summary:
      "该院系按材料审查、上机考试和综合面试进行考核。",
    sourceType: "official",
    sourceUrl: "https://www.cs.tsinghua.edu.cn/info/1048/6855.htm",
  },
];

function publishedProgramKey(row: KaoyanProgramCutoff): string {
  return JSON.stringify([
    row.universityId, row.year, row.department.replace(/\s+/g, ""), row.majorCode || row.majorName, row.lineType,
  ]);
}

function buildKaoyanCatalog(): KaoyanProgramCutoff[] {
  const direct = new Map<string, KaoyanProgramCutoff[]>();
  for (const row of BULK_KAOYAN_CUTOFFS) {
    if (row.sourceType !== "official") continue;
    const key = publishedProgramKey(row);
    const current = direct.get(key) ?? [];
    current.push(row);
    direct.set(key, current);
  }

  const legacy = [...REFERENCE_KAOYAN_CUTOFFS, ...EXISTING_OFFICIAL_CUTOFFS].filter((row) => {
    const candidates = direct.get(publishedProgramKey(row)) ?? [];
    return !candidates.some((candidate) => {
      if (getKaoyanProgramKey(candidate) === getKaoyanProgramKey(row)) return true;
      const modeCompatible = !row.studyMode || !candidate.studyMode || row.studyMode === candidate.studyMode;
      const genericDirection = !row.direction || /^(?:(?:00|01)\s*)?(?:按专业公布|不区分|未注明|所有方向)/.test(row.direction);
      const matchingDirection = standardDirection(row.direction) === standardDirection(candidate.direction);
      const numberedDirection = /^(\d{2})\s*方向$/.exec(row.direction)?.[1];
      const matchingNumber = numberedDirection && candidate.direction.startsWith(numberedDirection);
      return modeCompatible && row.cutoffScore === candidate.cutoffScore
        && (matchingDirection || matchingNumber || (genericDirection && candidates.length === 1));
    });
  });

  const exact = new Map<string, KaoyanProgramCutoff>();
  for (const row of [...legacy, ...BULK_KAOYAN_CUTOFFS]) {
    const key = JSON.stringify([row.year, getKaoyanProgramKey(row)]);
    if (exact.get(key)?.sourceType === "official" && row.sourceType !== "official") continue;
    exact.set(key, { ...row, majorCategory: classifyKaoyanProgram(row) });
  }
  return Array.from(exact.values());
}

const KAOYAN_CATALOG = buildKaoyanCatalog();
export const KAOYAN_SCHOOL_COUNT = new Set(KAOYAN_CATALOG.map((record) => record.universityId)).size;
const KAOYAN_BY_UNIVERSITY = new Map<string, KaoyanProgramCutoff[]>();
for (const row of KAOYAN_CATALOG) {
  const universityRows = KAOYAN_BY_UNIVERSITY.get(row.universityId) ?? [];
  universityRows.push(row);
  KAOYAN_BY_UNIVERSITY.set(row.universityId, universityRows);
}
export const VERIFIED_KAOYAN_CUTOFFS = KAOYAN_CATALOG.filter((row) => row.sourceType === "official");

export function getKaoyanCutoffs(
  universityId: string,
  majorCategory: MajorCategory | "全部专业",
  officialOnly: boolean
): KaoyanProgramCutoff[] {
  return (KAOYAN_BY_UNIVERSITY.get(universityId) ?? []).filter((row) =>
    (majorCategory === "全部专业" || row.majorCategory === majorCategory) &&
    (!officialOnly || row.sourceType === "official")
  );
}

export function getVerifiedKaoyanCutoffs(
  universityId: string,
  majorCategory?: MajorCategory
): KaoyanProgramCutoff[] {
  return VERIFIED_KAOYAN_CUTOFFS.filter(
    (c) =>
      c.universityId === universityId &&
      (!majorCategory || c.majorCategory === majorCategory)
  );
}

function standardDirection(raw: string): string {
  const direction = raw.replace(/\s+/g, "");
  if (/^(?:未注明方向|按专业公布)$/.test(direction)) return "";
  return direction.replace(/^(?:(\d{2}))?(?:不区分(?:研究|招生)?方向|不分方向|所有方向)$/, "$1");
}

export function getKaoyanProgramKey(cutoff: KaoyanProgramCutoff): string {
  return JSON.stringify([
    cutoff.universityId,
    cutoff.department.replace(/\s+/g, ""),
    cutoff.departmentCode ?? "",
    cutoff.majorCode || cutoff.majorName,
    standardDirection(cutoff.direction),
    cutoff.degreeType,
    cutoff.studyMode,
    cutoff.lineType,
  ]);
}

export function getVerifiedKaoyanYearSeries(
  universityId: string,
  majorCategory: MajorCategory,
  programKey?: string
): (number | null)[] {
  const rows = getVerifiedKaoyanCutoffs(universityId, majorCategory);
  const keys = new Set(rows.map(getKaoyanProgramKey));
  const key = programKey ?? (keys.size === 1 ? keys.values().next().value : undefined);
  const programRows = rows.filter((row) => getKaoyanProgramKey(row) === key);
  return getKaoyanYearSeries(programRows);
}

export function getKaoyanYearSeries(programRows: KaoyanProgramCutoff[]): (number | null)[] {
  return KAOYAN_YEARS.map((year) => (
    programRows.find((row) => String(row.year) === year)?.cutoffScore ?? null
  ));
}

export function getVerifiedBaoyanNotice(
  universityId: string
): BaoyanOfficialNotice | null {
  return (
    VERIFIED_BAOYAN_NOTICES.find((n) => n.universityId === universityId) ?? null
  );
}

export interface UniversityRecord {
  id: string;
  name: string;
  tier: UniversityTier;
  region: UniversityRegion;
  city: string;
  softRank: number;
  qsRank?: string;
  isSelfLine: boolean; // 34 所自划线高校
  strengths: string[];
  doubleNonFriendly: 1 | 2 | 3 | 4 | 5;
  // 保研公开统计画像
  baoyanSourceRatio: {
    c9Or985: number; // %
    tier211: number; // %
    doubleNon: number; // %
  };
  baoyanThreshold: {
    minRankPct985: number; // 985生源建议排名 Top X%
    minRankPct211: number; // 211生源建议排名 Top X%
    minRankPctDoubleNon: number; // 双非生源建议排名 Top X%
    cet6Target: number; // 建议六级分数
    researchWeight: "极高" | "高" | "中";
    campWindow: string;
    examFormat: string;
  };
  // 考研基准与 6 学科近 5 年 (2022-2026) 初试复试线参考
  kaoyanBaseLine: [number, number, number, number, number]; // 计算机/工科基准 5 年线
  kaoyanExamSpec: {
    uses408: boolean;
    subjects: string;
    retestRatio: string; // 如 6:4 或 5:5
    compRatio: string; // 如 8.5:1
  };
  majorOffsets: Partial<Record<MajorCategory, number>>; // 各学科相对基准线偏移
}

interface RawUniSeed {
  id: string;
  name: string;
  tier: UniversityTier;
  region: UniversityRegion;
  city: string;
  softRank: number;
  qsRank?: string;
  isSelfLine?: boolean;
  strengths: string[];
  friendly: 1 | 2 | 3 | 4 | 5;
  src: [number, number, number]; // [985%, 211%, 双非%]
  cet6: number;
  rank985: number;
  rank211: number;
  rankDn: number;
  research: "极高" | "高" | "中";
  camp: string;
  format: string;
  base5y: [number, number, number, number, number];
  uses408: boolean;
  retestRatio: string;
  compRatio: string;
  econBoost?: number; // 经管/法学强校分数线偏高
}

const RAW_SEEDS: RawUniSeed[] = [
  // === 全部 39 所 985 高校（含 C9）===
  {
    id: "tsinghua", name: "清华大学", tier: "985", region: "京津冀", city: "北京", softRank: 1, qsRank: "QS 2025 待核验", isSelfLine: true,
    strengths: ["计算机科学与技术系（085400 电子信息）", "人工智能与系统方向", "34 所自划线高校"], friendly: 1,
    src: [0, 0, 0], cet6: 0, rank985: 0, rank211: 0, rankDn: 0, research: "极高",
    camp: "以各院系当年官方推免公告为准", format: "以院系当年正式复试细则为准",
    base5y: [0, 0, 0, 0, 0], uses408: false, retestRatio: "以院系当年细则为准", compRatio: "暂无已核验数据", econBoost: 0,
  },
  {
    id: "pku", name: "北京大学", tier: "985", region: "京津冀", city: "北京", softRank: 2, qsRank: "QS #14", isSelfLine: true,
    strengths: ["计算机/AI A+", "数学统计顶尖", "法学/经管光华"], friendly: 1,
    src: [88, 10, 2], cet6: 580, rank985: 5, rank211: 1, rankDn: 1, research: "极高",
    camp: "5-7 月夏令营 + 9 月预推免", format: "笔试/机试 + 综合科研面试",
    base5y: [385, 388, 382, 380, 383], uses408: true, retestRatio: "6:4", compRatio: "15:1", econBoost: 16,
  },
  {
    id: "zju", name: "浙江大学", tier: "985", region: "长三角", city: "杭州", softRank: 3, qsRank: "QS #47", isSelfLine: true,
    strengths: ["计算机/软件 A+", "AI/控制 A+", "长三角大厂直通"], friendly: 2,
    src: [78, 19, 3], cet6: 550, rank985: 12, rank211: 3, rankDn: 1, research: "极高",
    camp: "6-7 月夏令营 + 8-9 月预推免", format: "PAT 机试 + 英文自我介绍 + 导师组面",
    base5y: [385, 380, 372, 368, 370], uses408: true, retestRatio: "6:4", compRatio: "12:1", econBoost: 12,
  },
  {
    id: "sjtu", name: "上海交通大学", tier: "985", region: "长三角", city: "上海", softRank: 4, qsRank: "QS #45", isSelfLine: true,
    strengths: ["计算机/AI A+", "电子信息/机械 A+", "上海金融科技核心"], friendly: 2,
    src: [82, 16, 2], cet6: 560, rank985: 10, rank211: 2, rankDn: 1, research: "极高",
    camp: "6-7 月优才夏令营 + 9 月直博/推免", format: "上机编程 + 英语口语 + 专业深挖",
    base5y: [378, 375, 370, 366, 368], uses408: true, retestRatio: "6:4", compRatio: "11:1", econBoost: 14,
  },
  {
    id: "fudan", name: "复旦大学", tier: "985", region: "长三角", city: "上海", softRank: 5, qsRank: "QS #39", isSelfLine: true,
    strengths: ["AI/类脑智能", "经管金融顶尖", "新闻法学 A+"], friendly: 2,
    src: [80, 17, 3], cet6: 560, rank985: 10, rank211: 3, rankDn: 1, research: "极高",
    camp: "5-7 月夏令营 + 9 月预推免", format: "机试 + 英文问答 + 科研项目深挖",
    base5y: [375, 372, 368, 364, 366], uses408: true, retestRatio: "5:5", compRatio: "11:1", econBoost: 18,
  },
  {
    id: "nju", name: "南京大学", tier: "985", region: "长三角", city: "南京", softRank: 6, qsRank: "QS #145", isSelfLine: true,
    strengths: ["人工智能学院顶尖", "计算机/软件 A+", "科研学术氛围极强"], friendly: 2,
    src: [76, 21, 3], cet6: 550, rank985: 12, rank211: 3, rankDn: 1, research: "极高",
    camp: "6-7 月开放日 + 9 月预推免", format: "笔试/机试 + 论文/项目答辩",
    base5y: [376, 372, 366, 362, 365], uses408: true, retestRatio: "6:4", compRatio: "10.5:1", econBoost: 12,
  },
  {
    id: "ustc", name: "中国科学技术大学", tier: "985", region: "长三角", city: "合肥", softRank: 7, qsRank: "QS #133", isSelfLine: true,
    strengths: ["计算机/量子/AI 强校", "软件学院(苏州)规模大", "极度看重科研潜力"], friendly: 3,
    src: [68, 27, 5], cet6: 520, rank985: 18, rank211: 6, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业课笔试 + 英文面 + 综合面试",
    base5y: [372, 368, 358, 352, 355], uses408: true, retestRatio: "6:4", compRatio: "9.5:1", econBoost: 4,
  },
  {
    id: "hust", name: "华中科技大学", tier: "985", region: "华中", city: "武汉", softRank: 8, qsRank: "QS #300", isSelfLine: true,
    strengths: ["计算机/网安 A", "光电/机械 A+", "华为等名企大户"], friendly: 3,
    src: [64, 30, 6], cet6: 520, rank985: 20, rank211: 6, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "上机考试 + 英语听说 + 专业面",
    base5y: [368, 364, 356, 350, 353], uses408: true, retestRatio: "6:4", compRatio: "9.8:1", econBoost: 8,
  },
  {
    id: "whu", name: "武汉大学", tier: "985", region: "华中", city: "武汉", softRank: 9, qsRank: "QS #194", isSelfLine: true,
    strengths: ["计算机/测绘遥感 A+", "法学/新闻/经管强校", "校园生态极佳"], friendly: 3,
    src: [62, 32, 6], cet6: 520, rank985: 20, rank211: 6, rankDn: 2, research: "高",
    camp: "6-7 月优秀大学生夏令营 + 9 月预推免", format: "专业笔试 + 英文口语 + 背景评估",
    base5y: [365, 362, 354, 348, 351], uses408: true, retestRatio: "6:4", compRatio: "9.5:1", econBoost: 14,
  },
  {
    id: "xjtu", name: "西安交通大学", tier: "985", region: "西北", city: "西安", softRank: 10, qsRank: "QS #295", isSelfLine: true,
    strengths: ["电气/机械/能动顶尖", "计算机/网安/电信强", "西部性价比之王"], friendly: 3,
    src: [60, 33, 7], cet6: 500, rank985: 25, rank211: 8, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业课笔试 + 英语面试 + 综合面试",
    base5y: [362, 358, 350, 345, 348], uses408: true, retestRatio: "6:4", compRatio: "8.8:1", econBoost: 10,
  },
  {
    id: "sysu", name: "中山大学", tier: "985", region: "珠三角", city: "广州/深圳", softRank: 11, qsRank: "QS #331", isSelfLine: true,
    strengths: ["计算机/AI(深圳校区)", "岭南经管金融", "粤港澳大湾区就业强"], friendly: 3,
    src: [63, 30, 7], cet6: 520, rank985: 20, rank211: 7, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 8-9 月预推免", format: "机试 + 英文面 + 专业问答",
    base5y: [362, 358, 352, 346, 350], uses408: true, retestRatio: "5:5", compRatio: "9.2:1", econBoost: 14,
  },
  {
    id: "hit", name: "哈尔滨工业大学", tier: "985", region: "东北", city: "哈尔滨/深圳", softRank: 12, qsRank: "QS #252", isSelfLine: true,
    strengths: ["计算机/航天/机械 A+", "哈工大深圳就业爆火", "工科实力全国前三"], friendly: 3,
    src: [60, 34, 6], cet6: 500, rank985: 25, rank211: 8, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业综合测试 + 项目深挖",
    base5y: [364, 360, 352, 348, 350], uses408: false, retestRatio: "6:4", compRatio: "8.5:1", econBoost: 4,
  },
  {
    id: "buaa", name: "北京航空航天大学", tier: "985", region: "京津冀", city: "北京", softRank: 13, qsRank: "QS #452", isSelfLine: true,
    strengths: ["计算机/软件 A+", "航空航天/自动化顶尖", "北京大厂与院所双强"], friendly: 2,
    src: [72, 24, 4], cet6: 530, rank985: 15, rank211: 5, rankDn: 1, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "上机编程 + 英语 + 专家组面",
    base5y: [370, 366, 360, 356, 358], uses408: false, retestRatio: "6:4", compRatio: "10.2:1", econBoost: 6,
  },
  {
    id: "bnu", name: "北京师范大学", tier: "985", region: "京津冀", city: "北京/珠海", softRank: 14, qsRank: "QS #271", isSelfLine: true,
    strengths: ["人工智能/心理/教育 A+", "经管/新闻/法学强", "京城人文社科名校"], friendly: 3,
    src: [65, 29, 6], cet6: 530, rank985: 18, rank211: 6, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "笔试 + 英文面试 + 综合考核",
    base5y: [358, 355, 348, 344, 346], uses408: false, retestRatio: "6:4", compRatio: "8.9:1", econBoost: 14,
  },
  {
    id: "bit", name: "北京理工大学", tier: "985", region: "京津冀", city: "北京", softRank: 15, qsRank: "QS #302", isSelfLine: true,
    strengths: ["计算机/自动化/车辆 A+", "国防军工与大厂双优", "AI 科研产出强劲"], friendly: 3,
    src: [64, 30, 6], cet6: 510, rank985: 20, rank211: 7, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英文自我介绍 + 专业面",
    base5y: [362, 358, 352, 348, 350], uses408: false, retestRatio: "6:4", compRatio: "9.0:1", econBoost: 6,
  },
  {
    id: "scu", name: "四川大学", tier: "985", region: "西南", city: "成都", softRank: 16, qsRank: "QS #336", isSelfLine: true,
    strengths: ["口腔医学/材料/网安强", "西南综合第一校", "成都宜居宜业"], friendly: 4,
    src: [52, 38, 10], cet6: 490, rank985: 30, rank211: 12, rankDn: 3, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业问答 + 英文测试 + 综合面",
    base5y: [352, 348, 342, 338, 340], uses408: false, retestRatio: "6:4", compRatio: "8.2:1", econBoost: 10,
  },
  {
    id: "seu", name: "东南大学", tier: "985", region: "长三角", city: "南京", softRank: 17, qsRank: "QS #428", isSelfLine: true,
    strengths: ["通信/电子/建筑 A+", "计算机/AI 极热门", "长三角就业口碑极佳"], friendly: 2,
    src: [68, 28, 4], cet6: 520, rank985: 18, rank211: 5, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试/笔试 + 英语 + 专业深挖",
    base5y: [368, 365, 358, 354, 356], uses408: true, retestRatio: "6:4", compRatio: "10.0:1", econBoost: 8,
  },
  {
    id: "tongji", name: "同济大学", tier: "985", region: "长三角", city: "上海", softRank: 18, qsRank: "QS #192", isSelfLine: true,
    strengths: ["计算机/软件/自动驾驶强", "土木/建筑/设计顶尖", "上海区位优势"], friendly: 3,
    src: [66, 29, 5], cet6: 530, rank985: 18, rank211: 6, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英文面 + 专业问答",
    base5y: [366, 362, 356, 350, 354], uses408: true, retestRatio: "5:5", compRatio: "9.8:1", econBoost: 10,
  },
  {
    id: "ruc", name: "中国人民大学", tier: "985", region: "京津冀", city: "北京", softRank: 19, qsRank: "QS #539", isSelfLine: true,
    strengths: ["经管金融/法学/新闻全国第一", "高瓴人工智能学院顶尖", "数据库强校"], friendly: 2,
    src: [78, 19, 3], cet6: 560, rank985: 10, rank211: 3, rankDn: 1, research: "极高",
    camp: "5-7 月夏令营 + 9 月预推免", format: "机试/专业笔试 + 英语 + 深度面试",
    base5y: [368, 365, 360, 356, 358], uses408: false, retestRatio: "6:4", compRatio: "11.5:1", econBoost: 24,
  },
  {
    id: "nku", name: "南开大学", tier: "985", region: "京津冀", city: "天津", softRank: 20, qsRank: "QS #377", isSelfLine: true,
    strengths: ["经管金融/数学 A+", "计算机/AI 科研强劲", "京津冀核心名校"], friendly: 3,
    src: [60, 33, 7], cet6: 510, rank985: 22, rank211: 8, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "笔试/机试 + 英文问答 + 综合面",
    base5y: [358, 355, 348, 344, 346], uses408: true, retestRatio: "6:4", compRatio: "8.6:1", econBoost: 16,
  },
  {
    id: "tju", name: "天津大学", tier: "985", region: "京津冀", city: "天津", softRank: 21, qsRank: "QS #269", isSelfLine: true,
    strengths: ["化工/仪器/机械 A+", "智算学部规模大实力强", "工科扎实"], friendly: 3,
    src: [58, 35, 7], cet6: 500, rank985: 24, rank211: 8, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英语听说 + 专业面",
    base5y: [358, 354, 348, 343, 346], uses408: false, retestRatio: "6:4", compRatio: "8.4:1", econBoost: 8,
  },
  {
    id: "sdu", name: "山东大学", tier: "985", region: "环渤海", city: "济南/青岛", softRank: 22, qsRank: "QS #316", isSelfLine: true,
    strengths: ["数学 A+ / 密码与网安强", "计算机/软件(青岛校区)", "综合实力雄厚"], friendly: 4,
    src: [50, 39, 11], cet6: 480, rank985: 32, rank211: 12, rankDn: 3, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英文面 + 综合面试",
    base5y: [350, 346, 340, 336, 338], uses408: true, retestRatio: "6:4", compRatio: "8.0:1", econBoost: 10,
  },
  {
    id: "nwpu", name: "西北工业大学", tier: "985", region: "西北", city: "西安", softRank: 23, qsRank: "QS #547", isSelfLine: true,
    strengths: ["航空航天航海三航顶尖", "计算机/软件/自动化 A", "国防科研院所直通"], friendly: 3,
    src: [56, 36, 8], cet6: 490, rank985: 26, rank211: 10, rankDn: 3, research: "高",
    camp: "6-7 月翱翔夏令营 + 9 月预推免", format: "专业笔试 + 英语 + 导师面",
    base5y: [355, 352, 346, 342, 344], uses408: false, retestRatio: "6:4", compRatio: "7.8:1", econBoost: 2,
  },
  {
    id: "xmu", name: "厦门大学", tier: "985", region: "珠三角", city: "厦门", softRank: 24, qsRank: "QS #362", isSelfLine: true,
    strengths: ["会计/金融/经管顶尖", "计算机/AI 东南名校", "校园环境全国闻名"], friendly: 3,
    src: [58, 34, 8], cet6: 520, rank985: 22, rank211: 8, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "笔试 + 英文面试 + 综合面试",
    base5y: [356, 352, 346, 342, 345], uses408: true, retestRatio: "6:4", compRatio: "9.0:1", econBoost: 18,
  },
  {
    id: "scut", name: "华南理工大学", tier: "985", region: "珠三角", city: "广州", softRank: 25, qsRank: "QS #385", isSelfLine: true,
    strengths: ["计算机/电信/自动化强", "大湾区华为腾讯校友极多", "就业薪酬高"], friendly: 3,
    src: [58, 34, 8], cet6: 510, rank985: 22, rank211: 8, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英文问答 + 专业深挖",
    base5y: [360, 356, 350, 346, 348], uses408: true, retestRatio: "6:4", compRatio: "9.4:1", econBoost: 10,
  },
  {
    id: "jlu", name: "吉林大学", tier: "985", region: "东北", city: "长春", softRank: 26, qsRank: "QS #474", isSelfLine: true,
    strengths: ["计算机/车辆/法学 A 档", "招生规模大上岸稳", "双非友好度高"], friendly: 4,
    src: [46, 40, 14], cet6: 460, rank985: 35, rank211: 15, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "综合面试 + 专业问答",
    base5y: [345, 342, 336, 332, 335], uses408: false, retestRatio: "6:4", compRatio: "7.2:1", econBoost: 10,
  },
  {
    id: "uestc", name: "电子科技大学", tier: "985", region: "西南", city: "成都", softRank: 27, qsRank: "QS #451", isSelfLine: true,
    strengths: ["电子科学与技术/通信 A+", "计算机 A 档", "互联网与芯片大厂摇篮"], friendly: 3,
    src: [56, 36, 8], cet6: 500, rank985: 24, rank211: 8, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试/笔试 + 英语 + 综合面试",
    base5y: [360, 356, 350, 346, 348], uses408: false, retestRatio: "6:4", compRatio: "9.2:1", econBoost: 2,
  },
  {
    id: "csu", name: "中南大学", tier: "985", region: "华中", city: "长沙", softRank: 28, qsRank: "QS #431", isSelfLine: true,
    strengths: ["计算机/冶金/轨道交通/湘雅", "长沙生活成本低", "保护一志愿"], friendly: 4,
    src: [50, 38, 12], cet6: 480, rank985: 30, rank211: 12, rankDn: 3, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英文面 + 综合面试",
    base5y: [352, 348, 342, 338, 340], uses408: false, retestRatio: "6:4", compRatio: "8.1:1", econBoost: 8,
  },
  {
    id: "dlut", name: "大连理工大学", tier: "985", region: "东北", city: "大连", softRank: 29, qsRank: "QS #448", isSelfLine: true,
    strengths: ["机械/化工/软件工程强", "开发区软件学院规模大", "性价比突出"], friendly: 4,
    src: [48, 40, 12], cet6: 480, rank985: 32, rank211: 12, rankDn: 3, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 综合面试",
    base5y: [348, 345, 338, 334, 336], uses408: false, retestRatio: "6:4", compRatio: "7.5:1", econBoost: 4,
  },
  {
    id: "ecnu", name: "华东师范大学", tier: "985", region: "长三角", city: "上海", softRank: 30, qsRank: "QS #511", isSelfLine: false,
    strengths: ["软件工程 A / 数据科学强", "上海区位优势", "教育/经管/心理顶尖"], friendly: 3,
    src: [56, 35, 9], cet6: 510, rank985: 24, rank211: 9, rankDn: 3, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英语口语 + 科研问答",
    base5y: [356, 352, 346, 342, 345], uses408: true, retestRatio: "6:4", compRatio: "8.8:1", econBoost: 12,
  },
  {
    id: "hnu", name: "湖南大学", tier: "985", region: "华中", city: "长沙", softRank: 31, qsRank: "QS #469", isSelfLine: true,
    strengths: ["计算机/超算中心", "机械/经管金融/设计强", "岳麓书院底蕴深"], friendly: 4,
    src: [48, 40, 12], cet6: 480, rank985: 32, rank211: 12, rankDn: 3, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "笔试 + 英语 + 综合面",
    base5y: [350, 346, 340, 336, 338], uses408: false, retestRatio: "6:4", compRatio: "7.9:1", econBoost: 10,
  },
  {
    id: "cau", name: "中国农业大学", tier: "985", region: "京津冀", city: "北京", softRank: 32, qsRank: "QS #484", isSelfLine: true,
    strengths: ["农业工程/生物信息顶尖", "北京 985 计算机性价比高", "智慧农业 AI"], friendly: 4,
    src: [48, 40, 12], cet6: 480, rank985: 32, rank211: 12, rankDn: 3, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业面 + 英语听说",
    base5y: [345, 342, 336, 332, 334], uses408: false, retestRatio: "6:4", compRatio: "7.0:1", econBoost: 8,
  },
  {
    id: "cqu", name: "重庆大学", tier: "985", region: "西南", city: "重庆", softRank: 33, qsRank: "QS #489", isSelfLine: true,
    strengths: ["电气/机械/建筑老八校", "计算机/大数据发展快", "西南性价比高"], friendly: 4,
    src: [46, 40, 14], cet6: 470, rank985: 35, rank211: 14, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 专业综合面",
    base5y: [348, 344, 338, 334, 336], uses408: false, retestRatio: "6:4", compRatio: "7.6:1", econBoost: 8,
  },
  {
    id: "lzu", name: "兰州大学", tier: "985", region: "西北", city: "兰州", softRank: 34, qsRank: "QS #700+", isSelfLine: true,
    strengths: ["基础学科/化学/生态顶尖", "985 性价比与双非友好度极高", "学风淳朴"], friendly: 5,
    src: [35, 42, 23], cet6: 450, rank985: 45, rank211: 20, rankDn: 6, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "专业课问答 + 英语面试",
    base5y: [332, 328, 322, 318, 320], uses408: false, retestRatio: "6:4", compRatio: "5.8:1", econBoost: 6,
  },
  {
    id: "neu", name: "东北大学", tier: "985", region: "东北", city: "沈阳/秦皇岛", softRank: 35, qsRank: "QS #680+", isSelfLine: true,
    strengths: ["控制/自动化 A+", "计算机/软件工程 A-", "互联网就业极强"], friendly: 4,
    src: [45, 41, 14], cet6: 470, rank985: 35, rank211: 14, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业综合面 + 英语",
    base5y: [348, 344, 338, 334, 336], uses408: false, retestRatio: "6:4", compRatio: "7.6:1", econBoost: 4,
  },
  {
    id: "ouc", name: "中国海洋大学", tier: "985", region: "环渤海", city: "青岛", softRank: 36, qsRank: "QS #800+", isSelfLine: false,
    strengths: ["海洋科学/水产 A+", "计算机/AI(青岛宜居)", "985 考研上岸友好"], friendly: 5,
    src: [38, 42, 20], cet6: 460, rank985: 42, rank211: 18, rankDn: 5, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "综合面试 + 英语口语",
    base5y: [338, 335, 328, 324, 326], uses408: true, retestRatio: "6:4", compRatio: "6.4:1", econBoost: 8,
  },
  {
    id: "nwafu", name: "西北农林科技大学", tier: "985", region: "西北", city: "杨凌", softRank: 37, qsRank: "QS #900+", isSelfLine: false,
    strengths: ["农林生科强校", "985 门槛最友好之一", "双非逆袭 985 优选"], friendly: 5,
    src: [30, 44, 26], cet6: 440, rank985: 50, rank211: 22, rankDn: 8, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "综合面试 + 专业问答",
    base5y: [326, 322, 316, 312, 315], uses408: false, retestRatio: "6:4", compRatio: "5.2:1", econBoost: 4,
  },
  {
    id: "muc", name: "中央民族大学", tier: "985", region: "京津冀", city: "北京", softRank: 38, qsRank: "QS #1000+", isSelfLine: false,
    strengths: ["北京海淀核心 985", "法学/新闻/经管特色强", "计算机上岸难度适中"], friendly: 4,
    src: [40, 42, 18], cet6: 460, rank985: 40, rank211: 16, rankDn: 5, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "专业笔试 + 综合面试",
    base5y: [338, 335, 328, 325, 328], uses408: false, retestRatio: "6:4", compRatio: "6.8:1", econBoost: 12,
  },
  {
    id: "nudt", name: "国防科技大学", tier: "985", region: "华中", city: "长沙", softRank: 39, qsRank: "军工顶尖", isSelfLine: false,
    strengths: ["计算机/软件/系统科学 A+", "天河超算发源地", "科研经费与平台极强"], friendly: 3,
    src: [64, 30, 6], cet6: 500, rank985: 20, rank211: 7, rankDn: 2, research: "极高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业考核 + 政治审查 + 深度面试",
    base5y: [358, 355, 348, 344, 346], uses408: false, retestRatio: "6:4", compRatio: "7.5:1", econBoost: 0,
  },

  // === 25 所头部热门 211 高校 ===
  {
    id: "bupt", name: "北京邮电大学", tier: "211", region: "京津冀", city: "北京", softRank: 40,
    strengths: ["信息与通信 A+", "计算机 A / 互联网大厂收割机", "就业薪资比肩中九"], friendly: 4,
    src: [26, 56, 18], cet6: 500, rank985: 30, rank211: 10, rankDn: 3, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英语 + 专业综合面",
    base5y: [360, 356, 348, 342, 345], uses408: true, retestRatio: "6:4", compRatio: "10.5:1", econBoost: 4,
  },
  {
    id: "xidian", name: "西安电子科技大学", tier: "211", region: "西北", city: "西安", softRank: 41,
    strengths: ["电子/通信 A+", "计算机/网安 A-", "华为/芯片/大厂王牌 211"], friendly: 4,
    src: [22, 58, 20], cet6: 480, rank985: 35, rank211: 12, rankDn: 4, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英文问答 + 专业面",
    base5y: [355, 350, 344, 338, 341], uses408: false, retestRatio: "6:4", compRatio: "9.2:1", econBoost: 0,
  },
  {
    id: "nuaa", name: "南京航空航天大学", tier: "211", region: "长三角", city: "南京", softRank: 42,
    strengths: ["航空宇航/力学/控制 A-", "计算机/软件长三角就业强"], friendly: 4,
    src: [24, 56, 20], cet6: 480, rank985: 35, rank211: 12, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 专业面",
    base5y: [350, 346, 340, 336, 338], uses408: false, retestRatio: "6:4", compRatio: "8.2:1", econBoost: 4,
  },
  {
    id: "njust", name: "南京理工大学", tier: "211", region: "长三角", city: "南京", softRank: 43,
    strengths: ["兵器/计算机视觉(PCA实验室)", "自动化/机械强", "南京工科双雄"], friendly: 4,
    src: [24, 55, 21], cet6: 480, rank985: 35, rank211: 12, rankDn: 4, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 综合面试",
    base5y: [348, 344, 338, 334, 336], uses408: false, retestRatio: "6:4", compRatio: "8.0:1", econBoost: 4,
  },
  {
    id: "suda", name: "苏州大学", tier: "211", region: "长三角", city: "苏州", softRank: 44,
    strengths: ["计算机/NLP/材料强", "苏州工业园区产业转化极佳", "科研排名高"], friendly: 5,
    src: [18, 52, 30], cet6: 460, rank985: 40, rank211: 18, rankDn: 5, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "综合面试 + 英语听说",
    base5y: [344, 340, 334, 330, 332], uses408: false, retestRatio: "6:4", compRatio: "7.8:1", econBoost: 10,
  },
  {
    id: "sufe", name: "上海财经大学", tier: "211", region: "长三角", city: "上海", softRank: 45,
    strengths: ["应用经济学/金融/会计全国顶尖", "陆家嘴投行券商直通", "数据科学强"], friendly: 3,
    src: [48, 42, 10], cet6: 540, rank985: 18, rank211: 5, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "数理/经管笔试 + 英文面",
    base5y: [350, 346, 342, 338, 340], uses408: false, retestRatio: "6:4", compRatio: "11.0:1", econBoost: 28,
  },
  {
    id: "cufe", name: "中央财经大学", tier: "211", region: "京津冀", city: "北京", softRank: 46,
    strengths: ["应用经济学 A+", "金融/精算/金融科技顶尖", "北京金融圈人脉广"], friendly: 3,
    src: [44, 44, 12], cet6: 530, rank985: 20, rank211: 6, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "笔试 + 英文面 + 综合面",
    base5y: [346, 342, 338, 334, 336], uses408: false, retestRatio: "6:4", compRatio: "10.5:1", econBoost: 26,
  },
  {
    id: "cupl", name: "中国政法大学", tier: "211", region: "京津冀", city: "北京", softRank: 47,
    strengths: ["法学 A+ 全国并列第一", "红圈所与政法系统核心", "新闻/经管特色"], friendly: 3,
    src: [40, 45, 15], cet6: 520, rank985: 22, rank211: 7, rankDn: 2, research: "高",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业笔试 + 综合面试",
    base5y: [340, 338, 334, 330, 332], uses408: false, retestRatio: "6:4", compRatio: "10.8:1", econBoost: 24,
  },
  {
    id: "bjtu", name: "北京交通大学", tier: "211", region: "京津冀", city: "北京", softRank: 48,
    strengths: ["交通运输 A+ / 计算机 A-", "北京头部 211 互联网就业强"], friendly: 4,
    src: [22, 58, 20], cet6: 480, rank985: 35, rank211: 12, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "机试 + 英文面 + 专业问答",
    base5y: [348, 345, 338, 334, 337], uses408: false, retestRatio: "6:4", compRatio: "8.5:1", econBoost: 8,
  },
  {
    id: "ustb", name: "北京科技大学", tier: "211", region: "京津冀", city: "北京", softRank: 49,
    strengths: ["冶金/材料 A+ / 人工智能强", "海淀学院路区位优势", "学风务实"], friendly: 4,
    src: [20, 58, 22], cet6: 470, rank985: 38, rank211: 14, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "综合面试 + 英语听说",
    base5y: [344, 340, 334, 330, 333], uses408: false, retestRatio: "6:4", compRatio: "7.8:1", econBoost: 6,
  },
  {
    id: "ecust", name: "华东理工大学", tier: "211", region: "长三角", city: "上海", softRank: 50,
    strengths: ["化工 A+ / 自动化与计算机强", "上海 211 性价比高"], friendly: 4,
    src: [20, 56, 24], cet6: 470, rank985: 38, rank211: 15, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业笔试 + 英语面",
    base5y: [345, 342, 336, 332, 335], uses408: true, retestRatio: "6:4", compRatio: "8.0:1", econBoost: 8,
  },
  {
    id: "shu", name: "上海大学", tier: "211", region: "长三角", city: "上海", softRank: 51,
    strengths: ["上海综合 211 / 计算机与 AI 扩招多", "双非友好度极高", "就业地域好"], friendly: 5,
    src: [14, 52, 34], cet6: 450, rank985: 45, rank211: 20, rankDn: 6, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "上机/综合面试",
    base5y: [340, 336, 330, 326, 328], uses408: false, retestRatio: "6:4", compRatio: "7.5:1", econBoost: 10,
  },
  {
    id: "whut", name: "武汉理工大学", tier: "211", region: "华中", city: "武汉", softRank: 52,
    strengths: ["材料 A+ / 车辆与计算机强", "华中头部工科 211", "就业率稳居前列"], friendly: 4,
    src: [18, 56, 26], cet6: 460, rank985: 40, rank211: 16, rankDn: 5, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "综合面试 + 专业问答",
    base5y: [342, 338, 332, 328, 330], uses408: false, retestRatio: "6:4", compRatio: "7.6:1", econBoost: 6,
  },
  {
    id: "hfut", name: "合肥工业大学", tier: "211", region: "长三角", city: "合肥", softRank: 53,
    strengths: ["管理科学与工程 A / 车辆与计算机强", "合肥科创与新能源产业直通"], friendly: 5,
    src: [15, 55, 30], cet6: 450, rank985: 45, rank211: 18, rankDn: 6, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "专业面 + 英语听说",
    base5y: [340, 336, 330, 326, 328], uses408: false, retestRatio: "6:4", compRatio: "7.4:1", econBoost: 8,
  },
  {
    id: "swjtu", name: "西南交通大学", tier: "211", region: "西南", city: "成都", softRank: 54,
    strengths: ["交通运输 A+ / 计算机与自动化强", "成都头部 211"], friendly: 5,
    src: [16, 54, 30], cet6: 450, rank985: 45, rank211: 18, rankDn: 6, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "机试 + 综合面试",
    base5y: [338, 335, 328, 324, 326], uses408: false, retestRatio: "6:4", compRatio: "7.2:1", econBoost: 6,
  },
  {
    id: "jnu", name: "暨南大学", tier: "211", region: "珠三角", city: "广州", softRank: 55,
    strengths: ["新闻传播/经管金融/网安强", "大湾区名企认可度高", "国际化氛围浓"], friendly: 4,
    src: [20, 52, 28], cet6: 470, rank985: 38, rank211: 15, rankDn: 5, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "专业面 + 英语口语",
    base5y: [342, 338, 332, 328, 331], uses408: false, retestRatio: "6:4", compRatio: "8.2:1", econBoost: 14,
  },
  {
    id: "heu", name: "哈尔滨工程大学", tier: "211", region: "东北", city: "哈尔滨", softRank: 56,
    strengths: ["国防七子 / 船海核与控制 A+", "计算机/AI 军工与大厂双优"], friendly: 5,
    src: [16, 54, 30], cet6: 450, rank985: 45, rank211: 18, rankDn: 6, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "专业问答 + 英语",
    base5y: [336, 332, 326, 322, 325], uses408: false, retestRatio: "6:4", compRatio: "6.8:1", econBoost: 2,
  },
  {
    id: "zzu", name: "郑州大学", tier: "211", region: "华中", city: "郑州", softRank: 57,
    strengths: ["中原第一校 / 临床/材料/计算机规模大", "对本省及双非考生极友好"], friendly: 5,
    src: [12, 48, 40], cet6: 440, rank985: 50, rank211: 22, rankDn: 8, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "综合面试 + 英语听说",
    base5y: [332, 328, 322, 318, 320], uses408: false, retestRatio: "6:4", compRatio: "6.5:1", econBoost: 8,
  },
  {
    id: "zuel", name: "中南财经政法大学", tier: "211", region: "华中", city: "武汉", softRank: 58,
    strengths: ["财经政法双王牌", "法学/会计/金融华中领军"], friendly: 4,
    src: [22, 54, 24], cet6: 480, rank985: 35, rank211: 12, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业笔试 + 英语面",
    base5y: [334, 330, 325, 322, 324], uses408: false, retestRatio: "6:4", compRatio: "8.8:1", econBoost: 22,
  },
  {
    id: "swufe", name: "西南财经大学", tier: "211", region: "西南", city: "成都", softRank: 59,
    strengths: ["金融学/会计/金融科技顶尖", "西南金融界黄埔军校"], friendly: 4,
    src: [24, 54, 22], cet6: 490, rank985: 32, rank211: 12, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "专业面 + 英语",
    base5y: [332, 328, 324, 320, 322], uses408: false, retestRatio: "6:4", compRatio: "8.5:1", econBoost: 24,
  },
  {
    id: "cuc", name: "中国传媒大学", tier: "211", region: "京津冀", city: "北京", softRank: 60,
    strengths: ["新闻传播/戏剧影视 A+ 全国第一", "数字媒体技术与智能媒体强"], friendly: 4,
    src: [24, 52, 24], cet6: 490, rank985: 35, rank211: 12, rankDn: 4, research: "中",
    camp: "6-7 月夏令营 + 9 月预推免", format: "作品集/专业面 + 英语",
    base5y: [336, 332, 328, 324, 326], uses408: false, retestRatio: "5:5", compRatio: "9.2:1", econBoost: 20,
  },
  {
    id: "dhu", name: "东华大学", tier: "211", region: "长三角", city: "上海", softRank: 61,
    strengths: ["纺织/材料/设计顶尖", "上海 211 计算机与自动化上岸稳"], friendly: 5,
    src: [14, 52, 34], cet6: 450, rank985: 45, rank211: 20, rankDn: 6, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "综合面试 + 英语",
    base5y: [336, 332, 326, 322, 325], uses408: false, retestRatio: "6:4", compRatio: "7.0:1", econBoost: 6,
  },
  {
    id: "hhu", name: "河海大学", tier: "211", region: "长三角", city: "南京", softRank: 62,
    strengths: ["水利工程 A+ 全国第一", "计算机/物联网南京就业稳"], friendly: 5,
    src: [15, 53, 32], cet6: 450, rank985: 45, rank211: 20, rankDn: 6, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "专业面 + 英语听说",
    base5y: [338, 334, 328, 324, 326], uses408: false, retestRatio: "6:4", compRatio: "7.1:1", econBoost: 6,
  },
  {
    id: "jiangnan", name: "江南大学", tier: "211", region: "长三角", city: "无锡", softRank: 63,
    strengths: ["食品/轻工/工业设计 A+", "人工智能与计算机长三角性价比高"], friendly: 5,
    src: [12, 50, 38], cet6: 440, rank985: 48, rank211: 22, rankDn: 7, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "综合面试 + 英语",
    base5y: [332, 328, 322, 318, 320], uses408: false, retestRatio: "6:4", compRatio: "6.6:1", econBoost: 6,
  },
  {
    id: "nwu", name: "西北大学", tier: "211", region: "西北", city: "西安", softRank: 64,
    strengths: ["考古/地质/经管强校", "软件与计算机西北 211 上岸友好"], friendly: 5,
    src: [12, 48, 40], cet6: 440, rank985: 50, rank211: 22, rankDn: 8, research: "中",
    camp: "7 月夏令营 + 9 月预推免", format: "专业问答 + 英语",
    base5y: [328, 324, 318, 314, 316], uses408: false, retestRatio: "6:4", compRatio: "6.2:1", econBoost: 12,
  },
];

export const UNIVERSITIES_985_211: UniversityRecord[] = RAW_SEEDS.map((r) => {
  const eb = r.econBoost ?? 8;
  return {
    id: r.id,
    name: r.name,
    tier: r.tier,
    region: r.region,
    city: r.city,
    softRank: r.softRank,
    qsRank: r.qsRank,
    isSelfLine: Boolean(r.isSelfLine),
    strengths: r.strengths,
    doubleNonFriendly: r.friendly,
    baoyanSourceRatio: {
      c9Or985: r.src[0],
      tier211: r.src[1],
      doubleNon: r.src[2],
    },
    baoyanThreshold: {
      minRankPct985: r.rank985,
      minRankPct211: r.rank211,
      minRankPctDoubleNon: r.rankDn,
      cet6Target: r.cet6,
      researchWeight: r.research,
      campWindow: r.camp,
      examFormat: r.format,
    },
    kaoyanBaseLine: r.base5y,
    kaoyanExamSpec: {
      uses408: r.uses408,
      subjects: r.uses408 ? "政治 / 英一 / 数一 / 408 统考" : "政治 / 英一或英二 / 数一或数二 / 院校自命题",
      retestRatio: r.retestRatio,
      compRatio: r.compRatio,
    },
    majorOffsets: {
      "计算机与软件": 0,
      "人工智能与数据科学": 4,
      "电子信息与通信": -4,
      "经管与金融": eb,
      "机械与自动化": -14,
      "法学与新闻传播": Math.max(6, eb - 2),
    },
  };
});

/**
 * 仅返回经过逐条官方核验的 2022-2026 分数数组（缺年返回 null，绝不用固定偏移量生成虚假历年原值）
 */
export function getKaoyanFiveYearScores(
  uni: UniversityRecord,
  major: MajorCategory
): (number | null)[] {
  return getVerifiedKaoyanYearSeries(uni.id, major);
}
