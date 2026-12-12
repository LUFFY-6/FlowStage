"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ClipboardCheck,
  Loader2,
  Lock,
  PlayCircle,
  ShieldCheck,
  Split,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MaterialAuditView } from "./material-audit-view";
import { EvidenceJudgeStage } from "./evidence-judge-stage";
import { TriLinkedReplayView } from "./tri-linked-replay-view";
import { useFlowStage } from "@/lib/flowstage-store";
import {
  createAbroadCaseFromStatement,
  createBaoyanCaseFromProfile,
  createCareerCaseFromResumeAndJd,
} from "@/lib/practice-case/demo-cases";
import { createUserPracticeCase } from "@/lib/practice-case/claim-auditor";
import {
  loadUserPracticeCase,
  saveUserPracticeCase,
} from "@/lib/practice-case/storage";
import {
  SCENARIO_UI_COPY,
  type Claim,
  type PracticeCase,
  type PracticeFinding,
  type PracticeScenario,
  type PracticeTurn,
} from "@/lib/practice-case/types";
import { cn } from "@/lib/utils";

type LabTab = "audit" | "stage" | "replay";
type ReviewerSampleKey = "defense" | "interview" | "kaoyan";

const VALID_SCENARIOS: PracticeScenario[] = [
  "defense",
  "interview",
  "kaoyan",
  "baoyan",
  "kaogong",
  "abroad",
];

function parseScenario(raw: string | null): PracticeScenario {
  if (raw && VALID_SCENARIOS.includes(raw as PracticeScenario)) {
    return raw as PracticeScenario;
  }
  return "defense";
}

function parseReviewerSample(raw: string | null): ReviewerSampleKey | null {
  if (raw === "defense" || raw === "interview" || raw === "kaoyan") return raw;
  return null;
}

