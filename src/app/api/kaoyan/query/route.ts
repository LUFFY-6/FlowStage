import { NextResponse } from "next/server";
import {
  getKaoyanCutoffs,
  getKaoyanProgramKey,
  type KaoyanLineType,
  type KaoyanProgramCutoff,
  type MajorCategory,
  type UniversityTier,
} from "@/data/universities-985-211";
import {
  KAOYAN_UNIVERSITIES,
  getOfficialAdmissionsUrl,
} from "@/data/kaoyan-university-directory";
import { kaoyanScoreScale } from "@/data/kaoyan-classification";
import { getKaoyanCoverageStats } from "@/lib/kaoyan-coverage";
import {
  searchSchoolsByMajor,
  type DegreeTypeFilter,
} from "@/lib/kaoyan-major-search";

/**
 * Server-Side Kaoyan Cutoff Query API (keeps 1.46 MB dataset strictly on server!)
 * Modes:
 *  - mode=schools (default): returns filtered 116-school cards + coverage stats
 *  - mode=school_detail&uniId=...: returns full program cutoffs & multi-year history for one school
 *  - mode=major_search&q=...: reverse major -> schools cross-comparison
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "schools";

  const cacheHeaders = {
    "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
  };

  if (mode === "major_search") {
    const query = searchParams.get("q") || "软件工程";
    const tier = (searchParams.get("tier") || "all") as "all" | UniversityTier;
    const degreeType = (searchParams.get("degreeType") || "all") as DegreeTypeFilter;
    const rawYear = searchParams.get("year") || "all";
    const year =
      rawYear === "2026" || rawYear === "2025" || rawYear === "2024"
        ? (Number(rawYear) as 2026 | 2025 | 2024)
        : "all";
    const deptLineOnly = searchParams.get("deptOnly") !== "false";
    const sortBy = (searchParams.get("sortBy") || "tier") as
      | "tier"
      | "score_asc"
      | "score_desc";

    const result = searchSchoolsByMajor({
      query,
      tier,
      degreeType,
      year,
      deptLineOnly,
      sortBy,
      limit: 80,
    });
    return NextResponse.json(result, { headers: cacheHeaders });
  }

  if (mode === "school_detail") {
    const uniId = searchParams.get("uniId") || "";
    const major = (searchParams.get("major") || "全部专业") as MajorCategory | "全部专业";
    const yearParam = searchParams.get("year") || "all";
    const yearFilter = yearParam === "all" ? "all" : Number(yearParam);
    const lineFilter = (searchParams.get("line") || "all") as KaoyanLineType | "all";
    const verifyFilter = (searchParams.get("verify") || "all") as
      | "all"
      | "available"
      | "verified_only";

    const uni = KAOYAN_UNIVERSITIES.find((u) => u.id === uniId);
    if (!uni) {
      return NextResponse.json({ error: "university_not_found" }, { status: 404 });
    }

    const allCutoffs = getKaoyanCutoffs(uni.id, major, false).filter(
      (c) => lineFilter === "all" || c.lineType === lineFilter
    );
    const yearScoped =
      yearFilter === "all"
        ? allCutoffs
        : allCutoffs.filter((c) => c.year === yearFilter);
    const sortFn = (a: KaoyanProgramCutoff, b: KaoyanProgramCutoff) =>
      b.year - a.year ||
      Number(a.lineType === "university_basic") -
        Number(b.lineType === "university_basic");

    const cutoffs = (
      verifyFilter === "verified_only"
        ? yearScoped.filter((c) => c.sourceType === "official")
        : yearScoped
    ).sort(sortFn);
    const allYearsSorted = (
      verifyFilter === "verified_only"
        ? allCutoffs.filter((c) => c.sourceType === "official")
        : allCutoffs
    ).sort(sortFn);

    return NextResponse.json(
      {
        uni: {
          ...uni,
          officialAdmissionsUrl: getOfficialAdmissionsUrl(uni.id),
        },
        cutoffs,
        allYearsSorted,
      },
      { headers: cacheHeaders }
    );
  }

  // Default mode=schools
  const major = (searchParams.get("major") || "全部专业") as MajorCategory | "全部专业";
  const yearParam = searchParams.get("year") || "all";
  const yearFilter = yearParam === "all" ? "all" : Number(yearParam);
  const lineFilter = (searchParams.get("line") || "all") as KaoyanLineType | "all";
  const regionFilter = searchParams.get("region") || "全部";
  const tierFilter = searchParams.get("tier") || "全部";
  const verifyFilter = (searchParams.get("verify") || "all") as
    | "all"
    | "available"
    | "verified_only";
  const keyword = (searchParams.get("keyword") || "").trim().toLowerCase();
  const scoreScale = searchParams.get("scoreScale") === "300" ? 300 : 500;
  const userScore = Number(searchParams.get("userScore") ?? (scoreScale === 300 ? 200 : 345));

  let officialCount = 0;
  let availableCount = 0;
  let cutoffCount = 0;

  const sortFn = (a: KaoyanProgramCutoff, b: KaoyanProgramCutoff) =>
    b.year - a.year ||
    Number(a.lineType === "university_basic") -
      Number(b.lineType === "university_basic");

  const items = [];
  for (const uni of KAOYAN_UNIVERSITIES) {
    const allCutoffs = getKaoyanCutoffs(uni.id, major, false).filter(
      (c) => lineFilter === "all" || c.lineType === lineFilter
    );
    const yearScoped =
      yearFilter === "all"
        ? allCutoffs
        : allCutoffs.filter((c) => c.year === yearFilter);
    const hasOfficial = yearScoped.some((c) => c.sourceType === "official");
    const hasData = yearScoped.length > 0;
    if (hasOfficial) officialCount++;
    if (hasData) availableCount++;

    const cutoffs = (
      verifyFilter === "verified_only"
        ? yearScoped.filter((c) => c.sourceType === "official")
        : yearScoped
    ).sort(sortFn);
    cutoffCount += cutoffs.length;

    const progKeys = new Set<string>();
    for (const c of cutoffs) progKeys.add(getKaoyanProgramKey(c));

    let latestCutoff: KaoyanProgramCutoff | null = cutoffs[0] ?? null;
    if (regionFilter !== "全部" && uni.region !== regionFilter) continue;
    if (tierFilter !== "全部" && uni.tier !== tierFilter) continue;
    if (verifyFilter !== "all" && !latestCutoff) continue;

    if (keyword) {
      const hay = [
        uni.name,
        uni.city,
        ...uni.strengths,
        ...cutoffs.map((c) =>
          [
            c.department,
            c.departmentCode,
            c.majorCode,
            c.majorName,
            c.direction,
            c.studyMode,
          ].join(" ")
        ),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(keyword)) continue;

      const matchingCutoff = cutoffs.find((c) =>
        [
          c.department,
          c.departmentCode,
          c.majorCode,
          c.majorName,
          c.direction,
          c.studyMode,
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword)
      );
      if (matchingCutoff) latestCutoff = matchingCutoff;
    }

    const delta =
      latestCutoff && kaoyanScoreScale(latestCutoff.majorCode) === scoreScale
        ? userScore - latestCutoff.cutoffScore
        : null;

    items.push({
      uni: {
        ...uni,
        officialAdmissionsUrl: getOfficialAdmissionsUrl(uni.id),
      },
      latestCutoff,
      delta,
      programCount: progKeys.size,
      hasOfficial,
      hasData,
    });
  }

  items.sort((a, b) => {
    if (a.latestCutoff && !b.latestCutoff) return -1;
    if (!a.latestCutoff && b.latestCutoff) return 1;
    return (
      (a.uni.softRank ?? Infinity) - (b.uni.softRank ?? Infinity) ||
      a.uni.name.localeCompare(b.uni.name, "zh-CN")
    );
  });

  return NextResponse.json(
    {
      coverage: getKaoyanCoverageStats(),
      officialCount,
      availableCount,
      cutoffCount,
      items,
    },
    { headers: cacheHeaders }
  );
}
