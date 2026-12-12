"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  Radio,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Flame,
  Sparkles,
  ExternalLink,
  Loader2,
  Newspaper,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  KAOGONG_INTERVIEW_QUESTIONS,
  KAOGONG_HOT_TOPICS,
  type KaogongQuestionCategory,
  type KaogongHotTopic,
  type KaogongHotTopicCategory,
  type KaogongInterviewQuestion,
} from "@/data/kaogong-data";
import {
  appendLiveKaogongQuestions,
  appendLiveKaogongTopics,
  loadLiveKaogongQuestions,
  loadLiveKaogongTopics,
  normalizeAiKaogongQuestion,
  normalizeAiKaogongTopic,
  saveLiveKaogongQuestions,
  saveLiveKaogongTopics,
} from "@/lib/kaogong-live-storage";
import { useFlowStage } from "@/lib/flowstage-store";
import { cn } from "@/lib/utils";

const QUESTION_CATEGORIES: (KaogongQuestionCategory | "全部")[] = [
  "全部",
  "综合分析",
  "组织管理",
  "应急应变",
  "人际沟通",
  "情景模拟",
  "自我认知",
  "无领导小组",
];

const TOPIC_CATEGORIES: (KaogongHotTopicCategory | "全部")[] = [
  "全部",
  "基层治理",
  "数字政务",
  "经济民生",
  "乡村振兴",
  "青年担当",
  "生态法治",
  "科技文化",
];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function KaogongQuestionDrillSection({
  onLaunchStudio,
  onLiveCountChange,
}: {
  onLaunchStudio: (questionId: string) => void;
  onLiveCountChange?: (liveCount: number) => void;
}) {
  const { aiConfig, hasAiAccess, setAiConfigOpen, triggerToast } = useFlowStage();
  const [liveQuestions, setLiveQuestions] = useState<KaogongInterviewQuestion[]>([]);
  const [generatingLive, setGeneratingLive] = useState(false);
  const [catFilter, setCatFilter] = useState<KaogongQuestionCategory | "全部">("全部");
  const [keyword, setKeyword] = useState("");
  const [activeQId, setActiveQId] = useState<string>(KAOGONG_INTERVIEW_QUESTIONS[0]?.id || "");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [practicedIds, setPracticedIds] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const saved = loadLiveKaogongQuestions();
    setLiveQuestions(saved);
    onLiveCountChange?.(saved.length);
  }, [onLiveCountChange]);

  const allQuestions = useMemo(
    () => [...liveQuestions, ...KAOGONG_INTERVIEW_QUESTIONS],
    [liveQuestions]
  );

  // 3-minute countdown timer for active question
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const filteredQuestions = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (catFilter !== "全部" && item.category !== catFilter) return false;
      if (q) {
        const hay = `${item.question} ${item.category} ${item.examTag || ""} ${item.sourceNewsTitle || ""} ${(item.keyPoints || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allQuestions, catFilter, keyword]);

  const activeQuestion =
    filteredQuestions.find((q) => q.id === activeQId) ||
    filteredQuestions[0] ||
    null;

  const practicedCount = Object.values(practicedIds).filter(Boolean).length;

  const handleSelectQuestion = (id: string) => {
    setActiveQId(id);
    setTimerRunning(false);
    setSecondsLeft(180);
  };

  const handleGenerateLiveQuestions = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先接入大模型（评委账号已免配置直连）以基于今日实时新闻动态出题");
      return;
    }
    setGeneratingLive(true);
    try {
      const newsRes = await fetch("/api/news?track=kaogong&limit=10");
      const newsData = await newsRes.json();
      const newsItems = Array.isArray(newsData?.items) ? newsData.items : [];
      if (newsItems.length === 0) {
        triggerToast("暂未拉取到最新时政新闻，请稍后重试");
        return;
      }
      const aiRes = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "kaogong_live_generate",
          generateMode: "questions",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          newsItems: newsItems.slice(0, 8),
        }),
      });
      const aiData = await aiRes.json();
      if (!aiRes.ok || !Array.isArray(aiData?.questions) || aiData.questions.length === 0) {
        triggerToast(aiData?.error || "实时时政出题失败，请稍后重试");
        return;
      }
      const todayStr = new Date().toISOString().slice(0, 10);
      const parsed = (aiData.questions as Record<string, unknown>[])
        .map((q, i) => normalizeAiKaogongQuestion(q, i, todayStr))
        .filter((q) => q.question.length >= 12);
      if (parsed.length === 0) {
        triggerToast("生成的题干内容为空，请重试一次");
        return;
      }
      const merged = appendLiveKaogongQuestions(parsed);
      setLiveQuestions(merged);
      onLiveCountChange?.(merged.length);
      setCatFilter("全部");
      setActiveQId(parsed[0].id);
      triggerToast(`已基于今日权威时政要闻实时命制 ${parsed.length} 道新真题并保存至个人题库！`);
    } catch {
      triggerToast("网络连接异常，未能完成实时出题");
    } finally {
      setGeneratingLive(false);
    }
  };

  const handleDeleteLiveQuestion = (id: string) => {
    const next = liveQuestions.filter((q) => q.id !== id);
    setLiveQuestions(next);
    saveLiveKaogongQuestions(next);
    onLiveCountChange?.(next.length);
    triggerToast("已从个人实时题库移除该题");
  };

  return (
    <div className="space-y-4">
      {/* Live Real-Time Political Question Generator Banner */}
      <div className="rounded-2xl border border-[#e8d5ce]/30 bg-gradient-to-r from-[#e8d5ce]/14 via-sky-500/10 to-white/[0.03] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
              <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" />
              <span>活题库引擎 · 从今日权威时政新闻实时命制新真题</span>
            </span>
            <Badge variant="emerald" className="text-[10px]">
              精选 {KAOGONG_INTERVIEW_QUESTIONS.length} 题 + 实时新增 {liveQuestions.length} 题
            </Badge>
          </div>
          <p className="text-[11px] text-fg-secondary leading-relaxed">
            直连中国政府网 / 人民网 / 中新网当日最新时政要闻，由 AI 现场生成含考官意图、三步破题骨架与示范逐字稿的模拟真题，自动沉淀到你的题库。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            size="sm"
            onClick={() => void handleGenerateLiveQuestions()}
            disabled={generatingLive}
            className="rounded-full bg-[#e8d5ce] text-black hover:bg-[#f2e3dd] font-semibold gap-1.5"
          >
            {generatingLive ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{generatingLive ? "正在抓取今日时政并出题..." : "今日时政实时生成 3 道新题"}</span>
          </Button>
          <Link
            href="/news?track=kaogong"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] px-3 py-1.5 text-xs text-white/85 transition-colors"
          >
            <Newspaper className="w-3.5 h-3.5 text-sky-300" />
            <span>逛时政实时新闻</span>
          </Link>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl bg-gradient-to-br from-white/[0.07] via-[#131b2e]/38 to-[#070b15]/50 border border-white/[0.12] backdrop-blur-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUESTION_CATEGORIES.map((cat) => {
              const active = catFilter === cat;
              const count =
                cat === "全部"
                  ? allQuestions.length
                  : allQuestions.filter((q) => q.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs transition-all cursor-pointer border",
                    active
                      ? "bg-white text-black font-semibold border-white"
                      : "bg-white/[0.04] text-white/80 border-white/10 hover:bg-white/[0.1]"
                  )}
                >
                  <span>{cat}</span>
                  <span
                    className={cn(
                      "font-mono text-[10px]",
                      active ? "text-black/70" : "text-fg-muted"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-fg-secondary font-mono">
            本次已练 <span className="text-[#e8d5ce] font-semibold">{practicedCount}</span> /{" "}
            {allQuestions.length} 题
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜题干关键词或考种（如：税务、基层减负、情景模拟、无领导、适老化）..."
            className="w-full rounded-xl bg-black/35 border border-white/12 pl-10 pr-3.5 py-2 text-xs text-white placeholder:text-fg-muted focus:outline-none focus:border-[#e8d5ce]/45"
          />
        </div>
      </div>

      {/* Split Drill Layout: Left Question List + Right Timed Outline & Analysis Workspace */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-8 text-center text-xs text-fg-muted">
          暂无匹配题目，试试切换题型或清空搜索词。
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Scrollable Question Bank List */}
          <div className="xl:col-span-5 space-y-2.5 xl:max-h-[680px] xl:overflow-y-auto xl:pr-1 overscroll-contain">
            {filteredQuestions.map((q, idx) => {
              const selected = activeQuestion?.id === q.id;
              const done = Boolean(practicedIds[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => handleSelectQuestion(q.id)}
                  className={cn(
                    "w-full text-left rounded-2xl p-3.5 border transition-all cursor-pointer space-y-2",
                    selected
                      ? "bg-white/[0.1] border-[#e8d5ce]/50 shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
                      : "bg-white/[0.035] border-white/[0.09] hover:bg-white/[0.07] hover:border-white/20"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[10px] text-fg-muted">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                      <Badge variant="sky">{q.category}</Badge>
                      {q.isLiveGenerated && (
                        <span className="rounded-full bg-rose-500/20 border border-rose-400/35 px-2 py-0.5 text-[10px] text-rose-200 font-medium">
                          实时时政
                        </span>
                      )}
                      {q.examTag && (
                        <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-fg-secondary">
                          {q.examTag}
                        </span>
                      )}
                    </div>
                    {done && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-white/92 leading-relaxed line-clamp-2">
                    {q.question}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right: Active Timed Drill + Revealable Answer Panel */}
          {activeQuestion && (
            <div className="xl:col-span-7">
              <SpotlightCard className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="sky">{activeQuestion.category}</Badge>
                    <Badge variant="default">{activeQuestion.format}</Badge>
                    {activeQuestion.examTag && (
                      <Badge variant="emerald">{activeQuestion.examTag}</Badge>
                    )}
                    {activeQuestion.difficulty && (
                      <span className="rounded-full bg-amber-500/15 border border-amber-400/25 px-2 py-0.5 text-[10px] text-amber-200">
                        {activeQuestion.difficulty}
                      </span>
                    )}
                    {activeQuestion.isLiveGenerated && (
                      <>
                        <Badge variant="rose">今日时政实时生成</Badge>
                        {activeQuestion.sourceNewsUrl && (
                          <a
                            href={activeQuestion.sourceNewsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/12 px-2 py-0.5 text-[10px] text-sky-200 hover:underline"
                          >
                            <span>依据：{activeQuestion.sourceNewsTitle?.slice(0, 18) || "权威原文"}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteLiveQuestion(activeQuestion.id)}
                          title="删除该条实时生成题目"
                          className="p-1 text-fg-muted hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* 3-Minute Timer Pill */}
                  <div className="flex items-center gap-1.5 rounded-full bg-black/40 border border-white/12 px-2.5 py-1">
                    <Clock className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span
                      className={cn(
                        "font-mono text-xs font-semibold tabular-nums",
                        secondsLeft <= 30 ? "text-rose-300" : "text-white"
                      )}
                    >
                      {formatTimer(secondsLeft)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimerRunning((v) => !v)}
                      className="rounded-full bg-white/10 hover:bg-white/20 p-1 text-white cursor-pointer"
                      title={timerRunning ? "暂停计时" : "开始 3 分钟审题计时"}
                    >
                      {timerRunning ? (
                        <Pause className="w-3 h-3" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setSecondsLeft(180);
                      }}
                      className="rounded-full bg-white/10 hover:bg-white/20 p-1 text-fg-secondary hover:text-white cursor-pointer"
                      title="重置 3 分钟"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-white leading-relaxed">
                  {activeQuestion.question}
                </h3>

                <div className="text-xs text-fg-secondary">
                  <span className="text-[#e8d5ce] font-medium">测评要素：</span>
                  {activeQuestion.intent}
                </div>

                {/* Timed Outline Scratchpad (Fenbi / Huatu Style) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-white/90">
                      限时审题草稿区（先自己列 3 个核心要点，再对照解析）
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPracticedIds((prev) => ({
                          ...prev,
                          [activeQuestion.id]: !prev[activeQuestion.id],
                        }))
                      }
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] border cursor-pointer transition-colors",
                        practicedIds[activeQuestion.id]
                          ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-200"
                          : "bg-white/[0.05] border-white/12 text-fg-secondary hover:text-white"
                      )}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>
                        {practicedIds[activeQuestion.id] ? "已标记练过" : "标记已练"}
                      </span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={drafts[activeQuestion.id] || ""}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [activeQuestion.id]: e.target.value,
                      }))
                    }
                    placeholder="按「1. 破题表态 → 2. 核心分析/具体举措 → 3. 落地闭环」快速写下关键词..."
                    className="w-full rounded-xl bg-black/35 border border-white/12 px-3.5 py-2.5 text-xs text-white placeholder:text-fg-muted leading-relaxed focus:outline-none focus:border-[#e8d5ce]/45 resize-y"
                  />
                </div>

                {/* Reveal / Hide Analysis Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((prev) => ({
                        ...prev,
                        [activeQuestion.id]: !prev[activeQuestion.id],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#e8d5ce] cursor-pointer transition-colors"
                  >
                    {revealedIds[activeQuestion.id] ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>隐藏解析（盲练模式）</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>查看高分破题框架 & 示范开头</span>
                      </>
                    )}
                  </button>

                  <Button
                    size="sm"
                    className="rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
                    onClick={() => {
                      setPracticedIds((prev) => ({
                        ...prev,
                        [activeQuestion.id]: true,
                      }));
                      onLaunchStudio(activeQuestion.id);
                    }}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>带此题进 AI 考官语音演练</span>
                  </Button>
                </div>

                {/* High-Score Breakdown (Revealed on Demand) */}
                {revealedIds[activeQuestion.id] && (
                  <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                    {activeQuestion.keyPoints && activeQuestion.keyPoints.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-fg-muted">审题破题词：</span>
                        {activeQuestion.keyPoints.map((kp) => (
                          <span
                            key={kp}
                            className="rounded-full bg-[#e8d5ce]/12 border border-[#e8d5ce]/30 px-2.5 py-0.5 text-[10px] text-[#e8d5ce]"
                          >
                            {kp}
                          </span>
                        ))}
                      </div>
                    )}

                    {activeQuestion.sampleOpening && (
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 px-3.5 py-2.5 space-y-1">
                        <div className="text-[11px] font-semibold text-emerald-200 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>去模板化高分破题开头示范</span>
                        </div>
                        <p className="text-xs text-white/92 leading-relaxed">
                          「{activeQuestion.sampleOpening}」
                        </p>
                      </div>
                    )}

                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3.5 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#e8d5ce]">
                        高分答题结构拆解
                      </div>
                      {activeQuestion.framework.map((step, i) => (
                        <div
                          key={i}
                          className="text-xs text-white/88 leading-relaxed"
                        >
                          {i + 1}. {step}
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl bg-rose-500/10 border border-rose-400/20 px-3 py-2 text-[11px] text-rose-200 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>避坑雷区：{activeQuestion.pitfall}</span>
                    </div>
                  </div>
                )}
              </SpotlightCard>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function KaogongHotTopicsSection({
  onCopyQuote,
  onLiveCountChange,
}: {
  onCopyQuote: (quote: string) => void;
  onLiveCountChange?: (liveCount: number) => void;
}) {
  const { aiConfig, hasAiAccess, setAiConfigOpen, triggerToast } = useFlowStage();
  const [liveTopics, setLiveTopics] = useState<KaogongHotTopic[]>([]);
  const [generatingTopics, setGeneratingTopics] = useState(false);
  const [catFilter, setCatFilter] = useState<KaogongHotTopicCategory | "全部">("全部");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadLiveKaogongTopics();
    setLiveTopics(saved);
    onLiveCountChange?.(saved.length);
  }, [onLiveCountChange]);

  const allTopics = useMemo(
    () => [...liveTopics, ...KAOGONG_HOT_TOPICS],
    [liveTopics]
  );

  const filtered = useMemo(() => {
    return allTopics.filter(
      (t) => catFilter === "全部" || t.category === catFilter
    );
  }, [allTopics, catFilter]);

  const handleCopy = async (item: KaogongHotTopic) => {
    const text = `${item.coreQuote}（高频规范词：${item.policyKeywords.join("、")}）`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard denial in non-HTTPS contexts
    }
    setCopiedId(item.id);
    onCopyQuote(item.topic);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleGenerateLiveTopics = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先接入大模型（评委账号已免配置直连）以基于今日实时新闻提炼新金句");
      return;
    }
    setGeneratingTopics(true);
    try {
      const newsRes = await fetch("/api/news?track=kaogong&limit=10");
      const newsData = await newsRes.json();
      const newsItems = Array.isArray(newsData?.items) ? newsData.items : [];
      if (newsItems.length === 0) {
        triggerToast("暂未拉取到最新时政新闻，请稍后重试");
        return;
      }
      const aiRes = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "kaogong_live_generate",
          generateMode: "topics",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          newsItems: newsItems.slice(0, 8),
        }),
      });
      const aiData = await aiRes.json();
      if (!aiRes.ok || !Array.isArray(aiData?.topics) || aiData.topics.length === 0) {
        triggerToast(aiData?.error || "实时金句提炼失败，请稍后重试");
        return;
      }
      const todayStr = new Date().toISOString().slice(0, 10);
      const parsed = (aiData.topics as Record<string, unknown>[])
        .map((t, i) => normalizeAiKaogongTopic(t, i, todayStr))
        .filter((t) => t.coreQuote.length >= 10);
      if (parsed.length === 0) {
        triggerToast("未提取到有效金句，请重试一次");
        return;
      }
      const merged = appendLiveKaogongTopics(parsed);
      setLiveTopics(merged);
      onLiveCountChange?.(merged.length);
      setCatFilter("全部");
      triggerToast(`已从今日实时时政要闻提炼 ${parsed.length} 条全新金句专题并存入个人金句库！`);
    } catch {
      triggerToast("网络连接异常，未能完成实时金句提炼");
    } finally {
      setGeneratingTopics(false);
    }
  };

  const handleDeleteLiveTopic = (id: string) => {
    const next = liveTopics.filter((t) => t.id !== id);
    setLiveTopics(next);
    saveLiveKaogongTopics(next);
    onLiveCountChange?.(next.length);
    triggerToast("已移除该条实时生成金句");
  };

  return (
    <div className="space-y-4">
      {/* Live Real-Time Political Quotes Generator Banner */}
      <div className="rounded-2xl border border-[#e8d5ce]/30 bg-gradient-to-r from-[#e8d5ce]/14 via-emerald-500/10 to-white/[0.03] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
              <Flame className="w-3.5 h-3.5 text-[#e8d5ce]" />
              <span>活金句库 · 从今日最新政策要闻实时提炼申论/面试金句</span>
            </span>
            <Badge variant="emerald" className="text-[10px]">
              精选 {KAOGONG_HOT_TOPICS.length} 专题 + 实时提炼 {liveTopics.length} 专题
            </Badge>
          </div>
          <p className="text-[11px] text-fg-secondary leading-relaxed">
            告别陈旧押题包：实时抓取最新官方政策与时政要闻，自动提炼对仗金句、政策规范词与可核验出处链接，一键复制直接写进申论大作文。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            size="sm"
            onClick={() => void handleGenerateLiveTopics()}
            disabled={generatingTopics}
            className="rounded-full bg-[#e8d5ce] text-black hover:bg-[#f2e3dd] font-semibold gap-1.5"
          >
            {generatingTopics ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{generatingTopics ? "正在实时提炼今日金句..." : "今日时政实时提炼 4 条新金句"}</span>
          </Button>
          <Link
            href="/news?track=kaogong"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] px-3 py-1.5 text-xs text-white/85 transition-colors"
          >
            <Newspaper className="w-3.5 h-3.5 text-sky-300" />
            <span>查看实时时政频道</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5">
          {TOPIC_CATEGORIES.map((cat) => {
            const cnt =
              cat === "全部"
                ? allTopics.length
                : allTopics.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs transition-all cursor-pointer border",
                  catFilter === cat
                    ? "bg-white text-black font-semibold border-white"
                    : "bg-white/[0.04] text-white/75 border-white/10 hover:text-white"
                )}
              >
                <span>{cat}</span>
                <span className={cn("font-mono text-[10px]", catFilter === cat ? "text-black/70" : "text-fg-muted")}>
                  {cnt}
                </span>
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-fg-muted">
          对标半月谈 / 人民时评高频考题，可直接用于申论大作文与面试综合分析
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <SpotlightCard key={item.id} className="p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="sky">{item.category}</Badge>
                  {item.isLiveGenerated ? (
                    <Badge variant="rose" className="text-[10px]">
                      实时时政 · {item.generatedDate || "今日"}
                    </Badge>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-[#e8d5ce]">
                      <Flame className="w-3 h-3" />
                      高频热点
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  {item.topic}
                </h3>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopy(item)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/12 px-2.5 py-1 text-[11px] text-[#e8d5ce] cursor-pointer transition-colors"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>复制金句</span>
                    </>
                  )}
                </button>
                {item.isLiveGenerated && (
                  <button
                    type="button"
                    onClick={() => handleDeleteLiveTopic(item.id)}
                    title="移除该条实时金句"
                    className="p-1 text-fg-muted hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#e8d5ce]/10 border border-[#e8d5ce]/25 px-3.5 py-2.5 text-xs text-[#f5e7e1] leading-relaxed">
              「{item.coreQuote}」
            </div>

            <div className="flex flex-wrap gap-1.5">
              {item.policyKeywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-md bg-white/[0.05] border border-white/[0.08] px-2 py-0.5 text-[10px] text-fg-secondary"
                >
                  {kw}
                </span>
              ))}
            </div>

            <div className="text-xs text-white/82 leading-relaxed">
              <span className="text-emerald-300 font-medium">落地案例参考：</span>
              {item.caseSnippet}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07] text-[10px] text-fg-muted">
              <div className="flex flex-wrap items-center gap-1.5">
                <span>适用题型：</span>
                {item.applicableQuestionTypes.map((qt) => (
                  <span
                    key={qt}
                    className="rounded-full bg-white/[0.06] px-2 py-0.5 text-white/80"
                  >
                    {qt}
                  </span>
                ))}
              </div>
              {item.sourceNewsUrl && (
                <a
                  href={item.sourceNewsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-300 hover:underline"
                >
                  <span>出处：{item.sourceNewsTitle?.slice(0, 16) || "权威新闻原文"}</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
}
