"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Send,
  Sparkles,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { DuotoneIcon } from "@/components/ui/duotone-icon";
import { ThinkingAccordion } from "@/components/ui/thinking-accordion";
import {
  useFlowStage,
  WORKFLOW_TRACK_MAP,
  type WorkflowTrack,
} from "@/lib/flowstage-store";
import type { RankableJobItem } from "@/lib/algorithms/hybrid-job-ranker";

interface AgentToolBadge {
  tool: string;
  label: string;
  ok: boolean;
  summary: string;
  citations?: string[];
}

interface AgentActionItem {
  id: string;
  label: string;
  type: "add_skills" | "lock_job" | "navigate";
  payload: Record<string, unknown>;
}

interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinking?: string;
  sourceMode?: "online_llm" | "site_data" | "local_rule";
  sourceLabel?: string;
  steps?: { id: string; title: string; status: string }[];
  tools?: AgentToolBadge[];
  actions?: AgentActionItem[];
  redactedCount?: number;
  injectionBlockedCount?: number;
  streaming?: boolean;
}

const TRACK_QUICK_MISSIONS: Record<WorkflowTrack, string[]> = {
  career: [
    "全盘诊断当前主简历并从对比池锁定最匹配的岗位",
    "检索我的个人项目知识库，提炼防穿帮亮点并推荐补齐缺失技能",
    "体检当前答辩 PPT 课件的排版防溢字与逻辑连贯度",
    "按当前目标岗位帮我规划模拟面试策略并带我上台",
  ],
  defense: [
    "体检当前答辩 PPT 课件的排版防溢字与逻辑连贯度",
    "从个人项目知识库抽取核心指标亮点，生成 5 分钟控时讲稿策略",
    "针对当前答辩作品预演评委高频刁钻追问与兜底话术",
    "检查主简历与答辩 PPT 中的项目数据口径是否一致防穿帮",
  ],
  baoyan: [
    "结合当前主简历与个人知识库，梳理我的保研冲稳保定位与短板",
    "帮我提炼科研项目中的个人贡献，生成导师套磁与研究方向对齐建议",
    "预演保研夏令营导师高频科研深挖追问与英文自我介绍策略",
    "对当前学术版主简历做防穿帮核验并推荐补齐高价值成果描述",
  ],
  kaoyan: [
    "帮我查询目标 985/211 计算机近三年官方复试线并对比估分",
    "结合我的初试估分与本科背景，制定冲稳保考研择校方案",
    "梳理考研复试英语口语与专业课核心问答策略并带我上台演练",
    "从个人项目知识库提炼复试自我介绍亮点，衔接复试简历",
  ],
  kaogong: [
    "结合我的学科专业与学历条件，梳理国省考与事业编选岗策略",
    "拆解公考结构化面试综合分析题的高分答题框架",
    "结合近期时政热点金句，帮我串联一套可复用的面试开头与升华模板",
    "帮我规划 3 分钟公考结构化模拟面试控时策略并带我上台",
  ],
  abroad: [
    "结合我的 GPA、语言成绩与预算，推荐多地区 QS 选校梯度",
    "对照目标海外项目，提炼英文 CV 量化亮点与个人陈述（PS）主线",
    "预演海外名校英文面试高频 Follow-up 追问与回答策略",
    "核查我的留学申请时间线关键节点与材料准备清单",
  ],
};

