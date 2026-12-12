"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  ExternalLink,
  BookmarkPlus,
  Sparkles,
  Cpu,
  Loader2,
  Trash2,
  FileEdit,
  Radio,
  Plus,
  Crown,
  CheckCircle2,
  AlertCircle,
  ClipboardPaste,
  Kanban,
  GripHorizontal,
  RefreshCw,
  Eye,
  FolderOpen,
  Check,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BorderBeam } from "@/components/ui/magic-ui";
import { MagicBentoGrid, MagicBentoCard } from "@/components/ui/magic-bento";
import Magnet from "@/components/ui/react-bits/Magnet";
import StarBorder from "@/components/ui/react-bits/StarBorder";
import Counter from "@/components/ui/react-bits/Counter";
import { useFlowStage } from "@/lib/flowstage-store";
import { analyzeJdMatch } from "@/lib/resume-intelligence";
import {
  cleanJobDescription,
  isSingleJobDetailPage,
} from "@/lib/job-jd-cleaner";
import { rankJobsWithHybridRRF } from "@/lib/algorithms/hybrid-job-ranker";

export interface CollectedJob {
  id: string;
  title: string;
  company: string;
  salary: string;
  source: string;
  url?: string;
  jd: string;
  collectedAt: string;
}

interface JobAiAnalysisResult {
  jobId: string;
  matchScore: number;
  passProbability: string;
  matchedStrengths: string[];
  skillGaps: string[];
  resumeAdvice: string;
  sprintPlan: string;
}

interface JobRadarHubProps {
  onAddToKanban?: (job: {
    company: string;
    role: string;
    salary: string;
    note: string;
  }) => void;
  onJobImported?: () => void;
}

const COLLECTED_JOBS_KEY = "flowstage-collected-jobs-v2";

const PLATFORMS = [
  {
    id: "boss",
    name: "BOSS直聘",
    tag: "直聊 HR / 实时在招",
    buildUrl: (kw: string) =>
      `https://www.zhipin.com/web/geek/job?query=${encodeURIComponent(kw)}`,
  },
  {
    id: "nowcoder",
    name: "牛客网校招",
    tag: "名企校招 / 实习热岗",
    buildUrl: (kw: string) =>
      `https://www.nowcoder.com/jobs/school/jobs?search=${encodeURIComponent(kw)}`,
  },
  {
    id: "shixiseng",
    name: "实习僧",
    tag: "大学生专属实习",
    buildUrl: (kw: string) =>
      `https://www.shixiseng.com/interns?keyword=${encodeURIComponent(kw)}`,
  },
  {
    id: "zhaopin",
    name: "智联招聘",
    tag: "国企 / 综合全行业",
    buildUrl: (kw: string) =>
      `https://sou.zhaopin.com/?kw=${encodeURIComponent(kw)}`,
  },
];

function buildBookmarkletCode(origin: string): string {
  // Silent background collector: prioritizes real job-description DOM nodes (BOSS/Nowcoder/Shixiseng/Zhaopin)
  // and captures up to 2800 chars without ever jumping away from the browsing page!
  const fn = `(function(){try{var h=location.hostname||'';var src=h.indexOf('zhipin')>-1?'BOSS直聘':h.indexOf('nowcoder')>-1?'牛客网':h.indexOf('shixiseng')>-1?'实习僧':h.indexOf('zhaopin')>-1?'智联招聘':h.indexOf('liepin')>-1?'猎聘':'招聘网页';var h1=document.querySelector('h1,.job-name,.new_job_name,[class*="job-title"],[class*="jobTitle"]');var title=(h1&&h1.innerText?h1.innerText:document.title||'未命名岗位').replace(/\\s+/g,' ').trim().slice(0,56);var raw=(document.body.innerText||'').replace(/\\r/g,'').replace(/\\n{3,}/g,'\\n\\n');var salM=raw.match(/(\\d{1,3}\\s*[-~]\\s*\\d{1,3}\\s*(?:K|k|万|元\\/天|元\\/月|\\/天)(?:[·*]\\d{2}薪)?)/);var salary=salM?salM[1]:'薪资见JD';var compEl=document.querySelector('.company-info a,.sider-company .company-name,.job-company-name,.com_intro .com-name,[class*="company-name"],[class*="companyName"]');var company=(compEl&&compEl.innerText?compEl.innerText:(document.title.split(/[-_|—]/)[1]||'目标企业')).replace(/\\s+/g,' ').trim().slice(0,36);var jdEl=document.querySelector('.job-sec-text,.job_detail,.job-detail,.describtion__detail-content,.content_l .job_detail,[class*="job-desc"],[class*="jobDesc"],[class*="job-detail"]');var jdRaw=jdEl&&jdEl.innerText&&jdEl.innerText.trim().length>30?jdEl.innerText.trim():'';if(!jdRaw){var idx=raw.search(/(职位描述|岗位职责|工作职责|职位要求|岗位要求|任职要求|工作内容)/);jdRaw=(idx>-1?raw.slice(idx,idx+2800):raw.slice(0,2200)).trim();}var jd=jdRaw.slice(0,2800);var obj={title:title,company:company,salary:salary,source:src,url:location.href,jd:jd};var payload=JSON.stringify(obj);var showToast=function(msg){var t=document.createElement('div');t.textContent=msg;t.style.cssText='position:fixed;top:24px;right:24px;z-index:2147483647;background:#16131c;color:#e8d5ce;border:1px solid rgba(232,213,206,0.45);padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;box-shadow:0 12px 36px rgba(0,0,0,0.55);font-family:sans-serif;';document.body.appendChild(t);setTimeout(function(){t.remove();},2600);};fetch('${origin}/api/job-inbox',{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:payload}).then(function(){showToast('✓ 已静默收藏「'+title+'」（继续挑下一个，切回 FlowStage 自动同步）');}).catch(function(){var img=new Image();img.onload=function(){showToast('✓ 已静默收藏「'+title+'」（继续挑下一个，切回 FlowStage 自动同步）');};img.onerror=function(){alert('静默回传失败，请确认 FlowStage 本地服务正在运行');};img.src='${origin}/api/job-inbox?add='+encodeURIComponent(JSON.stringify({title:title,company:company,salary:salary,source:src,url:location.href,jd:jd.slice(0,900)}));});}catch(e){alert('采集失败：'+e.message);}})();`;
  return `javascript:${fn}`;
}

