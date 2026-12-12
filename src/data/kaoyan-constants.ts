/**
 * Lightweight Kaoyan & Track Static Constants + Pure Helpers (< 4 KB)
 * Decouples client bundles from the 1.46 MB `kaoyan-program-cutoffs.ts` dataset.
 */

import type {
  KaoyanProgramCutoff,
} from "@/data/universities-985-211";
import type {
  DegreeTypeFilter,
  DepartmentProgramGroup,
} from "@/lib/kaoyan-major-search";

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

export const KAOYAN_UNIVERSITY_REGIONS = ["华北", "东南", "华南"] as const;
export type KaoyanUniversityRegion =
  | UniversityRegion
  | (typeof KAOYAN_UNIVERSITY_REGIONS)[number];

export const KAOYAN_YEARS = ["2022", "2023", "2024", "2025", "2026"] as const;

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

export const HOT_MAJOR_SEARCH_CHIPS: string[] = [
  "计算机科学与技术",
  "软件工程",
  "电子信息",
  "人工智能",
  "金融",
  "应用统计",
  "法学",
  "控制工程",
  "机械工程",
  "电气工程",
  "临床医学",
  "数学",
];

export interface KaoyanLiteUniversity {
  id: string;
  name: string;
  tier: UniversityTier;
  region: KaoyanUniversityRegion;
  city: string;
  isSelfLine: boolean;
  strengths: string[];
  softRank?: number;
  officialAdmissionsUrl?: string;
}

/** Pre-verified snapshot metrics for lightweight dashboard cards (kept in sync with npm run bench) */
export const WORKSPACE_TRACK_CATALOG_SNAPSHOT = {
  kaoyanDirectorySchoolCount: 116,
  kaoyanThreeYearOfficialSchoolCount: 116,
  kaoyanTotalRecordCount: 8357,
  kaogongPositionCount: 36,
  kaogongInterviewQuestionCount: 24,
  abroadRegionCount: 6,
  abroadUniversityCount: 24,
  lastVerifiedDate: "2026-04-01",
} as const;

function normalizeDir(direction: string): string {
  const s = (direction || "").trim();
  return !s || s === "不区分研究方向" || s === "00 不区分研究方向" ? "" : s;
}

export function getKaoyanProgramKeyLite(cutoff: KaoyanProgramCutoff): string {
  return JSON.stringify([
    cutoff.universityId,
    cutoff.department.replace(/\s+/g, ""),
    cutoff.departmentCode ?? "",
    cutoff.majorCode || cutoff.majorName,
    normalizeDir(cutoff.direction),
    cutoff.degreeType,
    cutoff.studyMode,
    cutoff.lineType,
  ]);
}

export function getKaoyanYearSeriesLite(
  programRows: KaoyanProgramCutoff[]
): (number | null)[] {
  return KAOYAN_YEARS.map(
    (year) =>
      programRows.find((row) => String(row.year) === year)?.cutoffScore ?? null
  );
}

export function groupSchoolProgramsByDepartmentLite(
  programs: Map<string, KaoyanProgramCutoff>,
  allCutoffs: KaoyanProgramCutoff[],
  filter?: { query?: string; degreeType?: DegreeTypeFilter }
): DepartmentProgramGroup[] {
  const q = (filter?.query || "").trim().toLowerCase();
  const degree = filter?.degreeType ?? "all";
  const byDept = new Map<string, DepartmentProgramGroup>();

  for (const [programKey, sample] of programs.entries()) {
    if (degree !== "all" && sample.degreeType !== degree) continue;
    const deptLabel =
      [sample.departmentCode, sample.department].filter(Boolean).join(" ").trim() ||
      "研究生院";
    if (q) {
      const hay =
        `${deptLabel} ${sample.majorCode} ${sample.majorName} ${sample.direction} ${sample.degreeType}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const matching = allCutoffs
      .filter((c) => getKaoyanProgramKeyLite(c) === programKey)
      .sort((a, b) => b.year - a.year);
    const years = Array.from(new Set(matching.map((m) => m.year)));
    const latestScore = matching[0]?.cutoffScore ?? sample.cutoffScore;

    const group = byDept.get(deptLabel) ?? {
      departmentLabel: deptLabel,
      programs: [],
    };
    group.programs.push({ programKey, sample, years, latestScore });
    byDept.set(deptLabel, group);
  }

  return Array.from(byDept.values()).sort((a, b) => {
    const aGen = a.departmentLabel === "研究生院" ? 1 : 0;
    const bGen = b.departmentLabel === "研究生院" ? 1 : 0;
    if (aGen !== bGen) return aGen - bGen;
    return (
      b.programs.length - a.programs.length ||
      a.departmentLabel.localeCompare(b.departmentLabel, "zh-CN")
    );
  });
}
