"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  Briefcase,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FacultyCohortPanel } from "./faculty-cohort-panel";
import { useFlowStage } from "@/lib/flowstage-store";

type ReviewerSampleKey = "defense" | "interview" | "kaoyan";

interface CopySummary {
  sampleKey: ReviewerSampleKey;
  title: string;
  subtitle: string;
  scenario: string;
  turnCount: number;
  retakeCount: number;
  updatedAt: string;
  customized: boolean;
}

const SAMPLE_META: Record<
  ReviewerSampleKey,
  {
    badge: string;
    trackLabel: string;
    description: string;
    Icon: React.ComponentType<{ className?: string }>;
    trackId: "defense" | "career" | "kaoyan";
  }
> = {
  defense: {
    badge: "样例 01 · 竞赛答辩",
    trackLabel: "答辩闭环体验",
    description:
      "CampusCache 课件（P5 平均耗时降低 30%）+ 技术测试报告（P3 新版 70 ms 缺基线），完整体验材料体检、3 分支评委追问、三处联动复盘与 60 秒单缺口复练。",
    Icon: GraduationCap,
    trackId: "defense",
  },
  interview: {
    badge: "样例 02 · 求职面试",
    trackLabel: "简历 + JD 闭环体验",
    description:
      "前端/全栈岗位要求（JD）+ 简历经历（「首屏提速 45%」对比生产构建 1.8s 原文），体验面试官追问基线/测试环境/个人贡献、原文复盘与同题复练。",
    Icon: Briefcase,
    trackId: "career",
  },
  kaoyan: {
    badge: "样例 03 · 考研复试",
    trackLabel: "公告核验 → 专业复试",
    description:
      "西南大学 081200 计算机科学与技术（2024/2025 官方院系复试线公告），核对原公告后直接携带该专业进入导师复试模拟与复盘。",
    Icon: BookOpenCheck,
    trackId: "kaoyan",
  },
};

