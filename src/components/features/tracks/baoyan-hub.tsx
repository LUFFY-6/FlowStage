"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  ExternalLink,
  FileEdit,
  Globe,
  GraduationCap,
  Loader2,
  MapPin,
  Mic,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useFlowStage } from "@/lib/flowstage-store";
import { createBaoyanCaseFromProfile } from "@/lib/practice-case/demo-cases";
import { saveUserPracticeCase } from "@/lib/practice-case/storage";
import { UNIVERSITY_REGIONS } from "@/data/kaoyan-constants";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { TrackDeepEvalResult } from "./track-ai-eval-panel";

const fieldClass =
  "w-full rounded-xl border border-white/[0.12] bg-white/[0.045] px-3 py-2 text-sm text-[#f4f5f2] placeholder:text-white/35 outline-none backdrop-blur-md focus:border-[#e6cf98]/55 focus:bg-white/[0.08] transition-colors";

interface BaoyanFormState {
  school: string;
  undergraduateMajor: string;
  targetMajor: string;
  targetSchool: string;
  preferredCities: string;
  ranking: string;
  gpa: string;
  cet6: string;
  language: string;
  research: string;
  additional: string;
}

const EMPTY_FORM: BaoyanFormState = {
  school: "",
  undergraduateMajor: "",
  targetMajor: "",
  targetSchool: "",
  preferredCities: "",
  ranking: "",
  gpa: "",
  cet6: "",
  language: "",
  research: "",
  additional: "",
};

const COMMON_MAJORS = [
  "计算机科学与技术",
  "软件工程",
  "人工智能",
  "电子信息",
  "控制科学与工程",
  "金融",
  "会计",
  "法学",
  "新闻传播学",
  "临床医学",
  "机械工程",
  "数学",
  "应用统计",
  "教育学",
  "外国语言文学",
];

