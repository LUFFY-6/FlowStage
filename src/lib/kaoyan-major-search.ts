import {
  KAOYAN_UNIVERSITIES,
  getOfficialAdmissionsUrl,
} from "@/data/kaoyan-university-directory";
import {
  getKaoyanCutoffs,
  getKaoyanProgramKey,
  type KaoyanProgramCutoff,
  type UniversityTier,
} from "@/data/universities-985-211";

export type DegreeTypeFilter = "all" | "学术硕士" | "专业硕士";
export type TierFilter = "all" | UniversityTier;

export interface MajorSynonymGroup {
  canonical: string;
  aliases: string[];
  codes: string[];
}

/**
 * 跨校专业叫法与 6 位专业代码同义词映射表
 * 解决不同高校对同一方向命名和代码不统一的问题（例如清华 085400 电子信息（01 计算机）、中科大软件学院 085405 软件工程、浙大 085404 计算机技术）
 */
export const MAJOR_SYNONYM_GROUPS: MajorSynonymGroup[] = [
  {
    canonical: "计算机",
    aliases: ["计算机", "计算机科学与技术", "计算机技术", "计科", "cs"],
    codes: ["081200", "0812", "085404"],
  },
  {
    canonical: "软件工程",
    aliases: ["软件工程", "软件", "智能软件工程", "软工"],
    codes: ["083500", "0835", "085405"],
  },
  {
    canonical: "人工智能",
    aliases: ["人工智能", "智能科学与技术", "大模型", "机器学习", "ai"],
    codes: ["140500", "085410", "0812J1"],
  },
  {
    canonical: "电子信息",
    aliases: ["电子信息", "新一代电子信息技术", "通信工程", "信息与通信工程", "集成电路"],
    codes: ["085400", "085401", "085402", "085403", "081000", "080900"],
  },
  {
    canonical: "网络空间安全",
    aliases: ["网络空间安全", "网络安全", "网络与信息安全", "信息安全", "网安"],
    codes: ["083900", "085412"],
  },
  {
    canonical: "大数据",
    aliases: ["大数据", "大数据技术与工程", "数据科学"],
    codes: ["085411"],
  },
  {
    canonical: "金融",
    aliases: ["金融", "金融学", "金融科技", "金专", "应用经济学"],
    codes: ["025100", "020204", "020200"],
  },
  {
    canonical: "应用统计",
    aliases: ["应用统计", "统计学", "统计"],
    codes: ["025200", "071400"],
  },
  {
    canonical: "法学",
    aliases: ["法学", "法律", "法律硕士", "法硕"],
    codes: ["030100", "035101", "035102"],
  },
  {
    canonical: "自动化",
    aliases: ["自动化", "控制科学与工程", "控制工程"],
    codes: ["081100", "085406"],
  },
  {
    canonical: "数学",
    aliases: ["数学", "应用数学", "计算数学", "基础数学"],
    codes: ["070100"],
  },
  {
    canonical: "机械",
    aliases: ["机械", "机械工程", "智能制造"],
    codes: ["080200", "085501"],
  },
  {
    canonical: "电气",
    aliases: ["电气", "电气工程", "能源动力"],
    codes: ["080800", "085801"],
  },
];

export const HOT_MAJOR_SEARCH_CHIPS = [
  "计算机",
  "软件工程",
  "人工智能",
  "电子信息",
  "网络空间安全",
  "金融",
  "应用统计",
  "法学",
  "自动化",
  "数学",
] as const;

export interface ExpandedMajorQuery {
  raw: string;
  terms: string[];
  codes: string[];
  matchedCanonical: string | null;
}

/**
 * 展开用户输入的专业关键词或代码，兼容跨校不同叫法与 4-6 位代码
 */
