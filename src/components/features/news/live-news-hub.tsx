"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  BookmarkPlus,
  BookOpenCheck,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  Globe2,
  GraduationCap,
  Landmark,
  Loader2,
  Newspaper,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFlowStage, type WorkflowTrack } from "@/lib/flowstage-store";
import {
  isValidNewsTrack,
  type LiveNewsItem,
  type NewsTrackId,
  type TrackNewsResponse,
} from "@/lib/live-news-fetcher";
import {
  appendLiveKaogongQuestions,
  appendLiveKaogongTopics,
  normalizeAiKaogongQuestion,
  normalizeAiKaogongTopic,
} from "@/lib/kaogong-live-storage";
import { cn } from "@/lib/utils";

const TRACK_TABS: {
  id: NewsTrackId;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "kaogong", label: "考公考编 · 时政政策", short: "考公", icon: Landmark },
  { id: "career", label: "求职校招 · 行业科技", short: "求职", icon: Briefcase },
  { id: "defense", label: "竞赛答辩 · 开源前沿", short: "答辩", icon: GraduationCap },
  { id: "baoyan", label: "保研夏令营 · 高校科研", short: "保研", icon: Award },
  { id: "kaoyan", label: "考研择校 · 研招时政", short: "考研", icon: BookOpenCheck },
  { id: "abroad", label: "海外留学 · 全球高教", short: "留学", icon: Globe2 },
];

interface DailyBriefResult {
  headline: string;
  keyTakeaways: string[];
  actionAdvice: string[];
  hotKeywords: string[];
}

interface NewsPracticeResult {
  examAngle: string;
  impactSummary: string;
  questions: {
    question: string;
    intent: string;
    framework: string;
    sampleOpening: string;
  }[];
  quote?: {
    theme?: string;
    quote?: string;
    usage?: string;
  };
}