export function BaoyanHub() {
  const router = useRouter();
  const { aiConfig, hasAiAccess, accountScope, setAiConfigOpen, resume, triggerToast } =
    useFlowStage();
  const majorOptionsId = useId();
  const storageKey = `fs-baoyan-state-v1:${accountScope}`;

  const [form, setForm] = useState<BaoyanFormState>(EMPTY_FORM);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [result, setResult] = useState<TrackDeepEvalResult | null>(null);
  const [staleHint, setStaleHint] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);

  // Restore saved form & last evaluation per accountScope
  useEffect(() => {
    setHydrated(false);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          form?: Partial<BaoyanFormState>;
          selectedRegions?: string[];
          result?: TrackDeepEvalResult | null;
        };
        setForm({ ...EMPTY_FORM, ...(parsed.form ?? {}) });
        setSelectedRegions(
          Array.isArray(parsed.selectedRegions) ? parsed.selectedRegions : []
        );
        setResult(parsed.result ?? null);
        setStaleHint(false);
      } else {
        setForm(EMPTY_FORM);
        setSelectedRegions([]);
        setResult(null);
      }
    } catch {
      setForm(EMPTY_FORM);
      setSelectedRegions([]);
      setResult(null);
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ form, selectedRegions, result })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [hydrated, storageKey, form, selectedRegions, result]);

  const updateField = (key: keyof BaoyanFormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
    if (result) setStaleHint(true);
  };

  const handleSyncFromResume = () => {
    const projectSummary = resume.projects
      .slice(0, 3)
      .map((p) => `${p.name}${p.role ? `（${p.role}）` : ""}：${p.summary}`)
      .join("\n");
    const awardsSummary =
      resume.certificates && resume.certificates.length > 0
        ? `竞赛/证书荣誉：${resume.certificates.slice(0, 4).join("、")}`
        : "";

    setForm((prev) => ({
      ...prev,
      school: resume.education.school || prev.school,
      undergraduateMajor: resume.education.major || prev.undergraduateMajor,
      targetMajor: prev.targetMajor || resume.education.major || "",
      gpa: resume.education.gpa || prev.gpa,
      research: projectSummary || prev.research,
      additional: awardsSummary || prev.additional,
    }));
    if (result) setStaleHint(true);
    triggerToast("已从当前主简历同步院校、专业、GPA 与科研项目");
  };

  function toggleRegion(region: string) {
    setError("");
    if (result) setStaleHint(true);
    if (region === "不限") {
      setSelectedRegions([]);
      return;
    }
    setSelectedRegions((prev) =>
      prev.includes(region)
        ? prev.filter((r) => r !== region)
        : [...prev, region]
    );
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const undergraduateMajor = form.undergraduateMajor.trim();
    const targetMajor = form.targetMajor.trim();
    if (!undergraduateMajor || !targetMajor) {
      setError("请填写本科专业和申请专业或研究方向。");
      return;
    }
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      return;
    }

    const profile = {
      本科院校: form.school.trim(),
      本科专业: undergraduateMajor,
      申请专业或研究方向: targetMajor,
      意向院系: form.targetSchool.trim(),
      意向地域: selectedRegions.length > 0 ? selectedRegions : ["不限"],
      意向城市: form.preferredCities.trim(),
      专业排名: form.ranking.trim(),
      GPA: form.gpa.trim(),
      CET6: form.cet6.trim(),
      其他英语成绩: form.language.trim(),
      科研与项目: form.research.trim(),
      其他经历与申请偏好: form.additional.trim(),
    };

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "baoyan_deep_eval",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          userProfileJson: JSON.stringify(profile),
        }),
      });
      const data = await response.json();
      if (
        !response.ok ||
        typeof data.evaluation?.summary !== "string" ||
        !data.evaluation.summary.trim()
      ) {
        throw new Error(data.error || "暂时无法生成分析，请重试。");
      }
      setResult(data.evaluation);
      setStaleHint(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "网络异常，请重试。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1520px] space-y-6 px-4 py-6 sm:px-6">
      {/* Hero Banner */}
      <SpotlightCard className="rounded-3xl border border-white/[0.1] bg-[#131118]/88 p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" className="border-[#e8d5ce]/30 text-[#e8d5ce]">
                <Award className="mr-1 h-3 w-3" />
                保研推免全链路定位
              </Badge>
              <Badge variant="emerald">
                联网检索 + 站内 985/211 库核验
              </Badge>
            </div>
            <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              <GraduationCap className="h-7 w-7 text-[#e8d5ce]" />
              <span>AI 保研梯度定位与夏令营备战</span>
            </h1>
            <p className="text-xs sm:text-sm text-fg-secondary leading-relaxed">
              结合你的真实绩点排名、科研项目与站内已核验 985/211 学科与考研线库，客观拆解冲刺 / 稳妥 / 保底梯队与补强动作；无联网证据时不编造网评与就业结论。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSyncFromResume}
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#e8d5ce]" />
              <span>一键同步主简历背景</span>
            </Button>
            <Link href="/resume">
              <Button variant="ghost" size="sm">
                <FileEdit className="h-3.5 w-3.5" />
                <span>导师方向对齐</span>
              </Button>
            </Link>
          </div>
        </div>
      </SpotlightCard>

      {/* Main Form Card */}
      <section className="space-y-5 rounded-3xl border border-white/[0.1] bg-white/[0.03] backdrop-blur-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">我的申请背景档案</h2>
            <p className="text-xs text-fg-muted mt-0.5">
              表单与定位结果会自动按当前账号保存，切换至简历或演练台后再返回也不会丢失。
            </p>
          </div>
          {staleHint && (
            <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] text-amber-200">
              背景已更新，点击「重新生成保研定位」可刷新建议
            </span>
          )}
        </div>

        <form className="space-y-5" onSubmit={analyze}>
          <fieldset disabled={loading} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>本科院校（选填，用于锁定保底底线）</span>
              <input
                name="school"
                value={form.school}
                onChange={(e) => updateField("school", e.target.value)}
                className={fieldClass}
                placeholder="如 郑州大学 / 武汉大学"
                maxLength={100}
              />
            </label>
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>本科专业 *</span>
              <input
                name="undergraduateMajor"
                value={form.undergraduateMajor}
                onChange={(e) => updateField("undergraduateMajor", e.target.value)}
                className={fieldClass}
                placeholder="如 人工智能 / 计算机科学与技术"
                maxLength={100}
                required
              />
            </label>
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>申请专业或研究方向 *</span>
              <input
                name="targetMajor"
                value={form.targetMajor}
                onChange={(e) => updateField("targetMajor", e.target.value)}
                className={fieldClass}
                list={majorOptionsId}
                placeholder="可选常见专业，也可直接输入"
                maxLength={120}
                required
              />
            </label>
            <datalist id={majorOptionsId}>
              {COMMON_MAJORS.map((major) => (
                <option key={major} value={major} />
              ))}
            </datalist>

            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>意向学校或院系（选填）</span>
              <input
                name="targetSchool"
                value={form.targetSchool}
                onChange={(e) => updateField("targetSchool", e.target.value)}
                className={fieldClass}
                maxLength={200}
                placeholder="不填也会自动推荐 6 所匹配院校"
              />
            </label>
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>专业排名（选填）</span>
              <input
                name="ranking"
                value={form.ranking}
                onChange={(e) => updateField("ranking", e.target.value)}
                className={fieldClass}
                placeholder="如 12/120 或前 10%"
                maxLength={50}
              />
            </label>
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>GPA（选填）</span>
              <input
                name="gpa"
                value={form.gpa}
                onChange={(e) => updateField("gpa", e.target.value)}
                className={fieldClass}
                placeholder="如 3.7/4.0"
                maxLength={50}
              />
            </label>

            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>英语六级（选填）</span>
              <input
                name="cet6"
                type="number"
                min={0}
                max={710}
                step={1}
                value={form.cet6}
                onChange={(e) => updateField("cet6", e.target.value)}
                className={fieldClass}
                placeholder="如 520"
              />
            </label>
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>其他英语成绩（选填）</span>
              <input
                name="language"
                value={form.language}
                onChange={(e) => updateField("language", e.target.value)}
                className={fieldClass}
                maxLength={150}
                placeholder="如 雅思 7.0 或托福 100"
              />
            </label>
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85">
              <span>具体意向城市（选填）</span>
              <input
                name="preferredCities"
                value={form.preferredCities}
                onChange={(e) => updateField("preferredCities", e.target.value)}
                className={fieldClass}
                maxLength={120}
                placeholder="如：上海、杭州、武汉、深圳"
              />
            </label>

            {/* 意向地域多选 */}
            <div className="space-y-2 text-xs sm:text-sm text-white/85 sm:col-span-2 lg:col-span-3">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#e8d5ce]" />
                <span>意向地域（可多选，默认不限）</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["不限", ...UNIVERSITY_REGIONS].map((region) => {
                  const active =
                    region === "不限"
                      ? selectedRegions.length === 0
                      : selectedRegions.includes(region);
                  return (
                    <button
                      key={region}
                      type="button"
                      onClick={() => toggleRegion(region)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${
                        active
                          ? "border-[#e8d5ce] bg-[#e8d5ce] font-semibold text-black"
                          : "border-white/12 bg-white/[0.04] text-fg-secondary hover:border-white/30 hover:text-white"
                      }`}
                    >
                      {region}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="space-y-1.5 text-xs sm:text-sm text-white/85 sm:col-span-2 lg:col-span-3">
              <span>科研与项目（选填）</span>
              <textarea
                name="research"
                value={form.research}
                onChange={(e) => updateField("research", e.target.value)}
                className={fieldClass}
                rows={3}
                maxLength={2000}
                placeholder="研究方向、做过的项目、你的贡献，以及已有成果"
              />
            </label>
            <label className="space-y-1.5 text-xs sm:text-sm text-white/85 sm:col-span-2 lg:col-span-3">
              <span>其他经历与申请偏好（选填）</span>
              <textarea
                name="additional"
                value={form.additional}
                onChange={(e) => updateField("additional", e.target.value)}
                className={fieldClass}
                rows={2}
                maxLength={1500}
                placeholder="学科竞赛、实习、跨专业经历，或学硕/专硕/直博偏好"
              />
            </label>
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={loading} className="min-h-[44px]">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>
                {loading
                  ? "正在联网检索去向并生成梯度定位…"
                  : result
                  ? "重新生成保研定位"
                  : "开始 AI 保研定位"}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => {
                const pCase = createBaoyanCaseFromProfile({
                  owner: accountScope,
                  targetSchool: form.targetSchool || "目标 985/211 课题组",
                  targetMajor:
                    form.targetMajor ||
                    form.undergraduateMajor ||
                    resume.education.major ||
                    "计算机科学与技术",
                  researchText:
                    form.research ||
                    resume.projects[0]?.summary ||
                    "本科参与课题组科研项目，负责实验管线搭建与基线复现。",
                  rankingText: [form.ranking, form.gpa].filter(Boolean).join(" · "),
                });
                saveUserPracticeCase(accountScope, pCase);
                triggerToast("已携带科研经历与导师方向进入夏令营追问演练");
                router.push("/defense-lab?scenario=baoyan&tab=stage");
              }}
            >
              <Mic className="h-4 w-4 text-[#e6cf98]" />
              <span>带科研经历进入夏令营追问演练</span>
            </Button>
          </div>
        </form>

        <div aria-live="polite">
          {error && <p className="text-sm text-red-400">{error}</p>}
          {result && (
            <div className="space-y-5 rounded-[22px] border border-white/[0.14] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/42 to-[#070b15]/52 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] p-5 text-sm">
              {/* Zone 1: Overall Summary */}
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-white">
                  保研定位分析
                </h3>
                <p className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 leading-relaxed text-white/90">
                  {result.summary}
                </p>
              </div>

              {/* Zone 2: Strengths vs Weaknesses */}
              {((Array.isArray(result.strengths) && result.strengths.length > 0) ||
                (Array.isArray(result.weaknesses) &&
                  result.weaknesses.length > 0)) && (
                <div className="grid gap-3 md:grid-cols-2">
                  {Array.isArray(result.strengths) &&
                    result.strengths.length > 0 && (
                      <div className="space-y-2 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.07] p-4">
                        <h4 className="font-semibold text-emerald-300">
                          核心优势
                        </h4>
                        <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-white/90">
                          {result.strengths.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  {Array.isArray(result.weaknesses) &&
                    result.weaknesses.length > 0 && (
                      <div className="space-y-2 rounded-xl border border-amber-400/25 bg-amber-500/[0.07] p-4">
                        <h4 className="font-semibold text-amber-200">
                          核心劣势与风险
                        </h4>
                        <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-white/90">
                          {result.weaknesses.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}

              {/* Zone 3: Tiered Recommended Universities */}
              {Array.isArray(result.recommendedTargets) &&
                result.recommendedTargets.length > 0 &&
                (() => {
                  const groups = [
                    {
                      key: "冲刺",
                      title: "冲刺院校",
                      subtitle: "向上够一够 · 拼科研与竞赛亮点",
                      border: "border-rose-400/25 bg-rose-500/[0.05]",
                      badge: "border-rose-400/35 bg-rose-500/15 text-rose-200",
                      items: result.recommendedTargets.filter((t) =>
                        (t.tier || "").includes("冲刺")
                      ),
                    },
                    {
                      key: "稳妥",
                      title: "稳妥主申",
                      subtitle: "核心匹配档 · 重点投递发力",
                      border: "border-sky-400/25 bg-sky-500/[0.05]",
                      badge: "border-sky-400/35 bg-sky-500/15 text-sky-200",
                      items: result.recommendedTargets.filter(
                        (t) =>
                          (t.tier || "").includes("稳妥") ||
                          (t.tier || "").includes("主申")
                      ),
                    },
                    {
                      key: "保底",
                      title: "保底兜底",
                      subtitle: "参照院校（需核实推免资格与名额）",
                      border: "border-emerald-400/25 bg-emerald-500/[0.05]",
                      badge:
                        "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
                      items: result.recommendedTargets.filter((t) =>
                        (t.tier || "").includes("保底")
                      ),
                    },
                  ];
                  const categorizedCount = groups.reduce(
                    (s, g) => s + g.items.length,
                    0
                  );
                  const leftovers =
                    categorizedCount < result.recommendedTargets.length
                      ? result.recommendedTargets.filter(
                          (t) =>
                            !(t.tier || "").includes("冲刺") &&
                            !(t.tier || "").includes("稳妥") &&
                            !(t.tier || "").includes("主申") &&
                            !(t.tier || "").includes("保底")
                        )
                      : [];
                  if (leftovers.length > 0) {
                    groups[1].items = [...groups[1].items, ...leftovers];
                  }

                  return (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-semibold text-[#e8d5ce]">
                          推荐院校分区（冲刺 / 稳妥 / 保底）
                        </h4>
                        <span className="text-[11px] text-fg-muted">
                          综合往年去向、学校层次、优势学科、地域就业、考研线与口碑生成
                        </span>
                      </div>
                      <div className="grid gap-3 lg:grid-cols-3">
                        {groups.map((group) => (
                          <div
                            key={group.key}
                            className={`space-y-2.5 rounded-xl border p-3.5 ${group.border}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-sm font-semibold text-white">
                                  {group.title}
                                </div>
                                <div className="text-[11px] text-fg-muted">
                                  {group.subtitle}
                                </div>
                              </div>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${group.badge}`}
                              >
                                {group.items.length} 所
                              </span>
                            </div>

                            {group.items.length > 0 ? (
                              <div className="space-y-2.5">
                                {group.items.map((target, idx) => (
                                  <div
                                    key={idx}
                                    className="space-y-2 rounded-lg border border-white/10 bg-black/35 p-3"
                                  >
                                    <div className="text-xs font-semibold text-white">
                                      {target.name}
                                    </div>

                                    <div className="flex flex-wrap gap-1">
                                      {target.schoolTier && (
                                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/90">
                                          {target.schoolTier}
                                        </span>
                                      )}
                                      {target.region && (
                                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-200">
                                          {target.region}
                                        </span>
                                      )}
                                      {target.disciplineTag && (
                                        <span className="rounded bg-[#e8d5ce]/15 px-1.5 py-0.5 text-[10px] text-[#e8d5ce]">
                                          {target.disciplineTag}
                                        </span>
                                      )}
                                      {target.kaoyanRef &&
                                        !/暂无|无站内/.test(target.kaoyanRef) && (
                                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200">
                                            考研参照：{target.kaoyanRef}
                                          </span>
                                        )}
                                    </div>

                                    <div className="space-y-1 text-[11px] leading-relaxed text-fg-secondary">
                                      <p>
                                        <span className="text-white/85 font-medium">
                                          综合评判：
                                        </span>
                                        {target.reason}
                                      </p>
                                      {target.historicalFlow &&
                                        !/无站内数据|暂无数据|未查到|无数据|不详/.test(
                                          target.historicalFlow
                                        ) && (
                                          <p>
                                            <span className="text-white/85 font-medium">
                                              往年去向：
                                            </span>
                                            {target.historicalFlow}
                                          </p>
                                        )}
                                      {target.employmentNote && (
                                        <p>
                                          <span className="text-white/85 font-medium">
                                            就业水平：
                                          </span>
                                          {target.employmentNote}
                                        </p>
                                      )}
                                      {target.reputationNote && (
                                        <p>
                                          <span className="text-white/85 font-medium">
                                            网上评价：
                                          </span>
                                          {target.reputationNote}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-fg-muted">
                                本档暂无额外推荐
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

              {/* Zone 4: Gaps */}
              {Array.isArray(result.gaps) && result.gaps.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-white">差距与立刻补强动作</h4>
                  <div className="grid gap-2 md:grid-cols-2">
                    {result.gaps.map((gap, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-white/8 bg-black/25 p-3 text-xs leading-relaxed"
                      >
                        <strong className="text-white">{gap.area}：</strong>
                        <span className="text-rose-200/90">{gap.issue}</span>{" "}
                        <span className="text-fg-secondary">{gap.fixAction}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Zone 5: Materials & Interview */}
              <div className="grid gap-3 md:grid-cols-2">
                {[
                  ["材料准备", result.resumeUpgradeTips],
                  ["考核准备", result.interviewFocus],
                ].map(
                  ([label, items]) =>
                    Array.isArray(items) &&
                    items.length > 0 && (
                      <div
                        key={String(label)}
                        className="space-y-1.5 rounded-xl border border-white/8 bg-white/[0.025] p-3.5"
                      >
                        <h4 className="font-semibold text-white">{label}</h4>
                        <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-fg-secondary">
                          {items.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )
                )}
              </div>

              {/* Evidence & Live Web Search Provenance */}
              {result.evidenceMeta && (
                <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-white/90">
                    <Globe className="h-3.5 w-3.5 text-[#e8d5ce]" />
                    <span className="font-semibold">本次推荐依据与检索来源</span>
                    {result.evidenceMeta.undergradTier && (
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10.5px] text-white/80">
                        本科底线：{result.evidenceMeta.undergradSchool || "未填"}（
                        {result.evidenceMeta.undergradTier}）
                      </span>
                    )}
                    {typeof result.evidenceMeta.matchedLocalSchoolsCount ===
                      "number" && (
                      <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[10.5px] text-sky-200">
                        站内 985/211 学科与考研库匹配{" "}
                        {result.evidenceMeta.matchedLocalSchoolsCount} 所候选校
                      </span>
                    )}
                  </div>
                  {result.evidenceMeta.webSearchNote && (
                    <p className="text-[11px] text-fg-muted">
                      {result.evidenceMeta.webSearchNote}
                    </p>
                  )}
                  {Array.isArray(result.evidenceMeta.webSources) &&
                    result.evidenceMeta.webSources.length > 0 && (
                      <div className="grid gap-1.5 pt-1 sm:grid-cols-2">
                        {result.evidenceMeta.webSources.map((src, idx) => (
                          <a
                            key={idx}
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-start justify-between gap-2 rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-2 text-[11px] text-fg-secondary transition-colors hover:border-[#e8d5ce]/35 hover:text-white"
                          >
                            <span className="line-clamp-1">
                              {src.queryTag ? `[${src.queryTag}] ` : ""}
                              {src.title}
                            </span>
                            <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[#e8d5ce]" />
                          </a>
                        ))}
                      </div>
                    )}
                </div>
              )}

              {/* Closed-loop Next Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8d5ce]/20 bg-[#e8d5ce]/[0.06] px-4 py-3">
                <span className="text-xs text-white/90">
                  下一步闭环：结合定位结论打磨学术简历，并进入夏令营模拟面试实战压测
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href="/resume">
                    <Button variant="outline" size="sm">
                      <FileEdit className="h-3.5 w-3.5 text-[#e8d5ce]" />
                      <span>去简历工坊对齐导师方向</span>
                    </Button>
                  </Link>
                  <Link href="/studio">
                    <Button size="sm">
                      <Mic className="h-3.5 w-3.5" />
                      <span>去演练舞台夏令营模拟面</span>
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
