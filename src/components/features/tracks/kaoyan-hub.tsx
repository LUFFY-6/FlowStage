"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  Sparkles,
  Search,
  MapPin,
  Radio,
  Loader2,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type {
  KaoyanProgramCutoff,
  KaoyanLineType,
} from "@/data/universities-985-211";
import {
  HOT_MAJOR_SEARCH_CHIPS,
  KAOYAN_UNIVERSITY_REGIONS,
  KAOYAN_YEARS,
  MAJOR_CATEGORIES,
  UNIVERSITY_REGIONS,
  WORKSPACE_TRACK_CATALOG_SNAPSHOT,
  getKaoyanProgramKeyLite as getKaoyanProgramKey,
  getKaoyanYearSeriesLite as getKaoyanYearSeries,
  groupSchoolProgramsByDepartmentLite as groupSchoolProgramsByDepartment,
  type KaoyanLiteUniversity,
  type KaoyanUniversityRegion,
  type MajorCategory,
  type UniversityTier,
} from "@/data/kaoyan-constants";
import { kaoyanScoreScale } from "@/data/kaoyan-classification";
import { DATA_SOURCE_META } from "@/lib/data-provenance";
import type { KaoyanCoverageStats } from "@/lib/kaoyan-coverage";
import type {
  DegreeTypeFilter,
  searchSchoolsByMajor,
} from "@/lib/kaoyan-major-search";

type MajorSearchResult = ReturnType<typeof searchSchoolsByMajor>;
import { createKaoyanCaseFromProgram } from "@/lib/practice-case/demo-cases";
import { saveUserPracticeCase } from "@/lib/practice-case/storage";
import { useFlowStage } from "@/lib/flowstage-store";
import {
  TrackAiEvalPanel,
  type TrackDeepEvalResult,
} from "@/components/features/tracks/track-ai-eval-panel";
import { cn } from "@/lib/utils";

interface KaoyanSchoolCardItem {
  uni: KaoyanLiteUniversity;
  latestCutoff: KaoyanProgramCutoff | null;
  delta: number | null;
  programCount: number;
  hasOfficial: boolean;
  hasData: boolean;
}

interface KaoyanSchoolsResponse {
  coverage: KaoyanCoverageStats;
  officialCount: number;
  availableCount: number;
  cutoffCount: number;
  items: KaoyanSchoolCardItem[];
}

interface KaoyanSchoolDetailResponse {
  uni: KaoyanLiteUniversity;
  cutoffs: KaoyanProgramCutoff[];
  allYearsSorted: KaoyanProgramCutoff[];
}

const KAOYAN_API_CACHE = new Map<string, unknown>();

const DEFAULT_COVERAGE: KaoyanCoverageStats = {
  directorySchoolCount: WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanDirectorySchoolCount,
  threeYearNonNationalOfficialCount:
    WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanThreeYearOfficialSchoolCount,
  anyOfficialSchoolCount: WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanDirectorySchoolCount,
  totalRecordCount: WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanTotalRecordCount,
  officialRecordCount: WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanTotalRecordCount,
  nationalRecordCount: 0,
  thirdPartyRecordCount: 0,
  lastVerifiedDate: WORKSPACE_TRACK_CATALOG_SNAPSHOT.lastVerifiedDate,
};

const EMPTY_MAJOR_SEARCH: MajorSearchResult = {
  expanded: { raw: "", terms: [], codes: [], matchedCanonical: null },
  rows: [],
  totalMatchedCount: 0,
};

type VerifyFilter = "all" | "available" | "verified_only";

function cutoffLabel(cutoff: KaoyanProgramCutoff) {
  if (cutoff.admissionRuleNote) return "初试门槛（另有综合线）";
  return cutoff.lineType === "university_basic" ? "学校基本线" : "院系复试线";
}