export function expandMajorQuery(rawQuery: string): ExpandedMajorQuery {
  const clean = rawQuery.trim().toLowerCase();
  if (!clean) {
    return { raw: "", terms: [], codes: [], matchedCanonical: null };
  }

  const terms = new Set<string>([clean]);
  const codes = new Set<string>();
  let matchedCanonical: string | null = null;

  // Extract explicit 4-6 digit major codes (stripping 4-digit years like 2024/2025/2026)
  const withoutYears = clean.replace(/20[12]\d/g, " ");
  const codeMatches = withoutYears.match(/(?<!\d)\d{4,6}[a-z]?\d?(?!\d)/gi) ?? [];
  for (const cm of codeMatches) {
    codes.add(cm.toLowerCase());
  }

  for (const group of MAJOR_SYNONYM_GROUPS) {
    const aliasHit = group.aliases.some(
      (a) => clean.includes(a.toLowerCase()) || a.toLowerCase().includes(clean)
    );
    const codeHit = group.codes.some(
      (c) => codes.has(c.toLowerCase()) || withoutYears.includes(c.toLowerCase())
    );
    if (aliasHit || codeHit) {
      if (!matchedCanonical) matchedCanonical = group.canonical;
      for (const a of group.aliases) terms.add(a.toLowerCase());
      for (const c of group.codes) codes.add(c.toLowerCase());
    }
  }

  return {
    raw: clean,
    terms: Array.from(terms),
    codes: Array.from(codes),
    matchedCanonical,
  };
}

export function cutoffMatchesMajorQuery(
  cutoff: KaoyanProgramCutoff,
  expanded: ExpandedMajorQuery
): boolean {
  if (!expanded.raw) return true;
  const codeLower = (cutoff.majorCode || "").trim().toLowerCase();
  const hay = [
    cutoff.departmentCode || "",
    cutoff.department || "",
    cutoff.majorCode || "",
    cutoff.majorName || "",
    cutoff.direction || "",
    cutoff.degreeType || "",
  ]
    .join(" ")
    .toLowerCase();

  // Direct raw substring match in department / major / direction
  if (hay.includes(expanded.raw)) return true;

  // Code prefix/exact match (only >= 4 char codes to prevent 2-digit collision)
  if (codeLower.length >= 4) {
    for (const c of expanded.codes) {
      if (c.length >= 4 && (codeLower === c || codeLower.startsWith(c))) {
        return true;
      }
    }
  }

  // Synonym term match against majorName / direction / department
  for (const term of expanded.terms) {
    if (term.length >= 2 && hay.includes(term)) {
      return true;
    }
  }

  return false;
}

export interface SchoolMajorCrossRow {
  rowKey: string;
  universityId: string;
  universityName: string;
  tier: UniversityTier;
  city: string;
  region: string;
  isSelfLine: boolean;
  officialAdmissionsUrl: string;
  programKey: string;
  departmentCode?: string;
  department: string;
  majorCode: string;
  majorName: string;
  direction: string;
  degreeType: "专业硕士" | "学术硕士";
  studyMode?: string;
  lineType: KaoyanProgramCutoff["lineType"];
  sourceType: KaoyanProgramCutoff["sourceType"];
  latestYear: number;
  latestScore: number;
  scoresByYear: Partial<Record<number, number>>;
  latestRecord: KaoyanProgramCutoff;
  records: KaoyanProgramCutoff[];
}

export interface CrossSchoolMajorSearchParams {
  query: string;
  tier?: TierFilter;
  degreeType?: DegreeTypeFilter;
  year?: "all" | 2026 | 2025 | 2024;
  deptLineOnly?: boolean;
  sortBy?: "score_asc" | "score_desc" | "tier";
  limit?: number;
}

/**
 * 反向检索：按专业名称/6位代码搜索并横向对比招收该专业的 985 / 211 高校
 * 严格遵循零作假原则：不将国家线占位记录混入跨校专业对比列表
 */