export function JudgeWorkbench() {
  const router = useRouter();
  const { setWorkflowTrack, triggerToast } = useFlowStage();

  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<{ status: number; message: string } | null>(
    null
  );
  const [reviewerInfo, setReviewerInfo] = useState<{
    ownerId: string;
    reviewerName: string;
  } | null>(null);
  const [copies, setCopies] = useState<Partial<Record<ReviewerSampleKey, CopySummary>>>(
    {}
  );
  const [resettingKey, setResettingKey] = useState<ReviewerSampleKey | null>(null);
  const [aiStatus, setAiStatus] = useState<{
    unlocked: boolean;
    model: string;
    testing: boolean;
    testMsg?: string;
  }>({ unlocked: false, model: "", testing: false });

  useEffect(() => {
    fetch("/api/ai", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setAiStatus((prev) => ({
            ...prev,
            unlocked: Boolean(d.reviewerManagedAiUnlocked),
            model: String(d.defaultModel || ""),
          }));
        }
      })
      .catch(() => {});
  }, [reviewerInfo?.ownerId]);

  const handleQuickTestAi = async () => {
    setAiStatus((p) => ({ ...p, testing: true, testMsg: undefined }));
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: "test", allowServerFallback: true }),
      });
      const d = await res.json();
      if (res.ok && d.ok) {
        setAiStatus((p) => ({
          ...p,
          testing: false,
          testMsg: d.message || "评委专线连通正常",
        }));
        triggerToast("评委专属在线 AI 连通测试通过");
      } else {
        setAiStatus((p) => ({
          ...p,
          testing: false,
          testMsg: d.error || "连通测试失败",
        }));
      }
    } catch {
      setAiStatus((p) => ({ ...p, testing: false, testMsg: "网络异常" }));
    }
  };

  const loadCopies = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/reviewer/copies", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        ownerId?: string;
        reviewerName?: string;
        copies?: Partial<Record<ReviewerSampleKey, CopySummary>>;
      };
      if (!res.ok || !data.ok) {
        setAuthError({
          status: res.status,
          message:
            data.message ||
            (res.status === 401
              ? "请先使用分配的独立评审账号登录。"
              : "当前账号为普通用户，评审工作台仅对已验证评审账号开放。"),
        });
        return;
      }
      setReviewerInfo({
        ownerId: data.ownerId || "",
        reviewerName: data.reviewerName || "评审专家",
      });
      setCopies(data.copies || {});
    } catch {
      setAuthError({ status: 500, message: "无法连接服务端校验评审会话。" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCopies();
  }, [loadCopies]);

  const handleResetCopy = async (sampleKey: ReviewerSampleKey) => {
    setResettingKey(sampleKey);
    try {
      const res = await fetch(
        `/api/reviewer/copies?sample=${encodeURIComponent(sampleKey)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        triggerToast(`已重置您的「${SAMPLE_META[sampleKey].trackLabel}」独立副本`);
        await loadCopies();
      } else {
        triggerToast("重置失败，请重新登录评审账号");
      }
    } finally {
      setResettingKey(null);
    }
  };

  const handleEnterSample = (sampleKey: ReviewerSampleKey) => {
    const meta = SAMPLE_META[sampleKey];
    setWorkflowTrack(meta.trackId);
    router.push(`/defense-lab?reviewerSample=${sampleKey}`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 flex items-center justify-center gap-2 text-sm text-[#c8c9c4]">
        <Loader2 className="w-4 h-4 animate-spin text-[#e6cf98]" />
        <span>正在校验评审账号会话并加载独立练习副本…</span>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-3xl border border-white/15 bg-[#0f1524]/92 p-6 sm:p-8 text-center space-y-4 shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-amber-400/35 bg-amber-500/12 text-amber-200">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-white">评审工作台访问受限</h1>
          <p className="text-xs sm:text-sm text-[#b5b8c0] leading-relaxed">
            {authError.message}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/login?redirect=/judge">
              <Button className="min-h-[44px] rounded-full">
                <span>前往登录页验证评审账号</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/workspace">
              <Button variant="outline" className="min-h-[44px] rounded-full">
                <span>普通用户进入工作台</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-[#e6cf98]/30 bg-[#0f1626]/90 p-5 sm:p-6 shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                已验证独立评审账号：{reviewerInfo?.reviewerName}（{reviewerInfo?.ownerId}）
              </span>
            </div>
            {aiStatus.unlocked && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e6cf98]/40 bg-[#e6cf98]/12 px-3 py-1 text-xs font-semibold text-[#f3e3b8]">
                <Cpu className="w-3.5 h-3.5" />
                <span>
                  专属内置 AI 密钥已就绪（{aiStatus.model || "在线大模型"} · 免配置）
                </span>
              </div>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            评审工作台 · 独立样例副本体验区
          </h1>
          <p className="text-xs sm:text-sm text-[#b8bbc2] max-w-3xl leading-relaxed">
            原始样例保持只读；您的每一次追问、复盘与 60 秒复练均保存在本账号独立副本中，与其他评审专家完全隔离；本评委账号已自动绑定服务端托管在线 AI 密钥，无需手动配置即可体验全站在线 AI 能力。
          </p>
          {aiStatus.testMsg && (
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-300 pt-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{aiStatus.testMsg}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {aiStatus.unlocked && (
            <Button
              type="button"
              variant="outline"
              disabled={aiStatus.testing}
              onClick={() => void handleQuickTestAi()}
              className="min-h-[44px] rounded-full border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
            >
              {aiStatus.testing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Cpu className="w-4 h-4" />
              )}
              <span>测试评委在线 AI</span>
            </Button>
          )}
          <Link href="/workspace">
            <Button variant="outline" className="min-h-[44px] rounded-full">
              <span>前往六赛道总工作台</span>
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(["defense", "interview", "kaoyan"] as ReviewerSampleKey[]).map((key) => {
          const meta = SAMPLE_META[key];
          const Icon = meta.Icon;
          const summary = copies[key];
          return (
            <div
              key={key}
              className="rounded-3xl border border-white/[0.12] bg-[#0f1523]/90 p-5 flex flex-col justify-between gap-4 shadow-[0_14px_40px_rgba(0,0,0,0.38)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e6cf98]/35 bg-[#e6cf98]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#f3e3b8]">
                    <Icon className="w-3.5 h-3.5" />
                    <span>{meta.badge}</span>
                  </span>
                  <span className="text-[11px] font-mono text-[#a5a6a1]">
                    {summary?.customized ? "已产生独立练习记录" : "初始只读副本"}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-bold text-white leading-snug">
                    {summary?.title || meta.trackLabel}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#b5b8c0] leading-relaxed">
                    {meta.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[#c8c9c4]">
                  <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1">
                    问答轮次：{summary?.turnCount ?? 0}
                  </span>
                  <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1">
                    复练对比：{summary?.retakeCount ?? 0}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                <Button
                  className="flex-1 min-h-[44px] rounded-xl"
                  onClick={() => handleEnterSample(key)}
                >
                  <span>进入{meta.trackLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  className="min-h-[44px] rounded-xl"
                  disabled={resettingKey === key}
                  onClick={() => void handleResetCopy(key)}
                  title="仅重置当前评审账号的该样例副本"
                >
                  {resettingKey === key ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  <span>重置副本</span>
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* University Faculty / Cohort B2B Pilot Analytics Dashboard */}
      <FacultyCohortPanel
        activeSessionTurns={
          (copies.defense?.turnCount ?? 0) +
          (copies.interview?.turnCount ?? 0) +
          (copies.kaoyan?.turnCount ?? 0)
        }
      />
    </div>
  );
}