function CutoffYearChart({
  scores,
  userScore,
  referenceYears,
}: {
  scores: (number | null)[];
  userScore: number | null;
  referenceYears: Set<string>;
}) {
  const hasEarlyYears = scores[0] !== null || scores[1] !== null;
  const startIdx = hasEarlyYears ? 0 : 2;
  const visibleYears = KAOYAN_YEARS.slice(startIdx);
  const visibleScores = scores.slice(startIdx);
  const denom = Math.max(1, visibleYears.length - 1);

  const validPts = visibleScores
    .map((v, i) => ({ v, i, year: visibleYears[i] }))
    .filter((p): p is { v: number; i: number; year: (typeof KAOYAN_YEARS)[number] } => p.v !== null);

  if (validPts.length === 0) {
    return (
      <div className="h-[74px] flex items-center justify-center rounded-xl bg-white/[0.02] border border-dashed border-white/10 text-[11px] text-fg-muted">
        暂无可展示的历年分数线
      </div>
    );
  }

  const allVals = validPts.map((point) => point.v);
  if (userScore !== null) allVals.push(userScore);
  const minV = Math.min(...allVals) - 10;
  const maxV = Math.max(...allVals) + 10;
  const span = Math.max(20, maxV - minV);
  const W = 280;
  const H = 74;
  const padX = 24;
  const padY = 16;

  const mapped = validPts.map((p) => ({
    ...p,
    x: padX + (p.i / denom) * (W - padX * 2),
    y: H - padY - ((p.v - minV) / span) * (H - padY * 2),
  }));

  const userY = userScore === null ? null : H - padY - ((userScore - minV) / span) * (H - padY * 2);
  const pathD =
    mapped.length >= 2
      ? mapped
          .map((p, idx) => {
            const contiguous = idx > 0 && mapped[idx - 1].i === p.i - 1;
            return `${contiguous ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(" ")
      : "";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[74px] overflow-visible">
      {userY !== null && (
        <line
          x1={padX}
          x2={W - padX}
          y1={userY}
          y2={userY}
          stroke="#34d399"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.7"
        />
      )}
      {pathD && (
        <path
          d={pathD}
          fill="none"
          stroke="#e8d5ce"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
      {visibleYears.map((y, idx) => {
        const x = padX + (idx / denom) * (W - padX * 2);
        const hit = mapped.find((m) => m.i === idx);
        return (
          <g key={y}>
            {hit ? (
              <>
                <circle cx={hit.x} cy={hit.y} r="3.5" fill={referenceYears.has(y) ? "#fbbf24" : "#34d399"} />
                <text
                  x={hit.x}
                  y={hit.y - 7}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {hit.v}
                </text>
              </>
            ) : (
              <text
                x={x}
                y={H / 2}
                textAnchor="middle"
                fill="#5a555b"
                fontSize="8"
                fontFamily="monospace"
              >
                缺年
              </text>
            )}
            <text
              x={x}
              y={H - 2}
              textAnchor="middle"
              fill="#8b838a"
              fontSize="8"
              fontFamily="monospace"
            >
              {y.slice(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function KaoyanHub() {
  const router = useRouter();
  const { accountScope, resume, aiConfig, triggerToast } =
    useFlowStage();

  const [scoreScale, setScoreScale] = useState<300 | 500>(500);
  const [scoresByScale, setScoresByScale] = useState({ 300: 200, 500: 345 });
  const userScore = scoresByScale[scoreScale];
  const setUserScore = (value: number) => setScoresByScale((scores) => ({
    ...scores, [scoreScale]: Math.max(0, Math.min(scoreScale, value)),
  }));
  const [searchMode, setSearchMode] = useState<"by_school" | "by_major">("by_school");
  const [major, setMajor] = useState<MajorCategory | "全部专业">("全部专业");
  const [yearFilter, setYearFilter] = useState<"all" | number>("all");
  const [lineFilter, setLineFilter] = useState<KaoyanLineType | "all">("all");
  const [regionFilter, setRegionFilter] = useState<KaoyanUniversityRegion | "全部">("全部");
  const [tierFilter, setTierFilter] = useState<UniversityTier | "全部">("全部");
  const [verifyFilter, setVerifyFilter] = useState<VerifyFilter>("all");
  const [keyword, setKeyword] = useState("");
  const [selectedUniId, setSelectedUniId] = useState<string | null>(null);
  const [selectedProgramKey, setSelectedProgramKey] = useState("");

  // Drawer custom dark program picker state
  const [drawerProgQuery, setDrawerProgQuery] = useState("");
  const [drawerDegreeFilter, setDrawerDegreeFilter] = useState<DegreeTypeFilter>("all");

  // Reverse mode (Search Major -> Compare Schools) state
  const [majorSearchInput, setMajorSearchInput] = useState("软件工程");
  const [majorDegreeFilter, setMajorDegreeFilter] = useState<DegreeTypeFilter>("all");
  const [majorTierFilter, setMajorTierFilter] = useState<UniversityTier | "all">("all");
  const [majorYearFilter, setMajorYearFilter] = useState<"all" | 2026 | 2025 | 2024>("all");
  const [majorDeptOnly, setMajorDeptOnly] = useState(true);
  const [majorSortBy, setMajorSortBy] = useState<"tier" | "score_asc" | "score_desc">("tier");

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<TrackDeepEvalResult | null>(null);

  // Server-backed Kaoyan state (keeps 1.46 MB cutoffs strictly on server with instant client cache)
  const [schoolsData, setSchoolsData] = useState<KaoyanSchoolsResponse>({
    coverage: DEFAULT_COVERAGE,
    officialCount: WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanDirectorySchoolCount,
    availableCount: WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanDirectorySchoolCount,
    cutoffCount: WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanTotalRecordCount,
    items: [],
  });
  const [schoolDetailData, setSchoolDetailData] =
    useState<KaoyanSchoolDetailResponse | null>(null);
  const [majorSearchResult, setMajorSearchResult] =
    useState<MajorSearchResult>(EMPTY_MAJOR_SEARCH);

  useEffect(() => {
    const qs = new URLSearchParams({
      mode: "schools",
      major,
      year: String(yearFilter),
      line: lineFilter,
      region: regionFilter,
      tier: tierFilter,
      verify: verifyFilter,
      keyword: keyword.trim(),
      userScore: String(userScore),
      scoreScale: String(scoreScale),
    }).toString();
    const url = `/api/kaoyan/query?${qs}`;
    const cached = KAOYAN_API_CACHE.get(url) as KaoyanSchoolsResponse | undefined;
    if (cached) {
      setSchoolsData(cached);
      return;
    }
    const ctrl = new AbortController();
    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: KaoyanSchoolsResponse | null) => {
        if (data && Array.isArray(data.items)) {
          KAOYAN_API_CACHE.set(url, data);
          setSchoolsData(data);
        }
      })
      .catch(() => {
        // aborted or offline
      });
    return () => ctrl.abort();
  }, [
    major,
    yearFilter,
    lineFilter,
    regionFilter,
    tierFilter,
    verifyFilter,
    keyword,
    userScore,
    scoreScale,
  ]);

  useEffect(() => {
    if (!selectedUniId) {
      setSchoolDetailData(null);
      return;
    }
    const qs = new URLSearchParams({
      mode: "school_detail",
      uniId: selectedUniId,
      major,
      year: String(yearFilter),
      line: lineFilter,
      verify: verifyFilter,
    }).toString();
    const url = `/api/kaoyan/query?${qs}`;
    const cached = KAOYAN_API_CACHE.get(url) as
      | KaoyanSchoolDetailResponse
      | undefined;
    if (cached) {
      setSchoolDetailData(cached);
      return;
    }
    const ctrl = new AbortController();
    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: KaoyanSchoolDetailResponse | null) => {
        if (data && data.uni) {
          KAOYAN_API_CACHE.set(url, data);
          setSchoolDetailData(data);
        }
      })
      .catch(() => {
        // aborted
      });
    return () => ctrl.abort();
  }, [selectedUniId, major, yearFilter, lineFilter, verifyFilter]);

  useEffect(() => {
    if (searchMode !== "by_major") return;
    const qs = new URLSearchParams({
      mode: "major_search",
      q: majorSearchInput,
      tier: majorTierFilter,
      degreeType: majorDegreeFilter,
      year: String(majorYearFilter),
      deptOnly: String(majorDeptOnly),
      sortBy: majorSortBy,
    }).toString();
    const url = `/api/kaoyan/query?${qs}`;
    const cached = KAOYAN_API_CACHE.get(url) as MajorSearchResult | undefined;
    if (cached) {
      setMajorSearchResult(cached);
      return;
    }
    const ctrl = new AbortController();
    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: MajorSearchResult | null) => {
        if (data && Array.isArray(data.rows)) {
          KAOYAN_API_CACHE.set(url, data);
          setMajorSearchResult(data);
        }
      })
      .catch(() => {
        // aborted
      });
    return () => ctrl.abort();
  }, [
    searchMode,
    majorSearchInput,
    majorTierFilter,
    majorDegreeFilter,
    majorYearFilter,
    majorDeptOnly,
    majorSortBy,
  ]);

  const officialCount = schoolsData.officialCount;
  const availableCount = schoolsData.availableCount;
  const cutoffCount = schoolsData.cutoffCount;
  const coverageStats = schoolsData.coverage;
  const filteredList = schoolsData.items;

  const selectedEntry = useMemo(() => {
    if (!selectedUniId) return null;
    if (schoolDetailData && schoolDetailData.uni.id === selectedUniId) {
      const programs = new Map<string, KaoyanProgramCutoff>();
      for (const cutoff of schoolDetailData.cutoffs) {
        const key = getKaoyanProgramKey(cutoff);
        if (!programs.has(key)) programs.set(key, cutoff);
      }
      return {
        uni: schoolDetailData.uni,
        cutoffs: schoolDetailData.cutoffs,
        allYearsSorted: schoolDetailData.allYearsSorted,
        programs,
      };
    }
    const stub = filteredList.find((x) => x.uni.id === selectedUniId);
    if (!stub) return null;
    const programs = new Map<string, KaoyanProgramCutoff>();
    if (stub.latestCutoff) {
      programs.set(getKaoyanProgramKey(stub.latestCutoff), stub.latestCutoff);
    }
    return {
      uni: stub.uni,
      cutoffs: stub.latestCutoff ? [stub.latestCutoff] : [],
      allYearsSorted: stub.latestCutoff ? [stub.latestCutoff] : [],
      programs,
    };
  }, [selectedUniId, schoolDetailData, filteredList]);

  const programKey = selectedEntry?.programs.has(selectedProgramKey)
    ? selectedProgramKey
    : selectedEntry?.programs.keys().next().value ?? "";
  const selectedProgramTemplate = selectedEntry?.programs.get(programKey) ?? null;
  const programCutoffs =
    selectedEntry?.cutoffs.filter(
      (cutoff) => getKaoyanProgramKey(cutoff) === programKey
    ) ?? [];
  const programAllYearCutoffs = useMemo(() => {
    if (!selectedEntry || !selectedProgramTemplate) return [];
    const exact = selectedEntry.allYearsSorted.filter(
      (cutoff) => getKaoyanProgramKey(cutoff) === programKey
    );
    const seenYears = new Set(exact.map((c) => c.year));
    const relaxed = selectedEntry.allYearsSorted.filter((c) => {
      if (seenYears.has(c.year)) return false;
      return (
        c.department.replace(/\s+/g, "") ===
          selectedProgramTemplate.department.replace(/\s+/g, "") &&
        (c.majorCode || c.majorName) ===
          (selectedProgramTemplate.majorCode || selectedProgramTemplate.majorName) &&
        c.degreeType === selectedProgramTemplate.degreeType &&
        c.lineType === selectedProgramTemplate.lineType
      );
    });
    return [...exact, ...relaxed].sort((a, b) => b.year - a.year);
  }, [selectedEntry, selectedProgramTemplate, programKey]);
  const yearSeries = getKaoyanYearSeries(programAllYearCutoffs);
  const programScale = programCutoffs[0]
    ? kaoyanScoreScale(programCutoffs[0].majorCode)
    : null;
  const referenceYears = new Set(
    programAllYearCutoffs
      .filter((cutoff) => cutoff.sourceType === "third_party")
      .map((cutoff) => String(cutoff.year))
  );

  const drawerProgramGroups = useMemo(() => {
    if (!selectedEntry) return [];
    return groupSchoolProgramsByDepartment(
      selectedEntry.programs,
      selectedEntry.cutoffs,
      { query: drawerProgQuery, degreeType: drawerDegreeFilter }
    );
  }, [selectedEntry, drawerProgQuery, drawerDegreeFilter]);

  const handleRunAiEval = async (focusUniName?: string) => {
    setAiLoading(true);
    try {
      const resumeSummary = `${resume.name}，专业：${resume.education.school} ${resume.education.major}，预估初试分：${userScore}，报考学科方向：${major}`;
      const evidenceRows =
        focusUniName && selectedEntry && selectedEntry.uni.name === focusUniName
          ? selectedEntry.cutoffs
              .filter(
                (row) =>
                  row.sourceType === "official" &&
                  kaoyanScoreScale(row.majorCode) === scoreScale
              )
              .slice(0, 12)
              .map((row) => ({
                school: selectedEntry.uni.name,
                year: row.year,
                department: row.department,
                code: row.majorCode,
                program: row.majorName,
                direction: row.direction,
                lineType: row.lineType,
                score: row.cutoffScore,
                source: row.sourceUrl,
              }))
          : filteredList
              .filter(({ uni, latestCutoff }) => {
                if (focusUniName && uni.name !== focusUniName) return false;
                return (
                  latestCutoff &&
                  latestCutoff.sourceType === "official" &&
                  kaoyanScoreScale(latestCutoff.majorCode) === scoreScale
                );
              })
              .slice(0, 12)
              .map(({ uni, latestCutoff }) => ({
                school: uni.name,
                year: latestCutoff!.year,
                department: latestCutoff!.department,
                code: latestCutoff!.majorCode,
                program: latestCutoff!.majorName,
                direction: latestCutoff!.direction,
                lineType: latestCutoff!.lineType,
                score: latestCutoff!.cutoffScore,
                source: latestCutoff!.sourceUrl,
              }));

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "kaoyan_deep_eval",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          userProfileJson: JSON.stringify({
            estimatedScore: userScore,
            scoreScale,
            major,
            verifiedProgramsCount: officialCount,
            focusSchool: focusUniName || "985/211 考研择校与复试规划",
            cutoffEvidence: evidenceRows,
          }),
          resumeSummary,
          instruction: focusUniName
            ? `请结合我预估的 ${userScore} 分（${major}），分析报考「${focusUniName}」的初复试备考重点（仅基于公开口径，不编造未核验分数线）`
            : `请结合我预估的 ${userScore} 分与 ${major} 方向，给出择校核查清单与复试准备建议`,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.evaluation) {
        setAiResult(data.evaluation as TrackDeepEvalResult);
        triggerToast("大模型考研择校与复试策略已生成");
      } else {
        triggerToast(data?.error || "大模型分析失败，请核对 API 配置");
      }
    } catch {
      triggerToast("网络异常，请重试");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-white">
              考研择校
            </h1>
            <Badge variant="emerald">
              全国院校目录 {coverageStats.directorySchoolCount} 条 · 当前学科有记录 {verifyFilter === "verified_only" ? officialCount : availableCount} 所 · {cutoffCount} 条分数记录
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => void handleRunAiEval()}
            disabled={aiLoading}
            className="rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
          >
            {aiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{aiLoading ? "AI 诊断择校中..." : "AI 考研择校分析"}</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push("/studio")}
            className="rounded-full gap-1.5"
          >
            <Radio className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>复试模拟面</span>
          </Button>
        </div>
      </div>

      {/* Score Input & Three-Tier Line Explanation */}
      <SpotlightCard className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/[0.06] border border-white/10 text-[#e8d5ce]">
              <BookOpenCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-fg-muted">预估 / 实考初试总分</div>
              <div className="flex items-baseline gap-1">
                <input
                  type="number"
                  min={0}
                  max={scoreScale}
                  value={userScore}
                  onChange={(e) =>
                    setUserScore(
                      Number(e.target.value) || 0
                    )
                  }
                  aria-label="预估初试总分"
                  className="w-20 bg-transparent text-2xl font-bold font-mono text-white outline-none border-b border-white/20 focus:border-[#e8d5ce]"
                />
                <select
                  aria-label="初试总分制"
                  value={scoreScale}
                  onChange={(event) => setScoreScale(event.target.value === "300" ? 300 : 500)}
                  className="rounded-lg bg-[#0d1322] border border-white/15 px-2 py-1 text-xs text-white"
                >
                  <option value={500} className="bg-[#0d1322] text-white">500 分制</option>
                  <option value={300} className="bg-[#0d1322] text-white">300 分制</option>
                </select>
              </div>
            </div>
          </div>

          <div className="w-48 sm:w-64">
            <input
              type="range"
              min={0}
              max={scoreScale}
              value={userScore}
              onChange={(e) => setUserScore(Number(e.target.value))}
              className="w-full accent-[#e8d5ce]"
            />
            <div className="flex justify-between text-[10px] font-mono text-fg-muted">
              <span>0</span>
              <span>仅比较同一总分制</span>
              <span>{scoreScale}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {(() => {
            const cov = coverageStats;
            return (
              <>
                <span className="rounded-full bg-white/[0.05] border border-white/12 px-3 py-1 text-fg-secondary">
                  院校目录 {cov.directorySchoolCount} 所 · 三年非国家线官方校 {cov.threeYearNonNationalOfficialCount} 所
                </span>
                <span className="rounded-full bg-emerald-500/12 border border-emerald-400/30 px-3 py-1 text-emerald-200">
                  官方院系/校线 {cov.officialRecordCount} 条
                </span>
                <span className="rounded-full bg-sky-500/12 border border-sky-400/30 px-3 py-1 text-sky-200">
                  国家线 {cov.nationalRecordCount} 条 · 第三方参考 {cov.thirdPartyRecordCount} 条（单独标注）
                </span>
                <span className="rounded-full bg-white/[0.04] border border-white/10 px-3 py-1 font-mono text-fg-muted">
                  最后核验 {cov.lastVerifiedDate} · 共 {cutoffCount} 条
                </span>
              </>
            );
          })()}
        </div>
      </SpotlightCard>

      <TrackAiEvalPanel
        title="AI 考研择校与复试策略报告"
        result={aiResult}
        onGoResume={() => router.push("/resume")}
        onGoStudio={() => router.push("/studio")}
      />

      {/* Bidirectional Mode Switcher: Search School -> Pick Major  VS  Search Major -> Compare Schools */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="考研双向检索模式"
          className="inline-flex items-center gap-1 rounded-2xl bg-white/[0.04] border border-white/12 p-1 backdrop-blur-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={searchMode === "by_school"}
            onClick={() => setSearchMode("by_school")}
            className={cn(
              "rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
              searchMode === "by_school"
                ? "bg-[#e8d5ce] text-black shadow-sm"
                : "text-white/70 hover:text-white"
            )}
          >
            按学校查专业（985 / 211 院校库）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={searchMode === "by_major"}
            onClick={() => setSearchMode("by_major")}
            className={cn(
              "rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
              searchMode === "by_major"
                ? "bg-[#e8d5ce] text-black shadow-sm"
                : "text-white/70 hover:text-white"
            )}
          >
            按专业查学校（跨校同名/同义专业对比）
          </button>
        </div>
        <span className="text-[11px] text-fg-muted">
          层次统一为 985 / 211 · 区分学术硕士与专业硕士 · 每条分数附官方/权威出处
        </span>
      </div>

      {searchMode === "by_major" ? (
        <div className="space-y-4">
          {/* Reverse Search Toolbar: Search Major / Code -> Compare Across 985 & 211 Schools */}
          <SpotlightCard className="p-4 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
                <input
                  value={majorSearchInput}
                  onChange={(e) => setMajorSearchInput(e.target.value)}
                  placeholder="输入专业名称、6 位专业代码或院系（如：软件工程、085405、计算机、金融）..."
                  aria-label="按专业搜索招收院校"
                  className="w-full rounded-xl bg-black/45 border border-white/15 pl-9 pr-3 py-2 text-xs text-white placeholder:text-fg-muted outline-none focus:border-[#e8d5ce]/60"
                />
              </div>

              {/* 985 / 211 Tier Filter */}
              <div className="flex items-center gap-1 rounded-xl bg-black/35 border border-white/10 p-1">
                {(["all", "985", "211"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMajorTierFilter(t)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                      majorTierFilter === t
                        ? "bg-white text-black font-semibold"
                        : "text-white/70 hover:text-white"
                    )}
                  >
                    {t === "all" ? "全部层次" : t}
                  </button>
                ))}
              </div>

              {/* 学硕 / 专硕 Filter */}
              <div className="flex items-center gap-1 rounded-xl bg-black/35 border border-white/10 p-1">
                {(["all", "学术硕士", "专业硕士"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setMajorDegreeFilter(d)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                      majorDegreeFilter === d
                        ? "bg-[#e8d5ce] text-black font-semibold"
                        : "text-white/70 hover:text-white"
                    )}
                  >
                    {d === "all" ? "全部学位" : d === "学术硕士" ? "学硕" : "专硕"}
                  </button>
                ))}
              </div>

              {/* Year Filter */}
              <select
                aria-label="跨校专业对比年份"
                value={String(majorYearFilter)}
                onChange={(e) =>
                  setMajorYearFilter(
                    e.target.value === "all"
                      ? "all"
                      : (Number(e.target.value) as 2026 | 2025 | 2024)
                  )
                }
                className="rounded-xl bg-[#0d1322] border border-white/15 px-3 py-1.5 text-xs text-white outline-none"
              >
                <option value="all" className="bg-[#0d1322] text-white">全部年份</option>
                <option value="2026" className="bg-[#0d1322] text-white">仅 2026 年</option>
                <option value="2025" className="bg-[#0d1322] text-white">仅 2025 年</option>
                <option value="2024" className="bg-[#0d1322] text-white">仅 2024 年</option>
              </select>

              <select
                aria-label="跨校专业对比排序"
                value={majorSortBy}
                onChange={(e) =>
                  setMajorSortBy(e.target.value as "tier" | "score_asc" | "score_desc")
                }
                className="rounded-xl bg-[#0d1322] border border-white/15 px-3 py-1.5 text-xs text-white outline-none"
              >
                <option value="tier" className="bg-[#0d1322] text-white">985 优先</option>
                <option value="score_asc" className="bg-[#0d1322] text-white">分数从低到高</option>
                <option value="score_desc" className="bg-[#0d1322] text-white">分数从高到低</option>
              </select>

              <label className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 border border-white/10 px-3 py-1.5 text-[11px] text-white/80 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={majorDeptOnly}
                  onChange={(e) => setMajorDeptOnly(e.target.checked)}
                  className="accent-emerald-400"
                />
                <span>仅看已核验院系/专业线</span>
              </label>
            </div>

            {/* Hot Major Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-fg-muted mr-1">热门专业直达：</span>
              {HOT_MAJOR_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setMajorSearchInput(chip)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] border transition-colors cursor-pointer",
                    majorSearchInput.trim() === chip
                      ? "bg-[#e8d5ce]/20 border-[#e8d5ce]/50 text-[#e8d5ce] font-semibold"
                      : "bg-white/[0.03] border-white/10 text-white/70 hover:text-white hover:border-white/25"
                  )}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-fg-secondary pt-1 border-t border-white/[0.07]">
              <div>
                共匹配 <strong className="text-white font-mono">{majorSearchResult.totalMatchedCount}</strong> 个跨校院系专业项目
                {majorSearchResult.expanded.matchedCanonical && (
                  <span className="ml-2 text-emerald-300">
                    · 已自动关联同义叫法与代码（{majorSearchResult.expanded.codes.slice(0, 5).join(" / ") || majorSearchResult.expanded.matchedCanonical}）
                  </span>
                )}
              </div>
              <span className="text-fg-muted">
                不混入国家线占位；各校实际专业名称与代码均按官网原文保留
              </span>
            </div>
          </SpotlightCard>

          {majorSearchResult.rows.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-center space-y-2">
              <p className="text-sm text-white">未找到符合当前条件的跨校专业记录</p>
              <p className="text-xs text-fg-muted">
                可尝试取消勾选「仅看已核验院系/专业线」、切换「全部学位 / 全部年份」，或改用 4–6 位专业代码检索。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {majorSearchResult.rows.map((row) => {
                const scale = kaoyanScoreScale(row.majorCode);
                const diff = scale === scoreScale ? userScore - row.latestScore : null;
                return (
                  <SpotlightCard
                    key={row.rowKey}
                    accent={row.sourceType === "official" ? "emerald" : "champagne"}
                    className="p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-white">
                            {row.universityName}
                          </span>
                          <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-[#e8d5ce]">
                            {row.tier}
                          </span>
                          <span
                            className={cn(
                              "rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                              row.degreeType === "学术硕士"
                                ? "bg-sky-500/20 text-sky-200 border border-sky-400/30"
                                : "bg-amber-500/20 text-amber-200 border border-amber-400/30"
                            )}
                          >
                            {row.degreeType === "学术硕士" ? "学硕" : "专硕"}
                          </span>
                          <span className="rounded-md bg-emerald-500/15 border border-emerald-400/25 px-1.5 py-0.5 text-[10px] text-emerald-200">
                            {row.lineType === "department_cutoff" ? "院系复试线" : "学校基本线"}
                          </span>
                        </div>
                        <div className="text-xs text-white/90 font-medium">
                          {[row.departmentCode, row.department].filter(Boolean).join(" ")} ·{" "}
                          <span className="font-mono text-[#e8d5ce]">{row.majorCode}</span>{" "}
                          {row.majorName}
                          {row.direction ? `（${row.direction}）` : ""}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-fg-muted">{row.latestYear} 年线</div>
                        <div className="text-xl font-mono font-bold text-white tabular-nums">
                          {row.latestScore}
                          <span className="text-[11px] font-normal text-fg-muted ml-0.5">分</span>
                        </div>
                        {diff !== null && (
                          <div
                            className={cn(
                              "text-[11px] font-mono font-semibold",
                              diff >= 0 ? "text-emerald-300" : "text-rose-300"
                            )}
                          >
                            {diff >= 0 ? `+${diff}` : diff} 分
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Multi-Year Compact Strip */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {[2026, 2025, 2024].map((yr) => (
                        <span
                          key={yr}
                          className="rounded-lg bg-black/35 border border-white/10 px-2 py-0.5 font-mono text-white/80"
                        >
                          {yr}:{" "}
                          <strong className="text-white">
                            {row.scoresByYear[yr] !== undefined ? `${row.scoresByYear[yr]}分` : "未收录"}
                          </strong>
                        </span>
                      ))}
                      {row.latestRecord.sourceUrl && (
                        <a
                          href={row.latestRecord.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-300 hover:underline ml-auto"
                        >
                          <span>核对原公告</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => {
                          setMajor("全部专业");
                          setYearFilter("all");
                          setLineFilter("all");
                          setVerifyFilter("all");
                          setDrawerProgQuery("");
                          setDrawerDegreeFilter("all");
                          setSelectedProgramKey(row.programKey);
                          setSelectedUniId(row.universityId);
                        }}
                        className="text-xs text-[#e8d5ce] hover:underline cursor-pointer"
                      >
                        打开该校详情与历年曲线 →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const pCase = createKaoyanCaseFromProgram({
                            owner: accountScope,
                            universityName: row.universityName,
                            program: row.latestRecord,
                            userScore,
                            resumeSummary: `${resume.name} · ${resume.education.school} ${resume.education.major}`,
                          });
                          saveUserPracticeCase(accountScope, pCase);
                          triggerToast(
                            `已携带「${row.universityName} ${row.majorName}（${row.degreeType}）」进入复试模拟`
                          );
                          router.push("/defense-lab?scenario=kaoyan&tab=stage");
                        }}
                        className="rounded-full bg-[#e8d5ce]/15 border border-[#e8d5ce]/40 px-3 py-1 text-[11px] font-medium text-[#e8d5ce] hover:bg-[#e8d5ce]/25 cursor-pointer"
                      >
                        带此专业进复试模拟
                      </button>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Single-Row Frosted Glass Filter Toolbar (Mode 1: Search School -> Pick Major) */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-white/[0.03] border border-white/10 px-3.5 py-2.5 backdrop-blur-md">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fg-muted" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜院校 / 院系 / 专业代码..."
                className="w-full rounded-xl bg-black/40 border border-white/10 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-fg-muted outline-none focus:border-[#e8d5ce]/50"
              />
            </div>

            <select
              value={major}
              onChange={(e) => setMajor(e.target.value as MajorCategory | "全部专业")}
              aria-label="筛选学科方向"
              className="rounded-xl bg-[#0d1322] border border-white/15 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
            >
              <option value="全部专业" className="bg-[#0d1322] text-white">全部专业</option>
              {MAJOR_CATEGORIES.map((m) => (
                <option key={m} value={m} className="bg-[#0d1322] text-white">
                  {m}
                </option>
              ))}
            </select>

            <select
              value={yearFilter === "all" ? "all" : String(yearFilter)}
              onChange={(e) =>
                setYearFilter(e.target.value === "all" ? "all" : Number(e.target.value))
              }
              aria-label="切换年份"
              className="rounded-xl bg-[#0d1322] border border-white/15 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
            >
              <option value="all" className="bg-[#0d1322] text-white">全部年份（最新）</option>
              {[2026, 2025, 2024, 2023, 2022].map((yr) => (
                <option key={yr} value={String(yr)} className="bg-[#0d1322] text-white">
                  {yr} 年
                </option>
              ))}
            </select>

            <select
              aria-label="筛选分数线口径"
              value={lineFilter}
              onChange={(event) => setLineFilter(event.target.value as KaoyanLineType | "all")}
              className="rounded-xl bg-[#0d1322] border border-white/15 px-3 py-1.5 text-xs text-white"
            >
              <option value="all" className="bg-[#0d1322] text-white">全部分数线</option>
              <option value="department_cutoff" className="bg-[#0d1322] text-white">仅看院系复试线</option>
              <option value="university_basic" className="bg-[#0d1322] text-white">学校基本线</option>
            </select>

            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as UniversityTier | "全部")}
              aria-label="筛选院校层次"
              className="rounded-xl bg-[#0d1322] border border-white/15 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
            >
              <option value="全部" className="bg-[#0d1322] text-white">全部层次（985 / 211）</option>
              <option value="985" className="bg-[#0d1322] text-white">985 高校（39 所）</option>
              <option value="211" className="bg-[#0d1322] text-white">211 高校（非 985）</option>
            </select>

            <select
              value={regionFilter}
              onChange={(e) =>
                setRegionFilter(e.target.value as KaoyanUniversityRegion | "全部")
              }
              aria-label="筛选地域"
              className="rounded-xl bg-[#0d1322] border border-white/15 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
            >
              <option value="全部" className="bg-[#0d1322] text-white">全部地域</option>
              {[...UNIVERSITY_REGIONS, ...KAOYAN_UNIVERSITY_REGIONS].map((r) => (
                <option key={r} value={r} className="bg-[#0d1322] text-white">
                  {r}
                </option>
              ))}
            </select>

        <div className="flex items-center gap-1 rounded-full bg-black/30 border border-white/10 p-0.5">
          <button
            type="button"
            onClick={() => setVerifyFilter("all")}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] transition-all cursor-pointer",
              verifyFilter === "all"
                ? "bg-white text-black font-semibold"
                : "text-white/65 hover:text-white"
            )}
          >
            全部院校 ({coverageStats.directorySchoolCount})
          </button>
          <button
            type="button"
            onClick={() => setVerifyFilter("available")}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
              verifyFilter === "available" ? "bg-white text-black font-semibold" : "text-white/65 hover:text-white"
            )}
          >
            有分数记录 ({availableCount})
          </button>
          <button
            type="button"
            onClick={() => setVerifyFilter("verified_only")}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] transition-all cursor-pointer",
              verifyFilter === "verified_only"
                ? "bg-emerald-400 text-black font-semibold"
                : "text-white/65 hover:text-white"
            )}
          >
            仅看官方原值 ({officialCount})
          </button>
        </div>
      </div>

      {filteredList.length === 0 && (
        <p className="rounded-xl border border-white/10 px-4 py-5 text-sm text-fg-secondary">
          当前筛选没有可展示的院校。可调整筛选条件，或切换「全部院校」查看目录。
        </p>
      )}

      {/* Slim 3-Anchor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredList.map(({ uni, latestCutoff, delta, programCount }) => {
          const srcMeta = latestCutoff
            ? DATA_SOURCE_META[latestCutoff.sourceType]
            : DATA_SOURCE_META.pending_verification;
          return (
            <SpotlightCard
              key={uni.id}
              interactive
              accent={latestCutoff?.sourceType === "official" ? "emerald" : "champagne"}
              onClick={() => {
                setSelectedProgramKey(
                  latestCutoff ? getKaoyanProgramKey(latestCutoff) : ""
                );
                setSelectedUniId(uni.id);
              }}
              className="p-5 flex flex-col justify-between gap-4"
            >
              {/* Anchor 1 */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white truncate">
                      {uni.name}
                    </h3>
                    <span className="text-[10.5px] font-mono text-fg-muted shrink-0">
                      {uni.tier}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-fg-muted">
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="w-3 h-3" />
                      {uni.city}
                    </span>
                    {uni.isSelfLine && <span>· 34 所自划线</span>}
                  </div>
                </div>
                <Badge variant={srcMeta.badgeVariant}>{srcMeta.label}</Badge>
              </div>

              {/* Anchor 2 */}
              {latestCutoff ? (
                <div className={cn(
                  "rounded-xl border p-3 space-y-1.5",
                  latestCutoff.sourceType === "official" ? "bg-emerald-500/[0.06] border-emerald-400/20" : "bg-amber-500/[0.06] border-amber-400/20"
                )}>
                  <div className="text-[11px] text-emerald-200 font-medium">
                    {latestCutoff.year} · {[latestCutoff.departmentCode, latestCutoff.department].filter(Boolean).join(" ")} ·{" "}
                    {latestCutoff.majorCode} {latestCutoff.majorName}（
                    {[latestCutoff.direction, latestCutoff.degreeType, latestCutoff.studyMode].filter(Boolean).join(" · ")}）
                  </div>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-[10.5px] text-fg-muted mr-1.5">
                        {cutoffLabel(latestCutoff)} · {kaoyanScoreScale(latestCutoff.majorCode)} 分制
                      </span>
                      <span className="text-xl font-mono font-bold text-white tabular-nums">
                        {latestCutoff.cutoffScore}
                      </span>
                      <span className="text-[11px] text-fg-muted ml-0.5">分</span>
                    </div>
                    {delta !== null && (
                      <span
                        className={cn(
                          "font-mono text-xs font-semibold tabular-nums",
                          delta >= 0 ? "text-emerald-300" : "text-rose-300"
                        )}
                      >
                        较该线 {delta >= 0 ? `+${delta}` : delta} 分
                      </span>
                    )}
                  </div>
                  {latestCutoff.examSubjectNote && (
                    <div className="text-[10.5px] text-fg-secondary">{latestCutoff.examSubjectNote}</div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-black/25 border border-white/[0.06] p-3 text-xs text-fg-muted leading-relaxed space-y-1.5">
                  <div>暂未收录「{major}」的该校院系明细线。</div>
                  <a
                    href={uni.officialAdmissionsUrl || "https://yz.chsi.com.cn/"}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] hover:underline"
                  >
                    <span>前往该校官方研招网核对</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {/* Anchor 3 */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08] text-[11px]">
                {latestCutoff && (
                  <span className="text-fg-secondary truncate">{programCount} 个院系/专业可查</span>
                )}
                <span className="inline-flex items-center gap-0.5 text-[#e8d5ce] shrink-0 font-medium ml-auto">
                  <span>详情</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </SpotlightCard>
          );
        })}
      </div>
        </>
      )}

      {/* Progressive-Disclosure Detail Drawer */}
      <Drawer
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedUniId(null)}
        title={selectedEntry ? selectedEntry.uni.name : ""}
        subtitle={
          selectedEntry
            ? `${selectedEntry.uni.tier} · ${selectedEntry.uni.city} · 当前查看学科：${major}`
            : ""
        }
      >
        {selectedEntry && (
          <div className="space-y-5">
            {/* Three-Level Score Line Architecture */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-white">
                三级分数线分列核查
              </div>

              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-white">1. 国家线（教育部）</div>
                  <div className="text-[11px] text-fg-muted mt-0.5">
                    按学科门类与 A/B 类地区逐年公布，不将单一固定值套用于所有专业
                  </div>
                </div>
                <a
                  href="https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202602/W020260228373276320816.pdf"
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-[11px] text-[#e8d5ce] hover:underline"
                >
                  查 2026 年国家线
                </a>
              </div>

              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-white">2. 学校基本复试线</div>
                  <div className="text-[11px] text-fg-muted mt-0.5">
                    {selectedEntry.uni.isSelfLine
                      ? "34 所自划线高校校线按门类单独划定，独立于各院系具体入围线"
                      : "非自划线高校原则上参照国家线，以学校研究生院公告为准"}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-medium text-white">
                    3. 分数记录与出处
                  </div>
                  <div className="flex flex-wrap items-center gap-1 rounded-full bg-black/30 border border-white/10 p-0.5">
                    {(["all", 2026, 2025, 2024] as const).map((yr) => (
                      <button
                        key={String(yr)}
                        type="button"
                        onClick={() => setYearFilter(yr)}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] transition-colors cursor-pointer",
                          yearFilter === yr
                            ? "bg-[#e8d5ce] text-black font-semibold"
                            : "text-white/65 hover:text-white"
                        )}
                      >
                        {yr === "all" ? "全部年份" : `${yr}年`}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedEntry.programs.size > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-fg-secondary">
                        选择院系与专业（共 {selectedEntry.programs.size} 项 · 按院系分组，区分学硕/专硕）
                      </span>
                      <div className="flex items-center gap-1 rounded-full bg-black/40 border border-white/10 p-0.5">
                        {(["all", "学术硕士", "专业硕士"] as const).map((deg) => (
                          <button
                            key={deg}
                            type="button"
                            onClick={() => setDrawerDegreeFilter(deg)}
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] transition-colors cursor-pointer",
                              drawerDegreeFilter === deg
                                ? "bg-[#e8d5ce] text-black font-semibold"
                                : "text-white/65 hover:text-white"
                            )}
                          >
                            {deg === "all" ? "全部" : deg === "学术硕士" ? "学硕" : "专硕"}
                          </button>
                        ))}
                      </div>
                    </div>

                    {selectedEntry.programs.size > 4 && (
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fg-muted" />
                        <input
                          value={drawerProgQuery}
                          onChange={(e) => setDrawerProgQuery(e.target.value)}
                          placeholder="在当前学校内搜院系 / 专业 / 代码（如 软件学院、085405）..."
                          aria-label="在当前学校内筛选院系与专业"
                          className="w-full rounded-xl bg-[#090e1a] border border-white/15 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-fg-muted outline-none focus:border-[#e6cf98]/55"
                        />
                      </div>
                    )}

                    <div
                      role="listbox"
                      aria-label="选择院系和专业"
                      className="max-h-56 overflow-y-auto rounded-xl border border-white/12 bg-[#090e1a]/95 p-2 space-y-2.5"
                    >
                      {drawerProgramGroups.length === 0 ? (
                        <div className="py-3 text-center text-[11px] text-fg-muted">
                          当前筛选下无匹配专业，可清空关键词或切换「全部」学位类型。
                        </div>
                      ) : (
                        drawerProgramGroups.map((grp) => (
                          <div key={grp.departmentLabel} className="space-y-1">
                            <div className="px-2 py-0.5 text-[10.5px] font-semibold text-[#e6cf98] tracking-wide flex items-center justify-between">
                              <span className="truncate">{grp.departmentLabel}</span>
                              <span className="font-mono text-white/40">{grp.programs.length}</span>
                            </div>
                            <div className="space-y-1">
                              {grp.programs.map(({ programKey: pk, sample, latestScore }) => {
                                const isActive = pk === programKey;
                                return (
                                  <button
                                    key={pk}
                                    type="button"
                                    role="option"
                                    aria-selected={isActive}
                                    onClick={() => setSelectedProgramKey(pk)}
                                    className={cn(
                                      "w-full text-left rounded-lg px-2.5 py-2 text-xs transition-all cursor-pointer flex items-center justify-between gap-2 border",
                                      isActive
                                        ? "bg-[#e8d5ce]/15 border-[#e8d5ce]/55 text-white"
                                        : "bg-white/[0.02] border-transparent text-white/80 hover:bg-white/[0.06] hover:border-white/10"
                                    )}
                                  >
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-mono text-[11px] text-[#e8d5ce]">
                                          {sample.majorCode}
                                        </span>
                                        <span className="font-medium text-white truncate">
                                          {sample.majorName}
                                        </span>
                                        <span
                                          className={cn(
                                            "rounded px-1.5 py-0.5 text-[9.5px] font-medium shrink-0",
                                            sample.degreeType === "学术硕士"
                                              ? "bg-sky-500/20 text-sky-200"
                                              : "bg-amber-500/20 text-amber-200"
                                          )}
                                        >
                                          {sample.degreeType === "学术硕士" ? "学硕" : "专硕"}
                                        </span>
                                      </div>
                                      {(sample.direction || sample.studyMode) && (
                                        <div className="text-[10.5px] text-fg-muted truncate">
                                          {[sample.direction, sample.studyMode, cutoffLabel(sample)]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </div>
                                      )}
                                    </div>
                                    <span className="font-mono text-xs font-semibold text-emerald-300 shrink-0">
                                      {latestScore}分
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {programCutoffs.length > 0 && (
                  <p className="text-[11px] text-fg-muted">学校基本线和院系复试线分别展示。第三方整理数据仅供参考，报考前请核对当年公告。</p>
                )}

                {programCutoffs.length > 0 ? (
                  programCutoffs.map((c) => {
                    const programTotal = kaoyanScoreScale(c.majorCode);
                    const diff = programTotal === scoreScale ? userScore - c.cutoffScore : null;
                    const source = DATA_SOURCE_META[c.sourceType];
                    return (
                      <div
                        key={c.id}
                        className={cn(
                          "rounded-xl border p-3 space-y-2 text-xs",
                          c.sourceType === "official" ? "bg-emerald-500/[0.07] border-emerald-400/25" : "bg-amber-500/[0.06] border-amber-400/20"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">
                            {c.year} 年 · {[c.departmentCode, c.department].filter(Boolean).join(" ")} · {cutoffLabel(c)}
                          </span>
                          <span className="font-mono text-base font-bold text-white whitespace-nowrap">
                            {c.cutoffScore} 分（{programTotal} 分制）
                          </span>
                        </div>
                        <div className="text-[11px] text-white/85 space-y-0.5">
                          <div>
                            适用项目：{c.majorCode} {c.majorName}（{[c.direction, c.degreeType, c.studyMode].filter(Boolean).join(" · ")}）
                          </div>
                          {c.subjectCutoffs && (
                            <div>
                              {programTotal === 300 ? "单科线（管理类综合 / 外语）" : "单科线（政治 / 外语 / 业务课一 / 业务课二）"}
                              {": "}{(programTotal === 300 ? c.subjectCutoffs.slice(0, 2) : c.subjectCutoffs).map((score) => score || "—").join(" / ")}
                            </div>
                          )}
                          {c.subjectThresholdNote && <div>单科线：{c.subjectThresholdNote}</div>}
                          {c.examSubjectNote && <div>初试科目说明：{c.examSubjectNote}</div>}
                          {c.admissionRuleNote && <div className="font-medium text-amber-200">{c.admissionRuleNote}</div>}
                          {diff === null ? (
                            <div>切换为 {programTotal} 分制可比较你的预估分。</div>
                          ) : (
                          <div>
                            初试总分差（{c.year} {c.department}{" "}
                            {c.majorCode} {c.degreeType} {cutoffLabel(c)}{" "}
                            {c.cutoffScore} 分（{programTotal} 分制））：
                            <strong
                              className={cn(
                                "ml-1 font-mono",
                                diff >= 0 ? "text-emerald-300" : "text-rose-300"
                              )}
                            >
                              {diff >= 0 ? `+${diff} 分` : `${diff} 分`}
                            </strong>
                          </div>
                          )}
                        </div>
                        <a
                          href={c.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] hover:underline"
                        >
                          <Badge variant={source.badgeVariant}>{source.label}</Badge>
                          <span>查看出处：{c.sourceTitle}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-1.5 text-[11px] text-fg-muted leading-relaxed">
                    <div>
                      暂未收录 {selectedEntry.uni.name} 在当前筛选条件下的具体院系复试线（严禁使用国家线或估算分冒充院系线）。
                    </div>
                    <a
                      href={selectedEntry.uni.officialAdmissionsUrl || "https://yz.chsi.com.cn/"}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#e8d5ce] hover:underline"
                    >
                      <span>前往 {selectedEntry.uni.name} 官方研招网直接核对</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Verified-Only 5-Year Curve (Allows Missing Years) */}
            <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-fg-muted">
                  {yearSeries[0] !== null || yearSeries[1] !== null
                    ? "2022–2026 年复试线"
                    : "2024–2026 年复试线"}
                </span>
                {programScale && (
                  <span className="font-mono text-emerald-300">
                    {programScale === scoreScale ? "你的预估 " + userScore + " 分" : programScale + " 分制"}
                  </span>
                )}
              </div>
              <CutoffYearChart
                scores={yearSeries}
                userScore={programScale === scoreScale ? userScore : null}
                referenceYears={referenceYears}
              />
              {referenceYears.size > 0 && (
                <p className="text-[11px] text-amber-200">黄色标记为第三方整理的数据。</p>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button
                className="w-full rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
                onClick={() => void handleRunAiEval(selectedEntry.uni.name)}
                disabled={aiLoading}
              >
                <Sparkles className="w-4 h-4" />
                <span>AI 分析报考「{selectedEntry.uni.name}」的备考规划</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  const chosen =
                    programCutoffs[0] ?? selectedEntry.cutoffs[0] ?? null;
                  if (chosen) {
                    const pCase = createKaoyanCaseFromProgram({
                      owner: accountScope,
                      universityName: selectedEntry.uni.name,
                      program: chosen,
                      userScore,
                      resumeSummary:
                        resume.projects[0]?.summary || resume.targetRole || "",
                    });
                    saveUserPracticeCase(accountScope, pCase);
                    triggerToast(
                      `已带入「${selectedEntry.uni.name} · ${chosen.majorCode} ${chosen.majorName}」公告进入复试模拟`
                    );
                    router.push("/defense-lab?scenario=kaoyan&tab=stage");
                  } else {
                    router.push("/defense-lab?scenario=kaoyan");
                  }
                }}
                className="w-full min-h-[44px] rounded-full gap-1.5"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>
                  {programCutoffs[0]
                    ? `带着「${programCutoffs[0].majorName}」进入复试模拟`
                    : "进入考研复试模拟面"}
                </span>
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