export function LiveNewsHub() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    workflowTrack,
    setWorkflowTrack,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const urlTrack = searchParams.get("track");
  const initialTrack: NewsTrackId = isValidNewsTrack(urlTrack)
    ? urlTrack
    : isValidNewsTrack(workflowTrack)
    ? workflowTrack
    : "kaogong";

  const [activeTrack, setActiveTrack] = useState<NewsTrackId>(initialTrack);
  const [data, setData] = useState<TrackNewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("全部");

  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const prevUrlTrackRef = useRef<string | null>(urlTrack);
  const prevWorkflowTrackRef = useRef<WorkflowTrack>(workflowTrack);

  // AI Daily Brief State (per track)
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefMap, setBriefMap] = useState<Partial<Record<NewsTrackId, DailyBriefResult>>>({});

  // Single-item AI Exam Insight / Practice State
  const [practiceLoadingId, setPracticeLoadingId] = useState<string | null>(null);
  const [practiceMap, setPracticeMap] = useState<Record<string, NewsPracticeResult>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [savedNoticeIds, setSavedNoticeIds] = useState<Record<string, boolean>>({});

  // 1) Sync when URL query param ?track= changes explicitly
  useEffect(() => {
    if (urlTrack !== prevUrlTrackRef.current) {
      prevUrlTrackRef.current = urlTrack;
      if (isValidNewsTrack(urlTrack)) {
        setActiveTrack(urlTrack);
      }
    }
  }, [urlTrack]);

  // 2) Sync when user switches global track in the top-left Navbar dropdown
  useEffect(() => {
    if (workflowTrack !== prevWorkflowTrackRef.current) {
      prevWorkflowTrackRef.current = workflowTrack;
      if (isValidNewsTrack(workflowTrack) && workflowTrack !== activeTrack) {
        setActiveTrack(workflowTrack);
        router.replace(`/news?track=${encodeURIComponent(workflowTrack)}`, {
          scroll: false,
        });
      }
    }
  }, [workflowTrack, activeTrack, router]);

  const fetchNews = useCallback(
    async (track: NewsTrackId, forceRefresh = false) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const seq = ++reqSeqRef.current;

      setFetchError(null);
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setData(null);
      }

      try {
        const res = await fetch(
          `/api/news?track=${encodeURIComponent(track)}&limit=28&refresh=${
            forceRefresh ? "1" : "0"
          }&_t=${Date.now()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );
        const rawText = await res.text();
        if (seq !== reqSeqRef.current) return;

        let json: TrackNewsResponse & { error?: string };
        try {
          json = JSON.parse(rawText) as TrackNewsResponse & { error?: string };
        } catch {
          const msg =
            res.status === 404
              ? "后端尚未加载最新 /api/news 接口（若正在运行旧版服务，请重启服务或更新部署包）"
              : `资讯接口返回非 JSON 响应（HTTP ${res.status}）`;
          setFetchError(msg);
          triggerToast(msg);
          return;
        }

        if (res.ok && Array.isArray(json?.items)) {
          setData(json);
          setSourceFilter("全部");
          if (json.items.length === 0) {
            setFetchError("当前所有外部信源均未返回内容，请检查服务器外网连通性或点击重试");
          }
          if (forceRefresh) {
            triggerToast(
              `已实时刷新「${json.trackLabel}」，最新拉取 ${json.items.length} 条权威动态`
            );
          }
        } else {
          const msg = json?.error || `实时资讯拉取失败（HTTP ${res.status}）`;
          setFetchError(msg);
          triggerToast(msg);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        if (seq !== reqSeqRef.current) return;
        const msg = "网络连接异常，未能拉取最新资讯（请确认当前服务已重启并允许访问外网）";
        setFetchError(msg);
        triggerToast(msg);
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [triggerToast]
  );

  useEffect(() => {
    void fetchNews(activeTrack, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [activeTrack, fetchNews]);

  const handleSelectTrack = (track: NewsTrackId) => {
    if (track === activeTrack) return;
    prevUrlTrackRef.current = track;
    prevWorkflowTrackRef.current = track as WorkflowTrack;
    setActiveTrack(track);
    setWorkflowTrack(track as WorkflowTrack);
    router.replace(`/news?track=${encodeURIComponent(track)}`, { scroll: false });
  };

  const sourceNames = useMemo(() => {
    if (!data?.items) return [];
    return Array.from(new Set(data.items.map((i) => i.sourceName)));
  }, [data]);

  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    const q = keyword.trim().toLowerCase();
    return data.items.filter((item) => {
      if (sourceFilter !== "全部" && item.sourceName !== sourceFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.summary} ${item.sourceName} ${item.sourceTag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, keyword, sourceFilter]);

  const activeBrief = briefMap[activeTrack] || null;

  const handleGenerateDailyBrief = async () => {
    if (!data || data.items.length === 0) return;
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先接入大模型（评委账号已免配置直连）以生成今日 AI 备考晨报");
      return;
    }
    setBriefLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "news_daily_brief",
          track: activeTrack,
          trackLabel: data.trackLabel,
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          newsItems: data.items.slice(0, 10),
        }),
      });
      const json = await res.json();
      if (res.ok && json?.headline && Array.isArray(json?.keyTakeaways)) {
        setBriefMap((prev) => ({
          ...prev,
          [activeTrack]: {
            headline: String(json.headline),
            keyTakeaways: json.keyTakeaways.map((x: unknown) => String(x)),
            actionAdvice: Array.isArray(json.actionAdvice)
              ? json.actionAdvice.map((x: unknown) => String(x))
              : [],
            hotKeywords: Array.isArray(json.hotKeywords)
              ? json.hotKeywords.map((x: unknown) => String(x))
              : [],
          },
        }));
        triggerToast("今日该方向 AI 备考晨报已生成！");
      } else {
        triggerToast(json?.error || "生成晨报失败，请稍后重试");
      }
    } catch {
      triggerToast("网络异常，未能生成 AI 晨报");
    } finally {
      setBriefLoading(false);
    }
  };

  const handleAnalyzeNewsToPractice = async (item: LiveNewsItem) => {
    if (practiceMap[item.id]) {
      setExpandedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
      return;
    }
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先接入大模型（评委账号已免配置直连）以提炼考点并衍生模拟追问");
      return;
    }
    setPracticeLoadingId(item.id);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "news_to_practice",
          track: activeTrack,
          trackLabel: data?.trackLabel || activeTrack,
          newsTitle: item.title,
          newsSummary: item.summary,
          newsSource: item.sourceName,
          newsUrl: item.url,
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.examAngle && Array.isArray(json?.questions)) {
        setPracticeMap((prev) => ({
          ...prev,
          [item.id]: {
            examAngle: String(json.examAngle),
            impactSummary: String(json.impactSummary || ""),
            questions: json.questions.map((q: Record<string, unknown>) => ({
              question: String(q.question || ""),
              intent: String(q.intent || ""),
              framework: String(q.framework || ""),
              sampleOpening: String(q.sampleOpening || ""),
            })),
            quote: json.quote
              ? {
                  theme: json.quote.theme ? String(json.quote.theme) : undefined,
                  quote: json.quote.quote ? String(json.quote.quote) : undefined,
                  usage: json.quote.usage ? String(json.quote.usage) : undefined,
                }
              : undefined,
          },
        }));
        setExpandedIds((prev) => ({ ...prev, [item.id]: true }));
        triggerToast("已提炼该热点考点与 3 道模拟演练考题！");
      } else {
        triggerToast(json?.error || "AI 提炼考点失败，请重试");
      }
    } catch {
      triggerToast("网络异常，未能完成 AI 解读");
    } finally {
      setPracticeLoadingId(null);
    }
  };

  const handleSaveToKaogongBank = (item: LiveNewsItem, insight: NewsPracticeResult) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (insight.questions.length > 0) {
      const firstQ = insight.questions[0];
      const normalizedQ = normalizeAiKaogongQuestion(
        {
          type: "综合分析",
          examSource: `实时新闻转题 · ${item.sourceName}`,
          difficulty: "高频必练",
          question: firstQ.question,
          examinerIntent: firstQ.intent,
          framework: firstQ.framework.split(/[；;。\n]+/).filter(Boolean),
          sampleAnswer: firstQ.sampleOpening,
          pitfalls: ["结合最新权威政策背景回答，切忌泛泛而谈"],
          sourceNewsTitle: item.title,
          sourceNewsUrl: item.url,
        },
        0,
        todayStr
      );
      appendLiveKaogongQuestions([normalizedQ]);
    }
    if (insight.quote?.quote) {
      const normalizedT = normalizeAiKaogongTopic(
        {
          theme: insight.quote.theme || "经济民生",
          title: item.title.slice(0, 22),
          goldenQuote: insight.quote.quote,
          policyKeywords: [item.sourceTag, "实时时政", "政策落实", "综合分析"],
          caseRef: `${item.summary}（来源：${item.sourceName}）`,
          applicableTypes: ["综合分析", "组织管理"],
          sourceNewsTitle: item.title,
          sourceNewsUrl: item.url,
        },
        0,
        todayStr
      );
      appendLiveKaogongTopics([normalizedT]);
    }
    setSavedNoticeIds((prev) => ({ ...prev, [item.id]: true }));
    triggerToast("已同步存入「公考真题库 + 时政金句库」，前往公考页即可随时背诵刷题！");
  };

  const handleGoStudioWithQuestion = (questionText: string) => {
    setWorkflowTrack(activeTrack as WorkflowTrack);
    try {
      window.sessionStorage.setItem("flowstage-custom-focus-question", questionText);
    } catch {
      // ignore
    }
    router.push(`/studio?track=${encodeURIComponent(activeTrack)}`);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-6">
      {/* Top Hero Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <Newspaper className="w-6 h-6 text-[#e8d5ce]" />
              <span>实时资讯与热点备考频道</span>
            </h1>
            <Badge variant="emerald">6 大赛道权威直连 · 实时刷新</Badge>
            {data?.fetchedAt && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-fg-muted">
                <Clock className="w-3 h-3" />
                更新于 {data.fetchedAt}
                {data.fromCache ? "（10分钟缓存）" : "（实时拉取）"}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-fg-secondary leading-relaxed">
            {data?.trackSubtitle ||
              "实时抓取各赛道权威官媒、高校高教与科技工程公开资讯源，零虚假编造；支持 AI 一键生成今日备考晨报、单条新闻秒转模拟考题与金句直达演练舞台。"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => void handleGenerateDailyBrief()}
            disabled={briefLoading || !data || data.items.length === 0}
            className="rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd] font-semibold"
          >
            {briefLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{briefLoading ? "AI 提炼今日晨报中..." : "生成今日 AI 备考晨报"}</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => void fetchNews(activeTrack, true)}
            disabled={refreshing || loading}
            className="rounded-full gap-1.5"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
            <span>{refreshing ? "正在拉取..." : "立即实时刷新"}</span>
          </Button>
        </div>
      </div>

      {/* 6-Track Switcher Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {TRACK_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTrack === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTrack(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium border transition-all cursor-pointer",
                active
                  ? "bg-white text-black font-semibold border-white shadow-[0_6px_22px_rgba(255,255,255,0.16)]"
                  : "bg-white/[0.04] text-white/80 border-white/10 hover:bg-white/[0.09] hover:text-white"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Source Telemetry + Filter Bar */}
      <div className="rounded-2xl border border-white/12 bg-white/[0.035] backdrop-blur-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-fg-muted mr-1">实时信源状态：</span>
            {data?.sourcesStatus.map((s) => (
              <span
                key={s.id}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] border font-mono",
                  s.ok
                    ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                    : "border-amber-400/30 bg-amber-500/10 text-amber-200"
                )}
              >
                {s.ok ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-amber-300" />
                )}
                <span>{s.name}</span>
                <span>{s.ok ? `${s.count}条 · ${s.latencyMs}ms` : "暂不可达"}</span>
              </span>
            ))}
          </div>
          <span className="text-[11px] font-mono text-fg-secondary">
            共 {filteredItems.length} 条真实实时资讯
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="按关键词筛选当前方向最新消息（如：人工智能、政策、就业、高校、科研…）"
              className="w-full rounded-xl bg-black/35 border border-white/12 pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-fg-muted outline-none focus:border-[#e8d5ce]/50"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {["全部", ...sourceNames].map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSourceFilter(name)}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] border cursor-pointer transition-colors",
                  sourceFilter === name
                    ? "bg-[#e8d5ce] text-black border-[#e8d5ce] font-semibold"
                    : "bg-white/[0.04] text-white/75 border-white/10 hover:text-white"
                )}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AI Daily Brief Panel */}
      {activeBrief && (
        <SpotlightCard className="p-5 sm:p-6 border border-[#e8d5ce]/35 bg-gradient-to-br from-[#e8d5ce]/12 via-[#111829]/80 to-[#090d16]/90 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#e8d5ce]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#e8d5ce]">
                今日 AI 备考情报晨报
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeBrief.hotKeywords.map((kw) => (
                <Badge key={kw} variant="sky" className="text-[10px]">
                  #{kw}
                </Badge>
              ))}
            </div>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white">{activeBrief.headline}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl bg-black/30 border border-white/10 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-emerald-300">今日核心风向（严格基于实抓新闻）</div>
              <ul className="space-y-1.5 text-xs text-white/88 leading-relaxed">
                {activeBrief.keyTakeaways.map((t, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-[#e8d5ce] font-bold">0{i + 1}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-black/30 border border-white/10 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-sky-300">本赛道考生行动建议</div>
              <ul className="space-y-1.5 text-xs text-white/88 leading-relaxed">
                {activeBrief.actionAdvice.map((a, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </SpotlightCard>
      )}

      {/* Live News Feed Grid */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#e8d5ce]" />
          <div className="text-sm font-semibold text-white">
            正在并发拉取「{TRACK_TABS.find((t) => t.id === activeTrack)?.label}」最新权威新闻…
          </div>
          <p className="text-xs text-fg-muted">
            直连官方与行业信源，实时解析发布时间、正文摘要与原文直链
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center space-y-3">
          <p className="text-sm text-white/85">
            {fetchError || "当前筛选条件下暂无最新消息"}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setKeyword("");
              setSourceFilter("全部");
              void fetchNews(activeTrack, true);
            }}
          >
            重置筛选并重新拉取
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const insight = practiceMap[item.id];
            const isExpanded = Boolean(expandedIds[item.id]);
            const isAnalyzing = practiceLoadingId === item.id;
            const isSaved = Boolean(savedNoticeIds[item.id]);

            return (
              <SpotlightCard
                key={item.id}
                className="p-5 flex flex-col justify-between gap-3.5 border border-white/10"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="sky">{item.sourceName}</Badge>
                      <span className="rounded-full bg-white/[0.06] border border-white/10 px-2 py-0.5 text-[10px] text-[#e8d5ce]">
                        {item.sourceTag}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-fg-muted">{item.publishedAt}</span>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm sm:text-base font-bold text-white hover:text-[#e8d5ce] transition-colors leading-snug"
                  >
                    {item.title}
                  </a>

                  <p className="text-xs text-fg-secondary leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isAnalyzing}
                      onClick={() => void handleAnalyzeNewsToPractice(item)}
                      className="h-7 rounded-full px-3 text-[11px] gap-1 border-[#e8d5ce]/40 text-[#e8d5ce] hover:bg-[#e8d5ce]/15"
                    >
                      {isAnalyzing ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : insight ? (
                        isExpanded ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      <span>
                        {isAnalyzing
                          ? "AI 提炼考点中..."
                          : insight
                          ? isExpanded
                            ? "收起考点与追问"
                            : `展开考点与 ${insight.questions.length} 道考题`
                          : "AI 提炼考点与模拟追问"}
                      </span>
                    </Button>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
                  >
                    <span>阅读原文</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Expanded AI Exam Insight & Practice Panel */}
                {insight && isExpanded && (
                  <div className="rounded-xl border border-[#e8d5ce]/25 bg-black/45 p-3.5 space-y-3 text-xs">
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-[#e8d5ce]">
                        核心考察视角：{insight.examAngle}
                      </div>
                      <p className="text-white/85 leading-relaxed">{insight.impactSummary}</p>
                    </div>

                    {insight.quote?.quote && (
                      <div className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 space-y-1">
                        <div className="text-[10.5px] font-semibold text-emerald-300">
                          可直接引用金句（{insight.quote.theme || "高频表达"}）
                        </div>
                        <div className="text-white/95 leading-relaxed">「{insight.quote.quote}」</div>
                      </div>
                    )}

                    <div className="space-y-2">
                      {insight.questions.map((q, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5 space-y-1.5"
                        >
                          <div className="font-semibold text-white leading-snug">
                            Q{idx + 1}. {q.question}
                          </div>
                          <div className="text-[11px] text-fg-muted">
                            考察维度：{q.intent} · 破题骨架：{q.framework}
                          </div>
                          {q.sampleOpening && (
                            <div className="text-[11px] text-[#f5e7e1]/90">
                              示范开场：{q.sampleOpening}
                            </div>
                          )}
                          <div className="pt-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGoStudioWithQuestion(q.question)}
                              className="h-6 rounded-full px-2.5 text-[10.5px] gap-1"
                            >
                              <Radio className="w-3 h-3 text-[#e8d5ce]" />
                              <span>带此题去演练舞台</span>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {activeTrack === "kaogong" && (
                      <div className="pt-1 flex justify-end">
                        <Button
                          size="sm"
                          disabled={isSaved}
                          onClick={() => handleSaveToKaogongBank(item, insight)}
                          className="h-7 rounded-full px-3 text-[11px] gap-1 bg-emerald-400 text-black hover:bg-emerald-300 font-semibold"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>{isSaved ? "已存入公考题库与金句库 ✓" : "一键存入公考真题与金句库"}</span>
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