export function DefenseLabShell() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    accountScope,
    resume,
    jdText,
    activeTargetJob,
    pptDeck,
    triggerToast,
  } = useFlowStage();

  const reviewerSample = parseReviewerSample(searchParams.get("reviewerSample"));
  const requestedScenario = reviewerSample
    ? reviewerSample
    : parseScenario(searchParams.get("scenario"));
  const initialTabParam = searchParams.get("tab") || searchParams.get("view");
  const resolvedTab: LabTab =
    initialTabParam === "stage" || initialTabParam === "replay"
      ? initialTabParam
      : "audit";
  const initialClaimParam = searchParams.get("claim");

  const [activeTab, setActiveTab] = useState<LabTab>(resolvedTab);
  const [practiceCase, setPracticeCase] = useState<PracticeCase | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [accessDeniedMsg, setAccessDeniedMsg] = useState<string | null>(null);
  const [reviewerMeta, setReviewerMeta] = useState<{
    ownerId: string;
    reviewerName: string;
  } | null>(null);
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(
    initialClaimParam
  );
  const [activeReplayTurnId, setActiveReplayTurnId] = useState<string | null>(null);

  // Sync activeTab when URL query or active scenario/sample changes
  useEffect(() => {
    setActiveTab(resolvedTab);
  }, [resolvedTab, reviewerSample, requestedScenario]);

  // Build default empty/user-grounded case for ordinary users (NEVER loads reviewer demo samples)
  const buildUserDefaultCase = useCallback(
    (scenario: PracticeScenario): PracticeCase => {
      if (scenario === "interview") {
        return createCareerCaseFromResumeAndJd({
          owner: accountScope,
          resume,
          jdText,
          targetJobTitle: activeTargetJob?.title,
          company: activeTargetJob?.company,
        });
      }
      if (scenario === "baoyan") {
        return createBaoyanCaseFromProfile({
          owner: accountScope,
          targetSchool: "目标 985/211 课题组",
          targetMajor: resume.education.major || "计算机科学与技术",
          researchText:
            resume.projects[0]?.summary ||
            "请前往保研定位页填写科研经历与导师方向，或直接在此上传你的学术简历/实验报告。",
          rankingText: resume.education.gpa || "",
        });
      }
      if (scenario === "abroad") {
        return createAbroadCaseFromStatement({
          owner: accountScope,
          universityName: "Target Overseas University",
          programName: "MSc Computer Science",
          statementText:
            "Paragraph 1: Please import your Personal Statement from the Abroad Hub or upload your English CV/SoP to begin statement-grounded English mock interview practice.",
        });
      }
      if (scenario === "kaoyan" || scenario === "kaogong") {
        return createUserPracticeCase({
          owner: accountScope,
          title:
            scenario === "kaoyan"
              ? "个人考研复试演练（可从考研择校页带入目标专业）"
              : "个人考公结构化演练（可从考公选岗页带入目标岗位）",
          scenario,
          slides: [
            {
              page: 1,
              title:
                scenario === "kaoyan"
                  ? "请从「考研择校」抽屉带入目标院校专业，或上传个人复试材料"
                  : "请从「考公选岗」抽屉核对公告条件后带入岗位，或上传职位表",
              bullets: [
                scenario === "kaoyan"
                  ? "核对官方复试线公告后一键带专业进入本舞台"
                  : "先核对公告原文、报考条件与人工确认项，再进入对应结构化面试",
              ],
              accentColor: "#e6cf98",
            },
          ],
          documents: [],
        });
      }

      // Defense: build from user's own PPT deck (never from reviewer sample)
      const userSlides =
        pptDeck?.slides?.length > 0
          ? pptDeck.slides.slice(0, 8).map((s, idx) => ({
              page: idx + 1,
              title: s.title || `第 ${idx + 1} 页`,
              subtitle: s.subtitle,
              bullets: s.bullets?.length > 0 ? s.bullets : [s.title || "待补充要点"],
              accentColor: idx % 2 === 0 ? "#60a5fa" : "#e6cf98",
            }))
          : [
              {
                page: 1,
                title: "请上传你的答辩课件（PPTX/PDF）与项目报告",
                bullets: [
                  "上传后系统会自动提取高风险数值主张并与报告原文建立页码锚点",
                  "支持按证据追问、三处联动复盘与 60 秒单缺口复练",
                ],
                accentColor: "#e6cf98",
              },
            ];

      return createUserPracticeCase({
        owner: accountScope,
        title: pptDeck?.name ? `${pptDeck.name}（本人答辩场次）` : "我的答辩演练场次",
        scenario: "defense",
        slides: userSlides,
        documents: [],
      });
    },
    [accountScope, resume, jdText, activeTargetJob, pptDeck]
  );

  // Hydrate case: strictly separate Reviewer Isolated Copies vs Ordinary User Scoped Cases
  useEffect(() => {
    let active = true;
    setLoading(true);
    setAccessDeniedMsg(null);

    if (reviewerSample) {
      fetch(`/api/reviewer/copies?sample=${encodeURIComponent(reviewerSample)}`, {
        cache: "no-store",
      })
        .then(async (res) => {
          const data = (await res.json()) as {
            ok?: boolean;
            message?: string;
            ownerId?: string;
            reviewerName?: string;
            practiceCase?: PracticeCase;
          };
          if (!active) return;
          if (!res.ok || !data.ok || !data.practiceCase) {
            setAccessDeniedMsg(
              data.message || "评审样例仅限登录后的评审账号访问。"
            );
            setPracticeCase(null);
            return;
          }
          setReviewerMeta({
            ownerId: data.ownerId || "",
            reviewerName: data.reviewerName || "评审专家",
          });
          setPracticeCase(data.practiceCase);
          setSelectedClaimId(
            initialClaimParam || data.practiceCase.claims[0]?.claimId || null
          );
          setActiveReplayTurnId(
            data.practiceCase.turns[data.practiceCase.turns.length - 1]?.turnId || null
          );
        })
        .catch(() => {
          if (active) setAccessDeniedMsg("无法连接服务端加载评审副本。");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    // Ordinary user mode: strictly isolated by (accountScope, requestedScenario)
    setReviewerMeta(null);
    const saved = loadUserPracticeCase(accountScope, requestedScenario);
    const resolved = saved ?? buildUserDefaultCase(requestedScenario);
    setPracticeCase(resolved);
    setSelectedClaimId(initialClaimParam || resolved.claims[0]?.claimId || null);
    setActiveReplayTurnId(
      resolved.turns[resolved.turns.length - 1]?.turnId || null
    );
    setLoading(false);

    return () => {
      active = false;
    };
  }, [
    reviewerSample,
    requestedScenario,
    accountScope,
    initialClaimParam,
    buildUserDefaultCase,
  ]);

  const handleUpdateCase = useCallback(
    (next: PracticeCase) => {
      setPracticeCase(next);
      if (reviewerSample && next.isDemoSample) {
        void fetch("/api/reviewer/copies", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sampleKey: reviewerSample,
            practiceCase: next,
          }),
        }).catch(() => {});
        return;
      }
      saveUserPracticeCase(accountScope, next);
    },
    [reviewerSample, accountScope]
  );

  const handleResetReviewerSample = async () => {
    if (!reviewerSample) return;
    const res = await fetch(
      `/api/reviewer/copies?sample=${encodeURIComponent(reviewerSample)}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as { ok?: boolean; practiceCase?: PracticeCase };
    if (res.ok && data.ok && data.practiceCase) {
      setPracticeCase(data.practiceCase);
      setSelectedClaimId(data.practiceCase.claims[0]?.claimId ?? null);
      setActiveReplayTurnId(null);
      triggerToast("已重置当前评审账号的该样例独立副本");
    }
  };

  const handleStartStageWithClaim = (claim: Claim) => {
    setSelectedClaimId(claim.claimId);
    setActiveTab("stage");
  };

  const handleTurnCompleted = (
    turn: PracticeTurn,
    newFinding?: PracticeFinding
  ) => {
    if (!practiceCase) return;
    const nextFindings = newFinding
      ? [
          newFinding,
          ...practiceCase.findings.filter(
            (f) => f.findingId !== newFinding.findingId
          ),
        ]
      : practiceCase.findings;
    handleUpdateCase({
      ...practiceCase,
      currentProgress: "stage",
      turns: [...practiceCase.turns, turn],
      findings: nextFindings,
      updatedAt: new Date().toISOString(),
    });
    setActiveReplayTurnId(turn.turnId);
  };

  const handleFinishToReplay = (turnId?: string) => {
    if (!practiceCase) return;
    if (turnId) setActiveReplayTurnId(turnId);
    handleUpdateCase({
      ...practiceCase,
      currentProgress: "replay",
    });
    setActiveTab("replay");
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1560px] px-4 py-12 flex items-center justify-center gap-2 text-sm text-[#a5a6a1]">
        <Loader2 className="w-4 h-4 animate-spin text-[#e6cf98]" />
        <span>正在加载本场材料与演练进度…</span>
      </div>
    );
  }

  if (accessDeniedMsg || !practiceCase) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-white/15 bg-[#0f1524]/92 p-6 text-center space-y-4">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-amber-400/35 bg-amber-500/12 text-amber-200">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white">无权访问评审样例副本</h2>
          <p className="text-xs text-[#b5b8c0]">{accessDeniedMsg}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/login?redirect=/judge">
              <Button className="min-h-[44px] rounded-full">前往评审账号登录</Button>
            </Link>
            <Link href="/defense-lab?scenario=defense">
              <Button variant="outline" className="min-h-[44px] rounded-full">
                普通用户上传本人材料
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const uiCopy = SCENARIO_UI_COPY[practiceCase.scenario];
  const steps: {
    id: LabTab;
    label: string;
    sub: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "audit",
      label: practiceCase.scenario === "interview" ? "1. 经历与岗位匹配" : "1. 准备材料与核验",
      sub: `${practiceCase.claims.length} 项`,
      Icon: ClipboardCheck,
    },
    {
      id: "stage",
      label: `2. ${uiCopy.roleTitle}追问`,
      sub: `${practiceCase.turns.length} 轮`,
      Icon: PlayCircle,
    },
    {
      id: "replay",
      label: "3. 原文联动复盘与复练",
      sub: `${practiceCase.findings.length} 处`,
      Icon: Split,
    },
  ];

  return (
    <div className="mx-auto max-w-[1560px] px-4 py-5 sm:px-6 space-y-5">
      {/* Reviewer Isolation Banner (only when inside a verified reviewer sample copy) */}
      {reviewerSample && reviewerMeta && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.08] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-emerald-100">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="font-semibold">
              评审独立副本：{reviewerMeta.reviewerName}（{reviewerMeta.ownerId}）
            </span>
            <span className="text-emerald-200/80">
              · 数据按评审账号与场景严格隔离保存
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/studio?track=${practiceCase.scenario === "interview" ? "career" : practiceCase.scenario}`}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/12 px-3 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20 transition-colors"
            >
              <span>切换自由全真演播舞台 →</span>
            </Link>
            {(
              [
                { key: "defense", label: "答辩副本" },
                { key: "interview", label: "求职副本" },
                { key: "kaoyan", label: "考研副本" },
              ] as const
            ).map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => router.push(`/defense-lab?reviewerSample=${s.key}`)}
                className={cn(
                  "min-h-[34px] rounded-full px-3 text-[11px] font-medium transition-colors cursor-pointer",
                  reviewerSample === s.key
                    ? "bg-[#e6cf98] text-[#141516] font-semibold"
                    : "bg-white/[0.07] text-[#e2e4e8] hover:bg-white/[0.14]"
                )}
              >
                {s.label}
              </button>
            ))}
            <Link
              href="/judge"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-3 text-[11px] text-white hover:bg-white/[0.12]"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>评审工作台</span>
            </Link>
          </div>
        </div>
      )}

      {/* Ordinary User Scenario Switcher Bar (strictly isolates each track's own saved case) */}
      {!reviewerSample && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.09] bg-[#0e1320]/80 px-3.5 py-2 text-xs">
          <span className="text-[11px] text-[#a5a6a1]">
            本人场次隔离保存（切换赛道不会丢失原赛道进度）：
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/studio?track=${practiceCase.scenario === "interview" ? "career" : practiceCase.scenario}`}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/12 px-3 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20 transition-colors"
            >
              <span>切换自由全真演播舞台 →</span>
            </Link>
            {(
              [
                { id: "defense", label: "竞赛答辩" },
                { id: "interview", label: "求职面试" },
                { id: "kaoyan", label: "考研复试" },
                { id: "baoyan", label: "保研夏令营" },
                { id: "kaogong", label: "考公结构化" },
                { id: "abroad", label: "留学英文面" },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => router.push(`/defense-lab?scenario=${sc.id}`)}
                className={cn(
                  "min-h-[34px] rounded-full px-3 text-[11px] font-medium transition-colors cursor-pointer",
                  practiceCase.scenario === sc.id
                    ? "bg-[#e6cf98] text-[#141516] font-semibold"
                    : "bg-white/[0.05] text-[#c8c9c4] hover:text-white hover:bg-white/[0.1]"
                )}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Unified 3-Step Flow Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-[#a5a6a1]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e6cf98]" />
            <span>{uiCopy.pageSubtitle}</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {uiCopy.pageHeading}
          </h1>
        </div>

        {/* 3-Step Pill Switcher */}
        <div
          role="tablist"
          aria-label="演练闭环步骤"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#0e1320]/90 border border-white/[0.12] p-1.5 backdrop-blur-xl"
        >
          {steps.map(({ id, label, sub, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(id)}
                className={cn(
                  "inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-[#e6cf98] text-[#141516] shadow-[0_6px_20px_rgba(230,207,152,0.28)]"
                    : "text-[#c8c9c4] hover:text-white hover:bg-white/[0.06]"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                <span
                  className={cn(
                    "hidden sm:inline rounded-md px-1.5 py-0.5 text-[10px] font-mono",
                    active ? "bg-black/15 text-[#141516]" : "bg-white/10 text-[#a5a6a1]"
                  )}
                >
                  {sub}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Step Workspace (keyed by practiceCase.id + scenario so switching scenarios cleanly resets local stage inputs) */}
      {activeTab === "audit" && (
        <MaterialAuditView
          key={`audit-${practiceCase.id}`}
          practiceCase={practiceCase}
          selectedClaimId={selectedClaimId}
          onSelectClaim={setSelectedClaimId}
          onUpdateCase={handleUpdateCase}
          onStartStageWithClaim={handleStartStageWithClaim}
          onResetDemo={reviewerSample ? handleResetReviewerSample : undefined}
          ownerId={reviewerMeta?.ownerId || accountScope}
          autoFocusUpload={searchParams.get("upload") === "1"}
        />
      )}

      {activeTab === "stage" && (
        <EvidenceJudgeStage
          key={`stage-${practiceCase.id}`}
          practiceCase={practiceCase}
          initialClaimId={selectedClaimId}
          onTurnCompleted={handleTurnCompleted}
          onFinishToReplay={handleFinishToReplay}
        />
      )}

      {activeTab === "replay" && (
        <TriLinkedReplayView
          key={`replay-${practiceCase.id}`}
          practiceCase={practiceCase}
          initialFindingId={
            initialClaimParam
              ? practiceCase.findings.find((f) => f.claimId === initialClaimParam)
                  ?.findingId
              : null
          }
          initialTurnId={activeReplayTurnId}
          onUpdateCase={handleUpdateCase}
          onBackToAudit={() => setActiveTab("audit")}
          onBackToStage={(claimId) => {
            if (claimId) setSelectedClaimId(claimId);
            setActiveTab("stage");
          }}
        />
      )}
    </div>
  );
}