export function searchSchoolsByMajor(
  params: CrossSchoolMajorSearchParams
): {
  expanded: ExpandedMajorQuery;
  rows: SchoolMajorCrossRow[];
  totalMatchedCount: number;
} {
  const expanded = expandMajorQuery(params.query || "");
  const tierFilter = params.tier ?? "all";
  const degreeFilter = params.degreeType ?? "all";
  const yearFilter = params.year ?? "all";
  const deptLineOnly = params.deptLineOnly ?? false;
  const sortBy = params.sortBy ?? "tier";

  const rows: SchoolMajorCrossRow[] = [];

  for (const uni of KAOYAN_UNIVERSITIES) {
    if (tierFilter !== "all" && uni.tier !== tierFilter) continue;

    const allCutoffs = getKaoyanCutoffs(uni.id, "全部专业", false);
    // Group by unique programKey within this school
    const grouped = new Map<string, KaoyanProgramCutoff[]>();

    for (const c of allCutoffs) {
      // Never mix generic national baseline placeholders into major-to-school search
      if (c.lineType === "national") continue;
      if (deptLineOnly && c.lineType !== "department_cutoff") continue;
      if (degreeFilter !== "all" && c.degreeType !== degreeFilter) continue;
      if (yearFilter !== "all" && c.year !== yearFilter) continue;
      if (!cutoffMatchesMajorQuery(c, expanded)) continue;

      const pk = getKaoyanProgramKey(c);
      const list = grouped.get(pk) ?? [];
      list.push(c);
      grouped.set(pk, list);
    }

    for (const [programKey, recs] of grouped.entries()) {
      const sorted = [...recs].sort((a, b) => b.year - a.year);
      const latest = sorted[0];
      if (!latest) continue;

      const scoresByYear: Partial<Record<number, number>> = {};
      for (const r of sorted) {
        if (scoresByYear[r.year] === undefined) {
          scoresByYear[r.year] = r.cutoffScore;
        }
      }

      rows.push({
        rowKey: `${uni.id}::${programKey}`,
        universityId: uni.id,
        universityName: uni.name,
        tier: uni.tier,
        city: uni.city,
        region: uni.region,
        isSelfLine: uni.isSelfLine,
        officialAdmissionsUrl: getOfficialAdmissionsUrl(uni.id),
        programKey,
        departmentCode: latest.departmentCode,
        department: latest.department,
        majorCode: latest.majorCode,
        majorName: latest.majorName,
        direction: latest.direction,
        degreeType: latest.degreeType,
        studyMode: latest.studyMode,
        lineType: latest.lineType,
        sourceType: latest.sourceType,
        latestYear: latest.year,
        latestScore: latest.cutoffScore,
        scoresByYear,
        latestRecord: latest,
        records: sorted,
      });
    }
  }

  rows.sort((a, b) => {
    // Always prefer department_cutoff over university_basic when scores/tiers tie
    if (sortBy === "score_asc") {
      return a.latestScore - b.latestScore || (a.tier === "985" ? -1 : 1);
    }
    if (sortBy === "score_desc") {
      return b.latestScore - a.latestScore || (a.tier === "985" ? -1 : 1);
    }
    // Default: 985 first -> department_cutoff first -> official first -> latestYear desc -> score desc
    if (a.tier !== b.tier) return a.tier === "985" ? -1 : 1;
    if (a.lineType !== b.lineType) {
      return a.lineType === "department_cutoff" ? -1 : 1;
    }
    if (a.sourceType !== b.sourceType) {
      return a.sourceType === "official" ? -1 : 1;
    }
    if (b.latestYear !== a.latestYear) return b.latestYear - a.latestYear;
    return b.latestScore - a.latestScore;
  });

  const totalMatchedCount = rows.length;
  const limited = params.limit ? rows.slice(0, params.limit) : rows;
  return { expanded, rows: limited, totalMatchedCount };
}

export interface DepartmentProgramGroup {
  departmentLabel: string;
  programs: {
    programKey: string;
    sample: KaoyanProgramCutoff;
    years: number[];
    latestScore: number;
  }[];
}

/**
 * 正向分组：将某所高校内的全部专业按「院系 → 专业 + 学硕/专硕」分组，供深色自定义选择器展示
 */
export function groupSchoolProgramsByDepartment(
  programs: Map<string, KaoyanProgramCutoff>,
  allCutoffs: KaoyanProgramCutoff[],
  filter?: { query?: string; degreeType?: DegreeTypeFilter }
): DepartmentProgramGroup[] {
  const q = (filter?.query || "").trim().toLowerCase();
  const degree = filter?.degreeType ?? "all";

  const byDept = new Map<string, DepartmentProgramGroup>();

  for (const [programKey, sample] of programs.entries()) {
    if (degree !== "all" && sample.degreeType !== degree) continue;

    const deptLabel = [sample.departmentCode, sample.department]
      .filter(Boolean)
      .join(" ")
      .trim() || "研究生院";

    if (q) {
      const hay = `${deptLabel} ${sample.majorCode} ${sample.majorName} ${sample.direction} ${sample.degreeType}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const matching = allCutoffs
      .filter((c) => getKaoyanProgramKey(c) === programKey)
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
    // Put specific departments ahead of generic 研究生院
    const aGen = a.departmentLabel === "研究生院" ? 1 : 0;
    const bGen = b.departmentLabel === "研究生院" ? 1 : 0;
    if (aGen !== bGen) return aGen - bGen;
    return b.programs.length - a.programs.length || a.departmentLabel.localeCompare(b.departmentLabel, "zh-CN");
  });
}
