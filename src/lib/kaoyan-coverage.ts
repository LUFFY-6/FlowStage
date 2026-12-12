import { KAOYAN_UNIVERSITIES } from "@/data/kaoyan-university-directory";
import { getKaoyanCutoffs } from "@/data/universities-985-211";

export interface KaoyanCoverageStats {
  directorySchoolCount: number;
  threeYearNonNationalOfficialCount: number;
  anyOfficialSchoolCount: number;
  totalRecordCount: number;
  officialRecordCount: number;
  nationalRecordCount: number;
  thirdPartyRecordCount: number;
  lastVerifiedDate: string;
}

let cachedStats: KaoyanCoverageStats | null = null;

/**
 * Computes exact, transparent coverage statistics directly from the verified Kaoyan dataset.
 * Strictly separates directory size (116) from schools having 2024-2026 non-national official records.
 */
export function getKaoyanCoverageStats(): KaoyanCoverageStats {
  if (cachedStats) return cachedStats;

  let threeYearNonNationalOfficialCount = 0;
  let anyOfficialSchoolCount = 0;
  let totalRecordCount = 0;
  let officialRecordCount = 0;
  let nationalRecordCount = 0;
  let thirdPartyRecordCount = 0;

  for (const u of KAOYAN_UNIVERSITIES) {
    const records = getKaoyanCutoffs(u.id, "全部专业", false);
    totalRecordCount += records.length;

    const nonNationalOfficialYears = new Set<number>();
    let hasOfficial = false;

    for (const r of records) {
      if (r.lineType === "national") {
        nationalRecordCount++;
      } else if (r.sourceType === "official") {
        officialRecordCount++;
        hasOfficial = true;
        if (r.year === 2024 || r.year === 2025 || r.year === 2026) {
          nonNationalOfficialYears.add(r.year);
        }
      } else {
        thirdPartyRecordCount++;
      }
    }

    if (hasOfficial) anyOfficialSchoolCount++;
    if (
      nonNationalOfficialYears.has(2024) &&
      nonNationalOfficialYears.has(2025) &&
      nonNationalOfficialYears.has(2026)
    ) {
      threeYearNonNationalOfficialCount++;
    }
  }

  cachedStats = {
    directorySchoolCount: KAOYAN_UNIVERSITIES.length,
    threeYearNonNationalOfficialCount,
    anyOfficialSchoolCount,
    totalRecordCount,
    officialRecordCount,
    nationalRecordCount,
    thirdPartyRecordCount,
    lastVerifiedDate: "2026-04-01",
  };
  return cachedStats;
}