export function JobRadarHub({
  onAddToKanban,
  onJobImported,
}: JobRadarHubProps) {
  const router = useRouter();
  const {
    accountScope,
    resume,
    savedResumes,
    activeLibraryResumeId,
    loadResumeFromLibrary,
    setJdText,
    setActiveTargetJob,
    setWorkflowTrack,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const [keyword, setKeyword] = useState("");
  const [jobs, setJobs] = useState<CollectedJob[]>([]);
  const [syncingInbox, setSyncingInbox] = useState(false);
  const [origin, setOrigin] = useState("http://localhost:3000");

  // Manual Paste Fallback Drawer
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteCompany, setPasteCompany] = useState("");
  const [pasteSalary, setPasteSalary] = useState("");
  const [pasteJd, setPasteJd] = useState("");

  // AI Batch Match State
  const [analyzing, setAnalyzing] = useState(false);
  const [overallStrategy, setOverallStrategy] = useState<string>("");
  const [bestJobId, setBestJobId] = useState<string>("");
  const [aiResults, setAiResults] = useState<Record<string, JobAiAnalysisResult>>({});

  // Full Job Detail Modal & Inline JD Editor
  const [detailJobId, setDetailJobId] = useState<string | null>(null);
  const [editingDetailJd, setEditingDetailJd] = useState(false);
  const [detailJdDraft, setDetailJdDraft] = useState("");

  // Set real origin & attach bookmarklet href safely via DOM ref (avoids React javascript: URL warning)
  const bookmarkletRef = useRef<HTMLAnchorElement | null>(null);
  const loadedScopeRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    loadedScopeRef.current = null;
    const scopedKey = `fs-u:${accountScope}:collectedJobs`;
    try {
      const saved = window.localStorage.getItem(scopedKey);
      if (saved) {
        const parsed = JSON.parse(saved) as CollectedJob[];
        if (Array.isArray(parsed)) {
          const sanitized = parsed
            .filter((j) => isSingleJobDetailPage({ url: j.url, title: j.title, jd: j.jd }).ok)
            .map((j) => ({ ...j, jd: cleanJobDescription(j.jd) || j.jd }));
          setJobs(sanitized);
          loadedScopeRef.current = accountScope;
          return;
        }
      }
      const legacyOwner = window.localStorage.getItem("flowstage-legacy-owner-id-v1");
      if (accountScope !== "demo" && accountScope !== "guest" && (!legacyOwner || legacyOwner === accountScope)) {
        const legacy = window.localStorage.getItem(COLLECTED_JOBS_KEY);
        if (legacy) {
          const parsed = JSON.parse(legacy) as CollectedJob[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setJobs(parsed);
            window.localStorage.setItem(scopedKey, legacy);
            loadedScopeRef.current = accountScope;
            return;
          }
        }
      }
      if (accountScope === "demo") {
        const demoJobs: CollectedJob[] = [
          {
            id: "demo-job-fe-ai",
            title: "前端与 AI 应用研发实习生（2027 届）",
            company: "星澜智联科技（评审示范岗位）",
            salary: "400-500/天",
            source: "演示预设",
            jd: "岗位职责：1. 负责 Web 端 AI Agent 工作台、实时协同编辑器与流式对话交互研发；2. 基于 React 19、Next.js、TypeScript 优化首屏 LCP 与长文档虚拟滚动性能；3. 参与端侧 MediaPipe 多模态能力与 MCP 工具协议接入。\n任职要求：熟练掌握 TypeScript、React、Next.js、Tailwind CSS，熟悉 WebSocket、CRDT 或性能监控 SDK 者优先。",
            collectedAt: "演示预设",
          },
          {
            id: "demo-job-fullstack",
            title: "全栈开发实习生（Next.js / Node.js）",
            company: "云帆数科（评审示范岗位）",
            salary: "350-450/天",
            source: "演示预设",
            jd: "岗位职责：1. 负责企业级知识库 RAG 检索平台前后端功能开发与工程化建设；2. 设计高并发 API 路由与流式响应链路，保障系统稳定性与隐私安全合规。\n任职要求：熟悉 TypeScript、React、Node.js、Next.js、IndexedDB 与常见检索算法（BM25 / 向量检索）。",
            collectedAt: "演示预设",
          },
        ];
        setJobs(demoJobs);
        window.localStorage.setItem(scopedKey, JSON.stringify(demoJobs));
      } else {
        setJobs([]);
      }
    } catch {
      setJobs([]);
    }
    loadedScopeRef.current = accountScope;
  }, [accountScope]);

  useEffect(() => {
    if (bookmarkletRef.current) {
      bookmarkletRef.current.setAttribute("href", buildBookmarkletCode(origin));
    }
  }, [origin]);

  // Persist collected jobs per account scope
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (loadedScopeRef.current !== accountScope) return;
    try {
      window.localStorage.setItem(
        `fs-u:${accountScope}:collectedJobs`,
        JSON.stringify(jobs)
      );
    } catch {
      // ignore
    }
  }, [jobs, accountScope]);

  // Listen for Bookmarklet return via #importJob=<encodedJson> (works on initial load AND repeat clicks!)
  const consumeHashImport = useCallback(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash || "";
    const prefix = "#importJob=";
    if (!hash.startsWith(prefix)) return;

    try {
      const encoded = hash.slice(prefix.length);
      const data = JSON.parse(decodeURIComponent(encoded)) as Partial<CollectedJob>;
      if (data && (data.title || data.jd)) {
        const newJob: CollectedJob = {
          id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: (data.title || "外部回传岗位").trim(),
          company: (data.company || "目标企业").trim(),
          salary: (data.salary || "薪资见JD").trim(),
          source: (data.source || "招聘平台").trim(),
          url: data.url,
          jd: (data.jd || data.title || "").trim(),
          collectedAt: new Date().toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };

        setJobs((prev) => {
          // Drop built-in sample jobs once real jobs start arriving
          const withoutSamples = prev.filter((j) => !j.id.startsWith("sample-job-"));
          return [newJob, ...withoutSamples];
        });
        triggerToast(
          `已收藏「${newJob.title}」。若书签会打开新页，请替换为此页的收藏书签。`
        );
        onJobImported?.();
      }
    } catch {
      triggerToast("岗位回传数据解析失败，请改用「粘贴导入」");
    } finally {
      // Clean URL hash without page reload
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [triggerToast, onJobImported]);

  // Pull all silently collected jobs from /api/job-inbox in one batch (auto on tab return + manual button)
  const pullInboxJobs = useCallback(
    async (silentIfEmpty = true) => {
      setSyncingInbox(true);
      try {
        const res = await fetch("/api/job-inbox", { cache: "no-store" });
        const data = await res.json();
        const incoming = Array.isArray(data.jobs) ? (data.jobs as CollectedJob[]) : [];
        if (incoming.length > 0) {
          setJobs((prev) => {
            const existingUrls = new Set(prev.map((p) => p.url).filter(Boolean));
            const existingIds = new Set(prev.map((p) => p.id));
            const fresh = incoming.filter(
              (item) =>
                !existingIds.has(item.id) &&
                !(item.url && existingUrls.has(item.url))
            );
            return fresh.length > 0 ? [...fresh, ...prev] : prev;
          });
          await fetch("/api/job-inbox", { method: "DELETE" });
          triggerToast(`已一次性同步您刚收藏的 ${incoming.length} 个真实岗位！`);
          onJobImported?.();
        } else if (!silentIfEmpty) {
          triggerToast("暂未收到新的静默回传岗位，请先在招聘页点书签收藏");
        }
      } catch {
        if (!silentIfEmpty) triggerToast("同步岗位收件箱失败");
      } finally {
        setSyncingInbox(false);
      }
    },
    [triggerToast, onJobImported]
  );

  useEffect(() => {
    void pullInboxJobs(true);
    const onFocus = () => void pullInboxJobs(true);
    const onVisible = () => {
      if (document.visibilityState === "visible") void pullInboxJobs(true);
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pullInboxJobs]);

  useEffect(() => {
    consumeHashImport();
    window.addEventListener("hashchange", consumeHashImport);
    return () => window.removeEventListener("hashchange", consumeHashImport);
  }, [consumeHashImport]);

  // Hybrid BM25 + 12-D Semantic Vector + Reciprocal Rank Fusion (RRF) ranking across the pool
  const hybridRanking = useMemo(
    () => rankJobsWithHybridRRF(resume, jobs),
    [jobs, resume]
  );

  const localScores = useMemo(() => {
    const map: Record<string, number> = {};
    for (const j of jobs) {
      map[j.id] = hybridRanking[j.id]?.finalMatchPercent ?? 45;
    }
    return map;
  }, [jobs, hybridRanking]);

  // Sorted jobs (by AI score if available, else RRF hybrid score)
  const rankedJobs = useMemo(() => {
    return [...jobs].sort((a, b) => {
      const sa = aiResults[a.id]?.matchScore ?? localScores[a.id] ?? 0;
      const sb = aiResults[b.id]?.matchScore ?? localScores[b.id] ?? 0;
      if (sb !== sa) return sb - sa;
      return (hybridRanking[b.id]?.rrfScore ?? 0) - (hybridRanking[a.id]?.rrfScore ?? 0);
    });
  }, [jobs, aiResults, localScores, hybridRanking]);

  const handleManualPasteAdd = () => {
    if (!pasteJd.trim() && !pasteTitle.trim()) {
      triggerToast("请至少输入岗位名称或粘贴岗位 JD 正文");
      return;
    }
    const newJob: CollectedJob = {
      id: `job-paste-${Date.now()}`,
      title: pasteTitle.trim() || pasteJd.trim().split("\n")[0].slice(0, 32),
      company: pasteCompany.trim() || "手动导入企业",
      salary: pasteSalary.trim() || "薪资见JD",
      source: "手动粘贴导入",
      jd: pasteJd.trim() || pasteTitle.trim(),
      collectedAt: "刚刚导入",
    };
    setJobs((prev) => {
      const cleaned = prev.filter((j) => !j.id.startsWith("sample-job-"));
      return [newJob, ...cleaned];
    });
    setPasteTitle("");
    setPasteCompany("");
    setPasteSalary("");
    setPasteJd("");
    setShowPasteBox(false);
    triggerToast(`已加入多岗位对比池：${newJob.title}`);
  };

  const handleRemoveJob = (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    setAiResults((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleRunBatchAiMatch = async () => {
    if (jobs.length === 0) {
      triggerToast("对比池里还没有岗位，请先去招聘平台回传或粘贴岗位");
      return;
    }
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先配置您的 API Key，即可调用大模型对多个岗位横向评测适配度");
      return;
    }

    setAnalyzing(true);
    try {
      const resumeSummary = `姓名：${resume.name}，学历：${resume.education.school} ${resume.education.degree} ${resume.education.major}（${resume.education.gpa}），意向：${resume.targetRole}，核心技能：${resume.skills.join("、")}，核心项目：${resume.projects
        .map((p) => `${p.name}（${p.role}）：${p.highlights.join("；")}`)
        .join(" | ")}`;

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "jobs_batch_match",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          resumeSummary,
          jobs,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.results)) {
        triggerToast(data.error || "大模型横向分析失败，请检查模型配置");
        return;
      }

      const nextMap: Record<string, JobAiAnalysisResult> = {};
      for (const r of data.results as JobAiAnalysisResult[]) {
        if (r && r.jobId) nextMap[r.jobId] = r;
      }
      setAiResults(nextMap);
      setOverallStrategy(data.overallStrategy || "");
      setBestJobId(data.bestJobId || "");
      const bestJob = jobs.find((j) => j.id === data.bestJobId) || jobs[0];
      if (bestJob) {
        setActiveTargetJob({
          id: bestJob.id,
          title: bestJob.title,
          company: bestJob.company,
          salary: bestJob.salary,
          source: bestJob.source,
        });
      }
      triggerToast(
        `大模型（${aiConfig.model}）已完成 ${jobs.length} 个岗位的横向适配度评测与排序！`
      );
    } catch {
      triggerToast("请求大模型失败，请检查网络或代理设置");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGoRefineForJob = (job: CollectedJob) => {
    const formattedJd = `目标岗位：${job.title}（${job.company} · ${job.salary}）\n${job.jd}`;
    setWorkflowTrack("career");
    setActiveTargetJob({
      id: job.id,
      title: job.title,
      company: job.company,
      salary: job.salary,
      source: job.source,
    });
    setJdText(formattedJd);
    try {
      window.localStorage.setItem(`fs-u:${accountScope}:jd`, formattedJd);
    } catch {
      // ignore
    }
    triggerToast(`已锁定「${job.company} · ${job.title}」JD，正在跳转简历工坊`);
    router.push(`/resume?tab=refine-jd&jobId=${encodeURIComponent(job.id)}`);
  };

  const handleGoStageForJob = (job: CollectedJob) => {
    const formattedJd = `目标岗位：${job.title}（${job.company} · ${job.salary}）\n${job.jd}`;
    setWorkflowTrack("career");
    setActiveTargetJob({
      id: job.id,
      title: job.title,
      company: job.company,
      salary: job.salary,
      source: job.source,
    });
    setJdText(formattedJd);
    try {
      window.localStorage.setItem(`fs-u:${accountScope}:jd`, formattedJd);
    } catch {
      // ignore
    }
    triggerToast(`考官已化身「${job.company} · ${job.title}」面试官，准备围绕该岗位提问`);
    router.push(`/studio?track=career&jobId=${encodeURIComponent(job.id)}`);
  };

  return (
    <div className="space-y-6">
      {/* =====================================================================
          ROW 1: MULTI-PLATFORM LAUNCHER + BOOKMARKLET ONE-CLICK COLLECTOR
          ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left 7 Cols: Search Keyword + One-Click Official Platform Launchers */}
        <div className="xl:col-span-7 double-bezel">
          <Card className="relative overflow-hidden p-5 sm:p-6 h-full flex flex-col justify-between gap-4">
            <BorderBeam size={160} duration={11} />
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Search className="w-4 h-4 text-[#e8d5ce]" />
                  <span>招聘平台</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="输入目标职业关键词（如：人工智能实习生 / 前端开发 / 产品经理）..."
                  className="flex-1 min-w-[220px] rounded-full bg-white/[0.06] px-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-fg-muted outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)] focus:shadow-[inset_0_0_0_1.5px_rgba(232,213,206,0.5)]"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {["AI 算法实习", "前端开发", "Java 后端", "产品经理"].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setKeyword(preset)}
                        className="rounded-full bg-white/[0.05] hover:bg-white hover:text-black px-3 py-1.5 text-[11px] text-fg-secondary transition-colors cursor-pointer"
                      >
                        {preset}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {PLATFORMS.map((p) => (
                  <a
                    key={p.id}
                    href={p.buildUrl(keyword.trim() || "实习生")}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="group rounded-2xl bg-white/[0.045] hover:bg-white/[0.1] border border-white/12 hover:border-[#e8d5ce]/45 p-3.5 transition-all flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white">
                        {p.name}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#e8d5ce] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                    <span className="text-[10.5px] text-fg-muted">{p.tag}</span>
                  </a>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Right 5 Cols: Bookmarklet One-Click Collector (方式 A) */}
        <div className="xl:col-span-5 double-bezel">
          <Card className="p-5 sm:p-6 h-full flex flex-col justify-between gap-4 border border-[#e6cf98]/25">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#e8d5ce]">
                  <BookmarkPlus className="w-4 h-4" />
                  <span>用书签收藏岗位</span>
                </div>
                <Badge variant="emerald">免装插件</Badge>
              </div>

              <p className="text-xs text-fg-secondary leading-relaxed">
                将按钮<strong>拖到浏览器书签栏</strong>（Ctrl+Shift+B）。在岗位详情页点击书签，返回后查看收藏结果。
              </p>

              {/* Draggable Bookmarklet Pill + 3 Compact Actions in One Single Row */}
              <div className="flex items-center gap-2 pt-1 overflow-x-auto no-scrollbar">
                <a
                  ref={bookmarkletRef}
                  onMouseEnter={() => {
                    if (bookmarkletRef.current) {
                      bookmarkletRef.current.setAttribute(
                        "href",
                        buildBookmarkletCode(origin)
                      );
                    }
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    triggerToast(
                      "把此按钮拖到书签栏，再到岗位详情页点击书签。"
                    );
                  }}
                  draggable
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-3 py-1.5 text-[11.5px] font-bold shadow-[0_0_20px_rgba(232,213,206,0.38)] cursor-grab active:cursor-grabbing transition-colors select-none"
                >
                  <GripHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>静默收藏到 FlowStage</span>
                </a>

                <button
                  type="button"
                  disabled={syncingInbox}
                  onClick={() => void pullInboxJobs(false)}
                  title="立即同步已收藏的真实岗位"
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/14 px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#e8d5ce] shrink-0 ${
                      syncingInbox ? "animate-spin" : ""
                    }`}
                  />
                  <span>同步岗位</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const code = buildBookmarkletCode(origin);
                    navigator.clipboard?.writeText(code).then(
                      () =>
                        triggerToast(
                          "已复制书签代码，可粘贴到书签的网址栏。"
                        ),
                      () => triggerToast("复制失败，请直接拖动白色按钮到书签栏")
                    );
                  }}
                  title="复制书签代码"
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/14 px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
                  <span>复制代码</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPasteBox((v) => !v)}
                  title="手动粘贴目标岗位 JD"
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/14 px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
                  <span>手动粘贴 JD</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-black/35 border border-white/10 px-3.5 py-2 text-[11px] text-fg-muted flex items-center justify-between">
              <span>当前对比池已收集 {jobs.length} 个岗位</span>
              <span className="font-mono text-[#e8d5ce]">支持一次多岗横向 PK</span>
            </div>
          </Card>
        </div>
      </div>

      {/* Optional Manual Paste Box */}
      {showPasteBox && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="double-bezel"
        >
          <Card className="p-5 space-y-3 border border-white/15">
            <div className="text-xs font-semibold text-[#e8d5ce]">
              快速粘贴外部岗位 JD 加入多岗位对比池
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="岗位名称（如：AI 算法实习生）"
                className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-white outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
              />
              <input
                value={pasteCompany}
                onChange={(e) => setPasteCompany(e.target.value)}
                placeholder="企业与部门（如：腾讯混元）"
                className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-white outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
              />
              <input
                value={pasteSalary}
                onChange={(e) => setPasteSalary(e.target.value)}
                placeholder="薪资（如：400-500元/天）"
                className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-white outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
              />
            </div>
            <textarea
              rows={4}
              value={pasteJd}
              onChange={(e) => setPasteJd(e.target.value)}
              placeholder="直接从 BOSS直聘 / 牛客网 复制岗位职责与任职要求粘贴到这里..."
              className="w-full rounded-xl bg-white/[0.06] px-3.5 py-2.5 text-xs text-white outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
            />
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowPasteBox(false)}
              >
                取消
              </Button>
              <Button size="sm" variant="default" onClick={handleManualPasteAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>加入多岗位对比池</span>
              </Button>
            </div>
          </Card>
        </motion.div>
      )}

      {/* =====================================================================
          ROW 2: AI MULTI-JOB BATCH ANALYSIS HEADER + OVERALL STRATEGY BANNER
          ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span>第三步 · 多岗位横向适配度对比池</span>
            <Badge variant="default">{jobs.length} 个待对比岗位</Badge>
          </h2>
          <p className="text-xs text-fg-secondary mt-0.5">
            基于你当前简历（{resume.name} · {resume.targetRole}）对比所有已收集岗位，精准找出最适合优先主攻的目标职业。
          </p>
          {savedResumes.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] text-[#e8d5ce] font-semibold">
                当前全站启用主简历（单选）：
              </span>
              {savedResumes.map((item) => {
                const isCurrent = item.id === activeLibraryResumeId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      loadResumeFromLibrary(item.id);
                      triggerToast(
                        `已将「${item.name}」设为全站当前主简历，所有岗位匹配度与展示已同步！`
                      );
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] transition-colors cursor-pointer max-w-[200px] truncate border ${
                      isCurrent
                        ? "bg-white text-black border-white font-semibold shadow-sm"
                        : "bg-white/[0.05] hover:bg-white/[0.12] border-white/12 text-fg-secondary hover:text-white"
                    }`}
                  >
                    {isCurrent && <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />}
                    <span className="truncate">{item.name}</span>
                  </button>
                );
              })}
              <Link
                href="/resume?tab=library"
                className="inline-flex items-center gap-1 rounded-full bg-[#e8d5ce]/10 hover:bg-[#e8d5ce]/20 border border-[#e8d5ce]/30 px-2.5 py-0.5 text-[11px] text-[#e8d5ce] transition-colors"
              >
                <FolderOpen className="w-3 h-3" />
                <span>管理简历库</span>
              </Link>
            </div>
          )}
        </div>

        <Magnet padding={40} magnetStrength={2.8}>
          <StarBorder
            as="button"
            disabled={analyzing || jobs.length === 0}
            onClick={() => void handleRunBatchAiMatch()}
            color="#e8d5ce"
            trailColor="#d4969e"
            radius={999}
            duration={3.4}
            sparkle
            backgroundColor="#ffffff"
            textColor="#09090b"
            className="px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            {analyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Cpu className="w-4 h-4" />
            )}
            <span>
              {analyzing
                ? `大模型（${aiConfig.model}）正在横向评测 ${jobs.length} 个岗位...`
                : `调用大模型横向分析全部 ${jobs.length} 个岗位适配度`}
            </span>
          </StarBorder>
        </Magnet>
      </div>

      {overallStrategy && (
        <div className="rounded-2xl bg-[#e8d5ce]/[0.09] border border-[#e8d5ce]/30 px-5 py-4 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-[#e8d5ce] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#e8d5ce]">
              大模型多岗位综合投递策略建议（基于 {aiConfig.model}）
            </div>
            <p className="text-xs sm:text-sm text-white leading-relaxed">
              {overallStrategy}
            </p>
          </div>
        </div>
      )}

      {/* =====================================================================
          ROW 3: RANKED MULTI-JOB COMPARISON BENTO CARDS (OR REAL-ONLY EMPTY STATE)
          ===================================================================== */}
      {rankedJobs.length === 0 ? (
        <div className="double-bezel">
          <Card className="p-10 text-center space-y-3 border border-white/10">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.06] text-[#e8d5ce]">
              <BookmarkPlus className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-white">
              当前对比池为空，等待你从招聘平台回传真实岗位
            </h3>
            <p className="mx-auto max-w-lg text-xs text-fg-secondary leading-relaxed">
              点击上方 <strong>BOSS直聘 / 牛客网 / 实习僧 / 智联招聘</strong> 挑选你心仪的真实岗位，点击书签栏里的 <strong>「回传岗位到 FlowStage」</strong>（或点下方手动粘贴 JD），收集 1 个或多个真实岗位后即可调用大模型横向分析适配度。
            </p>
            <div className="pt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowPasteBox(true)}
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>手动粘贴一个真实岗位 JD</span>
              </Button>
            </div>
          </Card>
        </div>
      ) : (
      <MagicBentoGrid className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {rankedJobs.map((job, idx) => {
          const ai = aiResults[job.id];
          const score = ai?.matchScore ?? localScores[job.id] ?? 72;
          const isBest = bestJobId ? job.id === bestJobId : idx === 0 && Object.keys(aiResults).length > 0;

          return (
            <MagicBentoCard
              key={job.id}
              className={`p-5 sm:p-6 flex flex-col justify-between gap-4 ${
                isBest ? "border-[#e8d5ce]/45" : ""
              }`}
            >
              <div className="space-y-4">
                {/* Header: Rank, Title, Company, Score */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isBest && (
                        <Badge variant="emerald" className="inline-flex items-center gap-1">
                          <Crown className="w-3 h-3" />
                          <span>最推荐优先主攻</span>
                        </Badge>
                      )}
                      <Badge variant="sky">{job.source}</Badge>
                      <span className="font-mono text-[11px] text-[#e8d5ce]">
                        {job.salary}
                      </span>
                    </div>
                    <h3
                      onClick={() => {
                        setDetailJobId(job.id);
                        setEditingDetailJd(false);
                        setDetailJdDraft(job.jd);
                      }}
                      className="text-base sm:text-lg font-bold text-white hover:text-[#e8d5ce] truncate cursor-pointer transition-colors"
                      title="点击查看完整岗位详情"
                    >
                      {job.title}
                    </h3>
                    <div className="text-xs text-fg-secondary flex items-center gap-2">
                      <span>{job.company}</span>
                      <span className="text-white/20">·</span>
                      <span className="font-mono text-[11px] text-fg-muted">
                        {job.collectedAt}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0">
                    <div className="font-sans font-bold tabular-nums text-3xl text-white flex items-baseline">
                      <Counter
                        value={score}
                        suffix="%"
                        fontSize={28}
                        textColor={score >= 80 ? "#e8d5ce" : "#ffffff"}
                      />
                    </div>
                    <span className="text-[10.5px] text-fg-muted">
                      {ai ? `通过预估：${ai.passProbability}` : "本地初步匹配度"}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.max(10, score))}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#e6cf98] via-[#f2e2b6] to-[#acd6e8] transition-all duration-500"
                  />
                </div>

                {/* AI Detailed Diagnosis OR Raw JD Excerpt */}
                {ai ? (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 font-semibold text-[#e8d5ce]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>核心匹配优势</span>
                        </div>
                        <ul className="space-y-1 text-fg/90">
                          {ai.matchedStrengths.slice(0, 3).map((s, i) => (
                            <li key={i} className="leading-relaxed">
                              • {s}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-[#d4969e]/[0.08] border border-[#d4969e]/20 p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 font-semibold text-[#f4d4d9]">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>关键技能缺口</span>
                        </div>
                        <ul className="space-y-1 text-[#f4d4d9]/90">
                          {ai.skillGaps.slice(0, 3).map((g, i) => (
                            <li key={i} className="leading-relaxed">
                              • {g}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white/[0.035] border border-white/10 p-3 space-y-1">
                      <div>
                        <span className="text-[#e8d5ce] font-semibold">简历改写重点：</span>
                        <span className="text-fg/95">{ai.resumeAdvice}</span>
                      </div>
                      <div>
                        <span className="text-[#e8d5ce] font-semibold">3天突击建议：</span>
                        <span className="text-fg-secondary">{ai.sprintPlan}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDetailJobId(job.id);
                      setEditingDetailJd(false);
                      setDetailJdDraft(job.jd);
                    }}
                    className="group/jd w-full text-left rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/8 hover:border-[#e8d5ce]/35 p-3 space-y-1.5 transition-all cursor-pointer"
                  >
                    <p className="text-xs text-fg-secondary leading-relaxed line-clamp-3">
                      {job.jd}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-[#e8d5ce]/85 group-hover/jd:text-[#e8d5ce]">
                      <span>共 {job.jd.length} 字 · 点击查看完整岗位职责与匹配拆解</span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Eye className="w-3 h-3" />
                        <span>查看详情</span>
                      </span>
                    </div>
                  </button>
                )}
              </div>

              {/* Action Bar: Closed-Loop Linkage */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => handleGoRefineForJob(job)}
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>按此岗位改简历</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDetailJobId(job.id);
                      setEditingDetailJd(false);
                      setDetailJdDraft(job.jd);
                    }}
                  >
                    <Eye className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>完整详情</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleGoStageForJob(job)}
                  >
                    <Radio className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>模拟面试</span>
                  </Button>
                  {onAddToKanban && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onAddToKanban({
                          company: job.company,
                          role: job.title,
                          salary: job.salary,
                          note: ai
                            ? `大模型适配度 ${ai.matchScore}% · ${ai.resumeAdvice}`
                            : `来自 ${job.source}`,
                        })
                      }
                    >
                      <Kanban className="w-3.5 h-3.5" />
                      <span>入看板</span>
                    </Button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveJob(job.id)}
                  className="p-1.5 text-fg-muted hover:text-[#d4969e] cursor-pointer transition-colors"
                  title="移出对比池"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </MagicBentoCard>
          );
        })}
      </MagicBentoGrid>
      )}

      {/* Full Job Detail Dialog */}
      {(() => {
        const detailJob = detailJobId
          ? jobs.find((j) => j.id === detailJobId) ?? null
          : null;
        const detailAnalysis = detailJob
          ? analyzeJdMatch(resume, `${detailJob.title} ${detailJob.jd}`)
          : null;
        const detailAi = detailJob ? aiResults[detailJob.id] : undefined;
        const detailScore =
          detailAi?.matchScore ?? detailAnalysis?.matchScore ?? 0;

        return (
          <Dialog
            open={Boolean(detailJob)}
            onClose={() => {
              setDetailJobId(null);
              setEditingDetailJd(false);
            }}
            title={detailJob ? `${detailJob.company} · ${detailJob.title}` : "岗位详情"}
            className="max-w-[92vw] w-[820px]"
          >
            {detailJob && detailAnalysis && (
              <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
                {/* Meta Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="sky">{detailJob.source}</Badge>
                      <span className="font-mono text-xs font-semibold text-[#e8d5ce]">
                        {detailJob.salary}
                      </span>
                      <span className="font-mono text-[11px] text-fg-muted">
                        采集于 {detailJob.collectedAt}
                      </span>
                    </div>
                    <div className="text-base font-bold text-white">
                      {detailJob.title}
                    </div>
                    <div className="text-xs text-fg-secondary">
                      {detailJob.company}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-sans text-2xl font-bold tabular-nums text-[#e8d5ce]">
                        {detailScore}%
                      </div>
                      <div className="text-[10.5px] text-fg-muted">
                        {detailAi ? "大模型评测契合度" : "与当前主简历契合度"}
                      </div>
                    </div>
                    {detailJob.url && (
                      <a
                        href={detailJob.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white hover:text-black border border-white/15 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                      >
                        <span>打开原招聘页</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Keyword Match Breakdown */}
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      与当前主简历（{resume.name}）的关键词对照
                    </span>
                    <span className="font-mono text-[11px] text-[#e8d5ce]">
                      已命中 {detailAnalysis.matchedCount} / {detailAnalysis.totalExtracted} 项提取词
                    </span>
                  </div>
                  {detailAnalysis.missingKeywords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {detailAnalysis.missingKeywords.slice(0, 10).map((m) => (
                        <span
                          key={m.keyword}
                          className="rounded-full bg-[#d4969e]/14 border border-[#d4969e]/30 px-2.5 py-0.5 text-[11px] text-[#ffd9de]"
                        >
                          待补充：{m.keyword}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-300">
                      核心提取词已基本覆盖，可直接进入模拟面试检验深挖表现。
                    </p>
                  )}
                </div>

                {/* Full Unclipped JD Text + Inline Edit/Complete */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#e8d5ce]">
                      完整岗位描述与任职要求（JD 原文）
                    </span>
                    {!editingDetailJd ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDetailJdDraft(detailJob.jd);
                          setEditingDetailJd(true);
                        }}
                        className="text-xs text-fg-secondary hover:text-white underline cursor-pointer"
                      >
                        编辑 / 粘贴补全完整 JD
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingDetailJd(false)}
                          className="text-xs text-fg-muted hover:text-white cursor-pointer"
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextJd = detailJdDraft.trim();
                            if (!nextJd) return;
                            setJobs((prev) =>
                              prev.map((j) =>
                                j.id === detailJob.id ? { ...j, jd: nextJd } : j
                              )
                            );
                            setEditingDetailJd(false);
                            triggerToast("已更新岗位 JD 原文并重新计算匹配度");
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-white text-black px-3 py-1 text-xs font-semibold cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>保存 JD</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {editingDetailJd ? (
                    <textarea
                      rows={10}
                      value={detailJdDraft}
                      onChange={(e) => setDetailJdDraft(e.target.value)}
                      className="w-full rounded-2xl bg-black/40 border border-[#e8d5ce]/45 p-4 text-xs leading-relaxed text-white outline-none"
                    />
                  ) : (
                    <div className="rounded-2xl bg-black/35 border border-white/10 p-4 max-h-[320px] overflow-y-auto whitespace-pre-wrap text-xs sm:text-[13px] leading-7 text-white/90">
                      {detailJob.jd}
                    </div>
                  )}
                </div>

                {/* Bottom Direct Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
                  {onAddToKanban && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onAddToKanban({
                          company: detailJob.company,
                          role: detailJob.title,
                          salary: detailJob.salary,
                          note: `来自 ${detailJob.source} · 契合度 ${detailScore}%`,
                        })
                      }
                    >
                      <Kanban className="w-3.5 h-3.5" />
                      <span>加入投递看板</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDetailJobId(null);
                      handleGoStageForJob(detailJob);
                    }}
                  >
                    <Radio className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>模拟该公司面试</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => {
                      setDetailJobId(null);
                      handleGoRefineForJob(detailJob);
                    }}
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>按此岗位改简历</span>
                  </Button>
                </div>
              </div>
            )}
          </Dialog>
        );
      })()}
    </div>
  );
}