function readCollectedJobsSafe(accountScope: string): RankableJobItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw =
      window.localStorage.getItem(`fs-u:${accountScope}:collectedJobs`) ||
      (accountScope !== "demo" && accountScope !== "guest"
        ? window.localStorage.getItem("flowstage-collected-jobs-v1")
        : null);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RankableJobItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function renderCopilotInline(
  text: string,
  onInternalNavigate: (href: string) => void,
  keyPrefix: string
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      const label = match[1];
      const href = match[2];
      if (href.startsWith("/")) {
        nodes.push(
          <button
            key={`${keyPrefix}-il-${idx++}`}
            type="button"
            onClick={() => onInternalNavigate(href)}
            className="inline font-medium text-[#e8d5ce] underline decoration-[#e8d5ce]/45 underline-offset-2 hover:text-white cursor-pointer"
          >
            {label}
          </button>
        );
      } else {
        nodes.push(
          <a
            key={`${keyPrefix}-el-${idx++}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline font-medium text-[#e8d5ce] underline decoration-[#e8d5ce]/45 underline-offset-2 hover:text-white transition-colors"
          >
            {label}
          </a>
        );
      }
    } else if (match[3]) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-white">
          {match[3]}
        </strong>
      );
    } else if (match[4]) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded bg-white/[0.08] px-1 py-0.5 font-mono text-[11px] text-[#e8d5ce]"
        >
          {match[4]}
        </code>
      );
    }
    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function renderCopilotMarkdown(
  content: string,
  onInternalNavigate: (href: string) => void
): React.ReactNode {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trimEnd();

    // Fenced code blocks ```...```
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <div
          key={`code-${i}`}
          className="my-1.5 rounded-xl bg-black/55 border border-white/10 overflow-hidden"
        >
          {lang && (
            <div className="px-2.5 py-1 text-[10px] font-mono text-fg-muted border-b border-white/[0.06] bg-white/[0.02]">
              {lang}
            </div>
          )}
          <pre className="p-2.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-200/95">
            <code>{codeLines.join("\n")}</code>
          </pre>
        </div>
      );
      continue;
    }

    // GFM Markdown tables (| header | header | followed by | --- | --- |)
    if (
      line.trim().startsWith("|") &&
      i + 1 < lines.length &&
      /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(lines[i + 1].trim())
    ) {
      const parseCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseCells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseCells(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-1.5 overflow-x-auto rounded-xl border border-white/10 bg-black/30"
        >
          <table className="w-full border-collapse text-[11px] text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04]">
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className="px-2.5 py-1.5 font-semibold text-[#e8d5ce] whitespace-nowrap"
                  >
                    {renderCopilotInline(h, onInternalNavigate, `th-${i}-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  className="border-b last:border-b-0 border-white/[0.06] hover:bg-white/[0.03]"
                >
                  {headers.map((_, ci) => (
                    <td
                      key={ci}
                      className="px-2.5 py-1.5 text-white/90 align-top"
                    >
                      {renderCopilotInline(
                        row[ci] ?? "",
                        onInternalNavigate,
                        `td-${i}-${ri}-${ci}`
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (!line.trim()) {
      blocks.push(<div key={`sp-${i}`} className="h-1" />);
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push(
        <div
          key={`h3-${i}`}
          className="text-[13px] font-semibold text-white pt-1 pb-0.5"
        >
          {renderCopilotInline(line.slice(4), onInternalNavigate, `h3-${i}`)}
        </div>
      );
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <div
          key={`h2-${i}`}
          className="text-[13px] font-semibold text-white pt-1 pb-0.5"
        >
          {renderCopilotInline(line.slice(3), onInternalNavigate, `h2-${i}`)}
        </div>
      );
      i++;
      continue;
    }
    if (line.startsWith("> ")) {
      blocks.push(
        <div
          key={`bq-${i}`}
          className="border-l-2 border-[#e8d5ce]/45 pl-2.5 py-0.5 text-[11px] text-fg-secondary"
        >
          {renderCopilotInline(line.slice(2), onInternalNavigate, `bq-${i}`)}
        </div>
      );
      i++;
      continue;
    }
    const orderedMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (orderedMatch) {
      blocks.push(
        <div key={`ol-${i}`} className="flex items-start gap-1.5 pl-1">
          <span className="text-[#e8d5ce] font-mono text-[11px] select-none leading-relaxed">
            {orderedMatch[1]}.
          </span>
          <div className="flex-1 min-w-0">
            {renderCopilotInline(orderedMatch[2], onInternalNavigate, `ol-${i}`)}
          </div>
        </div>
      );
      i++;
      continue;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      blocks.push(
        <div key={`li-${i}`} className="flex items-start gap-1.5 pl-1">
          <span className="text-[#e8d5ce] select-none leading-relaxed">•</span>
          <div className="flex-1 min-w-0">
            {renderCopilotInline(line.slice(2), onInternalNavigate, `li-${i}`)}
          </div>
        </div>
      );
      i++;
      continue;
    }
    blocks.push(
      <div key={`p-${i}`}>
        {renderCopilotInline(line, onInternalNavigate, `p-${i}`)}
      </div>
    );
    i++;
  }

  return blocks;
}

export function CopilotAgentDrawer() {
  const router = useRouter();
  const {
    accountScope,
    workflowTrack,
    copilotOpen,
    setCopilotOpen,
    resume,
    setResume,
    jdText,
    activeTargetJob,
    setActiveTargetJob,
    pptDeck,
    ragDocs,
    aiConfig,
    triggerToast,
  } = useFlowStage();

  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [input, setInput] = useState("");
  const [running, setRunning] = useState(false);
  const [piiGuardOn, setPiiGuardOn] = useState(true);
  const [collapsedTools, setCollapsedTools] = useState<Record<string, boolean>>({});
  const [pendingSkillPatch, setPendingSkillPatch] = useState<{
    skills: string[];
    selected: string[];
    jdHits: Record<string, boolean>;
    evidenceHits: Record<string, boolean>;
  } | null>(null);
  const [lastSkillsSnapshot, setLastSkillsSnapshot] = useState<string[] | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  // Global Ctrl+J / Cmd+J shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setCopilotOpen(!copilotOpen);
      } else if (e.key === "Escape" && copilotOpen) {
        setCopilotOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [copilotOpen, setCopilotOpen]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, running]);

  const handleRunAction = (act: AgentActionItem) => {
    if (act.type === "add_skills") {
      const skills = ((act.payload.skills as string[] | undefined) ?? []).filter(Boolean);
      if (skills.length > 0) {
        const jdLower = jdText.toLowerCase();
        const evidenceCorpus = [
          resume.targetRole,
          resume.education.major,
          ...resume.skills,
          ...resume.projects.map((p) => `${p.name} ${p.role} ${p.highlights.join(" ")}`),
        ]
          .join(" ")
          .toLowerCase();
        const jdHits: Record<string, boolean> = {};
        const evidenceHits: Record<string, boolean> = {};
        const preselected: string[] = [];
        for (const s of skills) {
          const sl = s.toLowerCase();
          jdHits[s] = jdLower.includes(sl);
          evidenceHits[s] = evidenceCorpus.includes(sl);
          // 仅默认勾选简历已有依据的技能，避免未核实即写入
          if (evidenceHits[s]) preselected.push(s);
        }
        setPendingSkillPatch({
          skills,
          selected: preselected,
          jdHits,
          evidenceHits,
        });
        triggerToast("请在下方受控写入清单中勾选确认后再写入简历（支持随时撤销）");
      }
      return;
    }

    if (act.type === "lock_job") {
      const company = String(act.payload.company || "目标企业");
      const title = String(act.payload.title || "目标岗位");
      const id = String(act.payload.id || `job-${Date.now()}`);
      setActiveTargetJob({ id, company, title });
      triggerToast(`已全局锁定主攻岗位：${company} · ${title}`);
      return;
    }

    if (act.type === "navigate") {
      const href = String(act.payload.href || "/studio");
      setCopilotOpen(false);
      router.push(href);
    }
  };

  const handleConfirmSkillPatch = () => {
    if (!pendingSkillPatch || pendingSkillPatch.selected.length === 0) {
      triggerToast("请至少勾选一项你有真实项目依据的技能");
      return;
    }
    const chosen = pendingSkillPatch.selected;
    setLastSkillsSnapshot([...resume.skills]);
    setResume((prev) => {
      const existing = new Set(prev.skills.map((s) => s.toLowerCase()));
      const additions = chosen.filter((s) => !existing.has(s.toLowerCase()));
      return { ...prev, skills: [...prev.skills, ...additions] };
    });
    setPendingSkillPatch(null);
    triggerToast(`已受控写入 ${chosen.join("、")}，可点击「撤销本次写入」回滚`);
  };

  const handleUndoSkillPatch = () => {
    if (!lastSkillsSnapshot) return;
    const restored = [...lastSkillsSnapshot];
    setResume((prev) => ({ ...prev, skills: restored }));
    setLastSkillsSnapshot(null);
    triggerToast("已撤销本次技能写入，恢复至写入前快照");
  };

  const handleSend = async (customPrompt?: string) => {
    const prompt = (customPrompt ?? input).trim();
    if (!prompt || running) return;

    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: prompt,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const assistantStub: AgentMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      steps: [],
      tools: [],
      actions: [],
      streaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantStub]);
    setInput("");
    setRunning(true);

    const updateAssistant = (updater: (msg: AgentMessage) => AgentMessage) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? updater(m) : m))
      );
    };

    try {
      const res = await fetch("/api/agent-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          history: messages.slice(-4).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          enablePiiGuard: piiGuardOn,
          context: {
            resume,
            jdText,
            jobs: readCollectedJobsSafe(accountScope),
            ragDocs,
            pptDeck,
            activeTargetJob,
          },
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error("AI 领航流式通道暂不可用");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
            continue;
          }
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const payload = JSON.parse(jsonStr);
            if (currentEvent === "security") {
              updateAssistant((m) => ({
                ...m,
                redactedCount: payload.redactedCount ?? 0,
                injectionBlockedCount: payload.injectionBlockedCount ?? 0,
              }));
            } else if (currentEvent === "thinking") {
              const tChunk = String(payload.text || "");
              if (tChunk) {
                updateAssistant((m) => ({
                  ...m,
                  thinking: (m.thinking ? `${m.thinking}\n` : "") + tChunk,
                }));
              }
            } else if (currentEvent === "step") {
              updateAssistant((m) => {
                const prevSteps = m.steps ?? [];
                const idx = prevSteps.findIndex((s) => s.id === payload.id);
                const nextSteps =
                  idx >= 0
                    ? prevSteps.map((s, i) => (i === idx ? payload : s))
                    : [...prevSteps, payload];
                return { ...m, steps: nextSteps };
              });
            } else if (currentEvent === "tool_result") {
              updateAssistant((m) => ({
                ...m,
                tools: [...(m.tools ?? []), payload as AgentToolBadge],
              }));
            } else if (currentEvent === "actions") {
              updateAssistant((m) => ({
                ...m,
                actions: Array.isArray(payload.items) ? payload.items : [],
              }));
            } else if (currentEvent === "source") {
              updateAssistant((m) => ({
                ...m,
                sourceMode:
                  payload.mode === "online_llm"
                    ? "online_llm"
                    : payload.mode === "site_data"
                    ? "site_data"
                    : "local_rule",
                sourceLabel: String(payload.label || ""),
              }));
            } else if (currentEvent === "delta") {
              const delta = String(payload.text || "");
              updateAssistant((m) => ({
                ...m,
                content: m.content + delta,
              }));
            } else if (currentEvent === "error") {
              updateAssistant((m) => ({
                ...m,
                content: m.content || String(payload.message || "执行出错"),
              }));
            }
          } catch {
            // ignore malformed event chunk
          }
        }
      }
    } catch (err) {
      updateAssistant((m) => ({
        ...m,
        content:
          err instanceof Error
            ? `请求异常：${err.message}`
            : "网络异常，请稍后重试。",
      }));
    } finally {
      updateAssistant((m) => ({ ...m, streaming: false }));
      setRunning(false);
    }
  };

  return (
    <AnimatePresence>
      {copilotOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCopilotOpen(false)}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[3px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[490px] bg-[#110f16]/96 backdrop-blur-2xl border-l border-white/12 shadow-[-20px_0_60px_rgba(0,0,0,0.65)] flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <DuotoneIcon icon={Sparkles} tone="champagne" size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-white">
                      FlowStage AI 领航官
                    </h2>
                    <span className="rounded-full bg-white/[0.06] border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#e8d5ce]">
                      Ctrl+J
                    </span>
                  </div>
                  <p className="text-[11px] text-fg-muted truncate">
                    自主调度站内工具链 · 个人知识库检索 · 流式执行
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    title="清空对话"
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-fg-secondary hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCopilotOpen(false)}
                  aria-label="关闭 AI 领航官"
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-fg-secondary hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live Context & Privacy Status Strip */}
            <div className="px-5 py-2.5 border-b border-white/[0.06] bg-white/[0.02] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
              <div className="flex items-center gap-2 text-fg-secondary">
                <BookOpen className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>个人知识库 {ragDocs.length} 份文档已挂载</span>
              </div>

              <button
                type="button"
                onClick={() => setPiiGuardOn((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 border cursor-pointer transition-colors ${
                  piiGuardOn
                    ? "bg-emerald-400/12 border-emerald-400/30 text-emerald-300"
                    : "bg-white/[0.05] border-white/10 text-fg-muted"
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                <span>{piiGuardOn ? "隐私脱敏已开启" : "隐私脱敏已关闭"}</span>
              </button>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-4 pt-3">
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-2">
                    <div className="text-xs font-semibold text-white">
                      直接说一句目标，我来自动调用站内工具完成
                    </div>
                    <p className="text-xs text-fg-secondary leading-relaxed">
                      我可以读取你当前启用的主简历（{resume.name}）、横向对比岗位池、检索个人项目知识库、体检答辩 PPT，并生成一键落地的修改动作。
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-medium text-fg-muted">
                      <span>快捷实战指令</span>
                      <span className="text-[#e8d5ce]/85">
                        {WORKFLOW_TRACK_MAP[workflowTrack].label}赛道
                      </span>
                    </div>
                    {(TRACK_QUICK_MISSIONS[workflowTrack] || TRACK_QUICK_MISSIONS.career).map((mission) => (
                      <button
                        key={mission}
                        type="button"
                        onClick={() => void handleSend(mission)}
                        className="w-full text-left rounded-2xl bg-white/[0.035] hover:bg-white/[0.08] border border-white/[0.08] hover:border-[#e8d5ce]/35 px-3.5 py-2.5 text-xs text-white/90 transition-all cursor-pointer flex items-center justify-between gap-2"
                      >
                        <span>{mission}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.role === "user") {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[88%] rounded-2xl rounded-tr-md bg-[#e8d5ce]/15 border border-[#e8d5ce]/30 px-3.5 py-2.5 text-xs text-white leading-relaxed">
                          {msg.content}
                        </div>
                      </div>
                    );
                  }

                  const isCollapsed = Boolean(collapsedTools[msg.id]);
                  return (
                    <div key={msg.id} className="space-y-2.5">
                      {/* Thinking Steps & Tool Execution Accordion */}
                      {((msg.tools && msg.tools.length > 0) ||
                        (msg.steps && msg.steps.length > 0)) && (
                        <div className="rounded-2xl bg-black/35 border border-white/[0.08] p-3 space-y-2">
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedTools((prev) => ({
                                ...prev,
                                [msg.id]: !prev[msg.id],
                              }))
                            }
                            className="w-full flex items-center justify-between text-[11px] text-[#e8d5ce] cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              {msg.streaming ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Wrench className="w-3 h-3" />
                              )}
                              <span>
                                已执行 {msg.tools?.length ?? 0} 项 MCP 工具
                                {msg.redactedCount && msg.redactedCount > 0
                                  ? ` · 脱敏 ${msg.redactedCount} 处隐私`
                                  : ""}
                                {msg.injectionBlockedCount && msg.injectionBlockedCount > 0
                                  ? ` · 拦截 ${msg.injectionBlockedCount} 处越权注入`
                                  : ""}
                              </span>
                            </span>
                            {isCollapsed ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronUp className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {!isCollapsed && (
                            <div className="space-y-1.5 pt-1 border-t border-white/[0.06]">
                              {msg.tools?.map((t, idx) => (
                                <div
                                  key={`${t.tool}-${idx}`}
                                  className="rounded-xl bg-white/[0.03] px-2.5 py-2 text-[11px] space-y-1"
                                >
                                  <div className="flex items-center gap-1.5 text-white/95 font-medium">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                                    <span>{t.label}</span>
                                  </div>
                                  <div className="text-fg-secondary leading-relaxed">
                                    {t.summary}
                                  </div>
                                  {t.citations && t.citations.length > 0 && (
                                    <div className="flex flex-wrap gap-1 pt-0.5">
                                      {t.citations.map((cit) => {
                                        const urlMatch = cit.match(/\((https?:\/\/[^\s)]+)\)/);
                                        if (urlMatch) {
                                          const href = urlMatch[1];
                                          const label = cit.replace(urlMatch[0], "").trim() || href;
                                          return (
                                            <a
                                              key={cit}
                                              href={href}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-0.5 rounded bg-[#e8d5ce]/12 hover:bg-[#e8d5ce]/22 px-1.5 py-0.5 font-mono text-[10px] text-[#e8d5ce] underline decoration-[#e8d5ce]/40 underline-offset-2 transition-colors"
                                            >
                                              <span>{label}</span>
                                              <ArrowUpRight className="w-2.5 h-2.5 shrink-0" />
                                            </a>
                                          );
                                        }
                                        return (
                                          <span
                                            key={cit}
                                            className="rounded bg-[#e8d5ce]/12 px-1.5 py-0.5 font-mono text-[10px] text-[#e8d5ce]"
                                          >
                                            {cit}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Live AI Reasoning / Thinking Stream Accordion */}
                      {msg.thinking && msg.thinking.trim().length > 0 && (
                        <ThinkingAccordion
                          title="AI 实时推理与决策链"
                          isThinking={Boolean(msg.streaming && !msg.content)}
                          durationText={msg.streaming ? "流式推理中" : "已完成"}
                          steps={msg.thinking
                            .split(/\n+/)
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .slice(0, 6)}
                        />
                      )}

                      {/* Streaming Markdown Content */}
                      <div className="rounded-2xl rounded-tl-md bg-white/[0.045] border border-white/[0.09] px-4 py-3 text-xs leading-relaxed text-white/92 space-y-2">
                        {msg.sourceLabel && (
                          <div className="flex items-center gap-1.5">
                            <span
                              className={
                                msg.sourceMode === "online_llm"
                                  ? "inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-medium text-emerald-300"
                                  : msg.sourceMode === "site_data"
                                  ? "inline-flex items-center rounded-full bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 text-[10px] font-medium text-sky-200"
                                  : "inline-flex items-center rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-medium text-amber-200"
                              }
                            >
                              {msg.sourceLabel}
                            </span>
                          </div>
                        )}
                        <div className="space-y-1.5 break-words">
                          {msg.content ? (
                            renderCopilotMarkdown(msg.content, (href) => {
                              setCopilotOpen(false);
                              router.push(href);
                            })
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-fg-muted">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#e8d5ce]" />
                              <span>正在流式组织实战建议...</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Executable One-Click Action Buttons */}
                      {!msg.streaming && msg.actions && msg.actions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.actions.map((act) => (
                            <button
                              key={act.id}
                              type="button"
                              onClick={() => handleRunAction(act)}
                              className="inline-flex items-center gap-1 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              <span>{act.label}</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* P1-1: 受控技能写入核对单与撤销条 */}
            {(pendingSkillPatch || lastSkillsSnapshot) && (
              <div className="px-4 py-3 border-t border-white/[0.08] bg-[#141416] space-y-2.5 shrink-0">
                {pendingSkillPatch && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#e8d5ce]">
                        受控写入核对单（不自动覆盖简历）
                      </span>
                      <button
                        type="button"
                        onClick={() => setPendingSkillPatch(null)}
                        className="text-[11px] text-fg-muted hover:text-white cursor-pointer"
                      >
                        取消
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {pendingSkillPatch.skills.map((skill) => {
                        const checked = pendingSkillPatch.selected.includes(skill);
                        const hasEv = pendingSkillPatch.evidenceHits[skill];
                        const inJd = pendingSkillPatch.jdHits[skill];
                        return (
                          <label
                            key={skill}
                            className="flex items-start gap-2 rounded-xl bg-white/[0.04] border border-white/10 px-2.5 py-1.5 text-[11px] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setPendingSkillPatch((prev) => {
                                  if (!prev) return null;
                                  const next = prev.selected.includes(skill)
                                    ? prev.selected.filter((x) => x !== skill)
                                    : [...prev.selected, skill];
                                  return { ...prev, selected: next };
                                })
                              }
                              className="mt-0.5 accent-[#e8d5ce]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-white">{skill}</span>
                                <span
                                  className={
                                    inJd
                                      ? "rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-200"
                                      : "rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/60"
                                  }
                                >
                                  {inJd ? "JD 明确要求" : "关联延伸词"}
                                </span>
                                <span
                                  className={
                                    hasEv
                                      ? "rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300"
                                      : "rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200"
                                  }
                                >
                                  {hasEv ? "简历已有依据" : "简历暂无证据（勾选前请确认真实掌握）"}
                                </span>
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmSkillPatch}
                        disabled={pendingSkillPatch.selected.length === 0}
                        className="rounded-full bg-white text-black hover:bg-[#e8d5ce] disabled:opacity-40 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        确认写入已选（{pendingSkillPatch.selected.length}）
                      </button>
                    </div>
                  </div>
                )}

                {lastSkillsSnapshot && !pendingSkillPatch && (
                  <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-400/25 px-3 py-2 text-[11px]">
                    <span className="text-emerald-200">已受控更新简历技能栏</span>
                    <button
                      type="button"
                      onClick={handleUndoSkillPatch}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>撤销本次写入</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Composer */}
            <div className="p-4 border-t border-white/[0.08] bg-black/35 shrink-0">
              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder="输入你的备战目标（Enter 发送，Shift+Enter 换行）..."
                  className="flex-1 resize-none rounded-2xl bg-white/[0.05] border border-white/12 focus:border-[#e8d5ce]/50 px-3.5 py-2.5 text-xs text-white placeholder:text-fg-muted outline-none"
                />
                <button
                  type="button"
                  disabled={running || !input.trim()}
                  onClick={() => void handleSend()}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white hover:bg-[#e8d5ce] text-black disabled:opacity-40 transition-colors cursor-pointer"
                  aria-label="发送指令"
                >
                  {running ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
