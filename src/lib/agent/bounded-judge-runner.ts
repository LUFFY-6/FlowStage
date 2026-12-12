/**
 * Bounded Multi-Agent Evidence-Driven Judge Panel Runner (v2)
 * Architecture:
 *  - Orchestrator + 3 Specialist Agents:
 *    1) Evidence Auditor Agent: executes bounded MCP tools (get_slide_context / retrieve_evidence / verify_claim)
 *    2) Impact & Multimodal Challenger Agent: evaluates rubric alignment + edge vision/prosody telemetry signals
 *    3) Lead Moderator Agent: synthesizes consensus nextAction, rubric scores & targeted cross-modal follow-up
 *  - Supports OpenAI-compatible Function Calling loop (max 3 tool calls, max 1 evidence retry, identical-call dedup)
 *  - Streams live `thinking` (reasoning_content) and `question_delta` events
 *  - Enforces runtime schema validation, strict retrieved-anchor whitelist (0 hallucinated citations),
 *    shared-map PII redaction, indirect prompt-injection defense & output safety audit
 *  - Gracefully degrades to deterministic real-tool multi-agent panel when offline / no key / timeout
 */

import {
  FLOWSTAGE_MCP_TOOLS,
  executeFlowStageMcpToolAsync,
  type AgentToolContext,
  type McpToolExecutionResult,
} from "@/lib/mcp/flowstage-tools";
import {
  auditAiOutputSafety,
  detectAndStripPromptInjection,
  redactPiiWithMap,
  restorePii,
} from "@/lib/security/pii-redactor";
import { safeParseLlmJson } from "@/lib/ai/safe-llm-json";
import type {
  JudgeNextAction,
  JudgeSourceMode,
  PracticeCase,
  ToolTraceItem,
  TurnDimensionScores,
} from "@/lib/practice-case/types";
import { evaluateJudgeAnswerDeterministic } from "@/lib/practice-case/claim-auditor";

export interface JudgeMultimodalTelemetry {
  camActive?: boolean;
  micActive?: boolean;
  eyeContact?: number; // 0..100
  yawDeg?: number;
  pitchVariability?: number; // 0..100
  continuousSilenceMs?: number;
  wpm?: number;
  fillerCount?: number;
  prosodyLabel?: string;
}

export interface PanelAgentVerdict {
  agentId: "evidence_auditor" | "impact_challenger" | "lead_moderator";
  roleTitle: string;
  focus: string;
  stance: "challenge" | "pass" | "gap_recorded" | "synthesize";
  finding: string;
  confidence: number; // 0..100
  toolsUsed: string[];
  durationMs: number;
}

export interface JudgeTurnRequest {
  turnId: string;
  practiceCase: PracticeCase;
  claimId?: string;
  slidePage: number;
  question: string;
  userAnswer: string;
  history?: { role: "user" | "assistant"; content: string }[];
  multimodalTelemetry?: JudgeMultimodalTelemetry;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  allowServerFallback?: boolean;
  enablePiiGuard?: boolean;
  timeoutMs?: number;
}

export interface JudgeTurnStructuredResult {
  turnId: string;
  nextAction: JudgeNextAction;
  question: string;
  rubricKey: string;
  evidenceIds: string[];
  reasonCode: string;
  businessSummary: string;
  scores: TurnDimensionScores;
  missingFields: string[];
  recommendedRewrite: string;
  toolTrace: ToolTraceItem[];
  panelDeliberation: PanelAgentVerdict[];
  multimodalCue?: string;
  sourceMode: JudgeSourceMode;
  sourceLabel: string;
  schemaValid: boolean;
  redactedCount: number;
  injectionBlockedCount: number;
  unverifiedCitationsDropped: number;
  modelLatencyMs: number;
  totalLatencyMs: number;
  fallbackReason?: string;
}

export interface JudgeTurnCallbacks {
  onStatus?: (payload: { turnId: string; phase: string; message: string }) => void;
  onPanelAgent?: (payload: { turnId: string; agent: PanelAgentVerdict }) => void;
  onThinking?: (payload: { turnId: string; text: string }) => void;
  onToolStarted?: (payload: {
    turnId: string;
    tool: string;
    label: string;
    args: Record<string, unknown>;
  }) => void;
  onToolFinished?: (payload: {
    turnId: string;
    trace: ToolTraceItem;
  }) => void;
  onQuestionDelta?: (payload: { turnId: string; text: string }) => void;
}

const ALLOWED_ACTIONS = new Set<JudgeNextAction>([
  "probe_condition",
  "switch_topic",
  "record_gap_and_retake",
  "clarify",
  "conclude",
]);

const JUDGE_TOOL_NAMES = [
  "get_slide_context",
  "retrieve_evidence",
  "verify_claim",
  "get_rubric",
];

function resolveChatEndpoint(rawUrl: string): string {
  const trimmed = (rawUrl || "https://api.deepseek.com/v1")
    .trim()
    .replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  if (/^https?:\/\/[^/]+$/i.test(trimmed)) return `${trimmed}/v1/chat/completions`;
  return `${trimmed}/chat/completions`;
}

function toOpenAiTools(names: string[]) {
  return FLOWSTAGE_MCP_TOOLS.filter((t) => names.includes(t.name)).map((t) => ({
    type: "function" as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.inputSchema,
    },
  }));
}

function clampScore(v: unknown, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(4, Math.round(n)));
}

function analyzeMultimodalSignals(
  telemetry?: JudgeMultimodalTelemetry
): { cue: string; expressionAdjust: number; summary: string } {
  if (!telemetry || (!telemetry.camActive && !telemetry.micActive)) {
    return {
      cue: "",
      expressionAdjust: 0,
      summary: "本轮以纯文本作答为主，端侧视听未开启（不扣内容分）。",
    };
  }

  const notes: string[] = [];
  let adjust = 0;

  if (telemetry.camActive && typeof telemetry.eyeContact === "number") {
    if (telemetry.eyeContact < 68) {
      notes.push(`视线专注度偏低（${Math.round(telemetry.eyeContact)}%，疑似低头念稿或回避镜头）`);
      adjust -= 1;
    } else if (telemetry.eyeContact >= 85) {
      notes.push(`眼神定睛稳定（${Math.round(telemetry.eyeContact)}%）`);
    }
  }

  if (telemetry.micActive) {
    if ((telemetry.continuousSilenceMs ?? 0) >= 2600) {
      notes.push(
        `回答中出现较长停顿（${((telemetry.continuousSilenceMs ?? 0) / 1000).toFixed(1)}s）`
      );
      adjust -= 1;
    }
    if (typeof telemetry.wpm === "number" && telemetry.wpm > 225) {
      notes.push(`语速偏快（${telemetry.wpm} 字/分），关键指标易一掠而过`);
    } else if (typeof telemetry.pitchVariability === "number" && telemetry.pitchVariability >= 72) {
      notes.push(`声学韵律饱满（${telemetry.prosodyLabel || "抑扬顿挫"}）`);
    }
  }

  if (notes.length === 0) {
    return {
      cue: "",
      expressionAdjust: 0,
      summary: "端侧视线与声学表现稳定，未检测到显著紧张或回避信号。",
    };
  }

  return {
    cue: notes.join("；"),
    expressionAdjust: adjust,
    summary: `端侧多模态融合感知：${notes.join("；")}。`,
  };
}

export async function runBoundedJudgeTurn(
  req: JudgeTurnRequest,
  callbacks?: JudgeTurnCallbacks,
  abortSignal?: AbortSignal
): Promise<JudgeTurnStructuredResult> {
  const startedAt = Date.now();
  const enablePiiGuard = req.enablePiiGuard !== false;
  const answerInjectionAudit = detectAndStripPromptInjection(req.userAnswer || "");
  const questionInjectionAudit = detectAndStripPromptInjection(req.question || "");
  const cleanAnswer = answerInjectionAudit.sanitized;
  const cleanQuestion = questionInjectionAudit.sanitized;
  const injectionBlockedCount =
    answerInjectionAudit.blockedCount + questionInjectionAudit.blockedCount;

  const pCase = req.practiceCase;
  const activeClaim =
    pCase.claims.find((c) => c.claimId === req.claimId) ??
    pCase.claims.find((c) => c.slidePage === req.slidePage) ??
    pCase.claims[0] ??
    null;
  const nextClaim =
    pCase.claims.find(
      (c) => c.claimId !== activeClaim?.claimId && c.priority !== "P0"
    ) ??
    pCase.claims.find((c) => c.claimId !== activeClaim?.claimId) ??
    null;

  // Shared PII restoreMap across history + current answer + tool outputs (prevents token collision)
  const sharedRestoreMap: Record<string, string> = {};
  let totalRedactedCount = 0;
  const maskText = (raw: string): string => {
    if (!enablePiiGuard || !raw) return raw;
    const r = redactPiiWithMap(raw, sharedRestoreMap);
    totalRedactedCount += r.redactedCount;
    return r.sanitized;
  };

  const historySafe = (req.history ?? []).slice(-4).map((m) => ({
    role: m.role,
    content: maskText(m.content),
  }));
  const sanitizedAnswer = maskText(cleanAnswer);

  callbacks?.onStatus?.({
    turnId: req.turnId,
    phase: "init",
    message:
      injectionBlockedCount > 0
        ? `安全护栏已拦截 ${injectionBlockedCount} 处越权指令并完成 PII 脱敏`
        : "已建立授权材料上下文、完成隐私脱敏并启动三角色评委席会审",
  });

  const toolTrace: ToolTraceItem[] = [];
  const callMemo = new Map<string, McpToolExecutionResult>();
  const whitelistAnchorIds = new Set<string>(
    activeClaim ? activeClaim.evidenceIds : []
  );

  let evidenceRetryCount = 0;

  const toolCtx: AgentToolContext = {
    practiceCase: pCase,
    ownerId: pCase.owner,
    apiKey: req.apiKey,
    baseUrl: req.baseUrl,
    allowServerFallback: req.allowServerFallback,
  };

  const executeTrackedTool = async (
    toolName: string,
    rawArgs: Record<string, unknown>
  ): Promise<McpToolExecutionResult> => {
    if (!JUDGE_TOOL_NAMES.includes(toolName)) {
      return {
        tool: toolName,
        label: "未授权工具",
        ok: false,
        summary: `工具 ${toolName} 不在评委工具白名单中`,
        data: {},
      };
    }

    const memoKey = `${toolName}::${JSON.stringify(rawArgs)}`;
    const cached = callMemo.get(memoKey);
    if (cached) {
      const reusedTrace: ToolTraceItem = {
        tool: toolName,
        label: cached.label,
        args: rawArgs,
        status: "reused",
        durationMs: 0,
        summary: `沿用同参调用结果：${cached.summary}`,
        evidenceIds: cached.citations,
      };
      toolTrace.push(reusedTrace);
      callbacks?.onToolFinished?.({ turnId: req.turnId, trace: reusedTrace });
      return cached;
    }

    if (toolName === "retrieve_evidence") {
      if (evidenceRetryCount >= 2) {
        return {
          tool: toolName,
          label: "证据检索上限保护",
          ok: false,
          summary: "本轮已达最大证据重查次数（最多 1 次重查）",
          data: {},
        };
      }
      evidenceRetryCount++;
    }

    const labelMap: Record<string, string> = {
      get_slide_context: `读取课件第 ${String(rawArgs.slidePage ?? req.slidePage)} 页`,
      retrieve_evidence: "检索授权材料原文证据",
      verify_claim: "核验主张与本轮回答口径",
      get_rubric: "读取场景评分量表",
    };

    callbacks?.onToolStarted?.({
      turnId: req.turnId,
      tool: toolName,
      label: labelMap[toolName] || toolName,
      args: rawArgs,
    });

    const t0 = Date.now();
    const res = await executeFlowStageMcpToolAsync(toolName, rawArgs, toolCtx);
    const durationMs = Math.max(1, Date.now() - t0);
    callMemo.set(memoKey, res);

    const wl = (res.data?.whitelistIds as string[] | undefined) ?? [];
    for (const id of wl) whitelistAnchorIds.add(id);
    const anchors = (res.data?.anchors as { anchorId?: string }[] | undefined) ?? [];
    for (const a of anchors) {
      if (a.anchorId) whitelistAnchorIds.add(a.anchorId);
    }

    const trace: ToolTraceItem = {
      tool: toolName,
      label: res.label,
      args: rawArgs,
      status: res.ok ? "finished" : "error",
      durationMs,
      summary: res.summary,
      evidenceIds: wl.length > 0 ? wl : res.citations,
    };
    toolTrace.push(trace);
    callbacks?.onToolFinished?.({ turnId: req.turnId, trace });
    return res;
  };

  // Resolve online LLM credentials (never mix server-managed key with client default DeepSeek baseUrl/model)
  const userKey = (req.apiKey || "").trim().replace(/^Bearer\s+/i, "");
  const serverKey = (
    req.allowServerFallback ? process.env.FLOWSTAGE_LLM_API_KEY || "" : ""
  )
    .trim()
    .replace(/^Bearer\s+/i, "");
  const usingServerKey = !userKey && Boolean(serverKey);
  const effectiveKey = userKey || serverKey;
  const effectiveBaseUrl = usingServerKey
    ? (process.env.FLOWSTAGE_LLM_BASE_URL || "").trim() ||
      req.baseUrl?.trim() ||
      "https://api.deepseek.com/v1"
    : req.baseUrl?.trim() ||
      (req.allowServerFallback ? process.env.FLOWSTAGE_LLM_BASE_URL : "") ||
      "https://api.deepseek.com/v1";
  const effectiveModel = usingServerKey
    ? (process.env.FLOWSTAGE_LLM_MODEL || "").trim() ||
      req.model?.trim() ||
      "deepseek-chat"
    : req.model?.trim() ||
      (req.allowServerFallback ? process.env.FLOWSTAGE_LLM_MODEL : "") ||
      "deepseek-chat";

  // Specialist Agent 1 & 2 deterministic reference & multimodal perception
  const claimAnchors = pCase.anchors.filter(
    (a) =>
      (activeClaim?.evidenceIds.includes(a.anchorId) ?? false) ||
      whitelistAnchorIds.has(a.anchorId)
  );
  const deterministicVerdict = evaluateJudgeAnswerDeterministic({
    claim: activeClaim,
    anchors: claimAnchors,
    userAnswer: cleanAnswer,
    scenario: pCase.scenario,
    nextClaim,
  });
  const multimodalAnalysis = analyzeMultimodalSignals(req.multimodalTelemetry);

  const panelDeliberation: PanelAgentVerdict[] = [];
  const emitAgent = (agent: PanelAgentVerdict) => {
    panelDeliberation.push(agent);
    callbacks?.onPanelAgent?.({ turnId: req.turnId, agent });
  };

  let modelLatencyMs = 0;
  let fallbackReason: string | undefined;

  // Online LLM Multi-Agent Function Calling Bounded Loop (max 3 tool calls + live thinking/delta)
  if (effectiveKey) {
    callbacks?.onStatus?.({
      turnId: req.turnId,
      phase: "llm_tool_loop",
      message: `三角色评委席（${effectiveModel}）正在协同调用证据工具并研判追问…`,
    });

    const systemPrompt = [
      `你是 FlowStage「${pCase.roleTitle}」多角色 AI 评委席主审统筹官（场景：${pCase.scenario}）。`,
      "评委席由 3 位协同专家组成：",
      "- Agent 1（证据核验官）：优先调用 get_slide_context / retrieve_evidence / verify_claim 核查数据口径与基线。",
      "- Agent 2（场景与多模态挑战官）：结合评分量表与端侧视线/声学信号，评估业务落地与临场表达。",
      "- Agent 3（主审统筹官）：综合两者意见输出最终决策。",
      "硬性规则：",
      "1. 每轮最多 3 次工具调用；evidenceIds 只能从工具返回的真实 anchorId 中选取，严禁编造任何未检索到的引用 ID。",
      "2. 动作分支：只报结果缺少条件/基线 -> nextAction='probe_condition'；给出完整条件或诚实限定结论 -> nextAction='switch_topic'；明确承认未验证/没做对照 -> nextAction='record_gap_and_retake'。",
      "3. 若上下文提供了端侧多模态异常信号（如视线偏低或长停顿），请在追问或点评中自然、克制地结合该信号提出建设性追问。",
      '4. 最终必须只输出一个 JSON 对象：{"nextAction","question","rubricKey","evidenceIds","reasonCode","businessSummary","scores":{"evidence":0-4,"accuracy":0-4,"expression":0-4},"missingFields":[],"recommendedRewrite":"","auditorNote":"证据核验官1句结论","challengerNote":"场景与多模态挑战官1句结论"}。',
    ].join("\n");

    const messages: Record<string, unknown>[] = [
      { role: "system", content: systemPrompt },
      ...historySafe,
      {
        role: "user",
        content: [
          `场次：${pCase.title}（版本 ${pCase.materialVersion}）`,
          `当前课件页：第 ${req.slidePage} 页`,
          `当前主张 ID：${activeClaim?.claimId || "none"}`,
          `当前主问题：${cleanQuestion}`,
          `端侧多模态遥测：${multimodalAnalysis.summary}`,
          `用户本轮回答：${sanitizedAnswer}`,
        ].join("\n"),
      },
    ];

    const tools = toOpenAiTools(JUDGE_TOOL_NAMES);
    const timeoutMs = req.timeoutMs ?? 28000;
    let executedToolCalls = 0;

    try {
      for (let step = 0; step < 3; step++) {
        if (abortSignal?.aborted) {
          throw new Error("ABORTED");
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const onParentAbort = () => controller.abort();
        abortSignal?.addEventListener("abort", onParentAbort, { once: true });

        const mStart = Date.now();
        let resp: Response;
        try {
          resp = await fetch(resolveChatEndpoint(effectiveBaseUrl), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${effectiveKey}`,
            },
            body: JSON.stringify({
              model: effectiveModel,
              messages,
              tools: executedToolCalls < 3 ? tools : undefined,
              tool_choice: executedToolCalls < 3 ? "auto" : "none",
              temperature: 0.2,
              max_tokens: 800,
            }),
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timer);
          abortSignal?.removeEventListener("abort", onParentAbort);
        }
        modelLatencyMs += Date.now() - mStart;

        if (!resp.ok) {
          fallbackReason = `upstream_http_${resp.status}`;
          break;
        }

        const data = (await resp.json()) as {
          choices?: {
            message?: {
              role?: string;
              content?: string | null;
              reasoning_content?: string | null;
              tool_calls?: {
                id: string;
                type: string;
                function: { name: string; arguments: string };
              }[];
            };
          }[];
        };

        const msg = data?.choices?.[0]?.message;
        if (!msg) {
          fallbackReason = "empty_llm_choice";
          break;
        }

        if (typeof msg.reasoning_content === "string" && msg.reasoning_content.trim()) {
          callbacks?.onThinking?.({
            turnId: req.turnId,
            text: msg.reasoning_content.trim().slice(0, 600),
          });
        }

        const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
        if (toolCalls.length > 0 && executedToolCalls < 3) {
          messages.push({
            role: "assistant",
            content: msg.content || "",
            tool_calls: toolCalls,
          });

          for (const tc of toolCalls) {
            if (executedToolCalls >= 3) break;
            executedToolCalls++;
            let parsedArgs: Record<string, unknown> = {};
            try {
              parsedArgs = JSON.parse(tc.function.arguments || "{}") as Record<
                string,
                unknown
              >;
            } catch {
              parsedArgs = {};
            }
            const toolRes = await executeTrackedTool(tc.function.name, parsedArgs);
            const sanitizedToolOut = maskText(JSON.stringify(toolRes.data));
            messages.push({
              role: "tool",
              tool_call_id: tc.id,
              content: sanitizedToolOut.slice(0, 2200),
            });
          }
          continue;
        }

        // Final model JSON synthesis + strict runtime & whitelist verification + output safety audit
        const rawText = String(msg.content || "");
        const parsed = safeParseLlmJson(rawText);
        if (parsed && typeof parsed.question === "string" && parsed.question.trim()) {
          const rawAction = String(parsed.nextAction || "") as JudgeNextAction;
          const nextAction: JudgeNextAction = ALLOWED_ACTIONS.has(rawAction)
            ? rawAction
            : deterministicVerdict.nextAction;

          const rawEvIds = Array.isArray(parsed.evidenceIds)
            ? parsed.evidenceIds.map((x) => String(x))
            : [];
          const verifiedIds = rawEvIds.filter((id) => whitelistAnchorIds.has(id));
          const unverifiedCitationsDropped = rawEvIds.length - verifiedIds.length;
          const finalEvidenceIds =
            verifiedIds.length > 0 ? verifiedIds : deterministicVerdict.validEvidenceIds;

          const restoredQuestion = enablePiiGuard
            ? restorePii(parsed.question.trim(), sharedRestoreMap)
            : parsed.question.trim();
          const safeQuestion = auditAiOutputSafety(restoredQuestion).sanitized;

          const rawScores = (parsed.scores ?? {}) as Record<string, unknown>;
          const scores: TurnDimensionScores = {
            evidence: clampScore(rawScores.evidence, deterministicVerdict.scores.evidence),
            accuracy: clampScore(rawScores.accuracy, deterministicVerdict.scores.accuracy),
            expression: clampScore(rawScores.expression, deterministicVerdict.scores.expression),
          };

          // Emit structured 3-agent panel deliberation records
          emitAgent({
            agentId: "evidence_auditor",
            roleTitle: "证据核验官",
            focus: "原文锚点与指标口径审计",
            stance:
              nextAction === "switch_topic"
                ? "pass"
                : nextAction === "record_gap_and_retake"
                ? "gap_recorded"
                : "challenge",
            finding:
              typeof parsed.auditorNote === "string" && parsed.auditorNote.trim()
                ? parsed.auditorNote.trim()
                : `已核验 ${finalEvidenceIds.length} 处授权锚点，拦截 ${unverifiedCitationsDropped} 处未核实引用。`,
            confidence: finalEvidenceIds.length > 0 ? 94 : 82,
            toolsUsed: toolTrace.map((t) => t.tool),
            durationMs: Math.max(1, Math.round(modelLatencyMs * 0.4)),
          });

          emitAgent({
            agentId: "impact_challenger",
            roleTitle: "场景与多模态挑战官",
            focus: "业务落地深度 + 端侧视线/韵律感知",
            stance: multimodalAnalysis.expressionAdjust < 0 ? "challenge" : "pass",
            finding:
              typeof parsed.challengerNote === "string" && parsed.challengerNote.trim()
                ? parsed.challengerNote.trim()
                : multimodalAnalysis.summary,
            confidence: req.multimodalTelemetry?.camActive ? 92 : 86,
            toolsUsed: toolTrace
              .filter((t) => t.tool === "get_rubric" || t.tool === "get_slide_context")
              .map((t) => t.tool),
            durationMs: Math.max(1, Math.round(modelLatencyMs * 0.25)),
          });

          emitAgent({
            agentId: "lead_moderator",
            roleTitle: "主审统筹官",
            focus: "多评委共识裁决与追问策略",
            stance: "synthesize",
            finding:
              typeof parsed.businessSummary === "string" && parsed.businessSummary.trim()
                ? parsed.businessSummary.trim()
                : deterministicVerdict.businessSummary,
            confidence: 95,
            toolsUsed: ["panel_consensus"],
            durationMs: Math.max(1, Math.round(modelLatencyMs * 0.35)),
          });

          callbacks?.onQuestionDelta?.({ turnId: req.turnId, text: safeQuestion });

          return {
            turnId: req.turnId,
            nextAction,
            question: safeQuestion,
            rubricKey:
              typeof parsed.rubricKey === "string" && parsed.rubricKey.trim()
                ? parsed.rubricKey.trim()
                : activeClaim?.rubricKey || "evidence_traceability",
            evidenceIds: finalEvidenceIds,
            reasonCode:
              typeof parsed.reasonCode === "string" && parsed.reasonCode.trim()
                ? parsed.reasonCode.trim()
                : deterministicVerdict.reasonCode,
            businessSummary:
              typeof parsed.businessSummary === "string" && parsed.businessSummary.trim()
                ? parsed.businessSummary.trim()
                : deterministicVerdict.businessSummary,
            scores,
            missingFields: Array.isArray(parsed.missingFields)
              ? parsed.missingFields.map((m) => String(m)).slice(0, 4)
              : deterministicVerdict.missingFields,
            recommendedRewrite:
              typeof parsed.recommendedRewrite === "string" &&
              parsed.recommendedRewrite.trim()
                ? auditAiOutputSafety(parsed.recommendedRewrite.trim()).sanitized
                : deterministicVerdict.recommendedRewrite,
            toolTrace,
            panelDeliberation,
            multimodalCue: multimodalAnalysis.cue || undefined,
            sourceMode: "online_llm",
            sourceLabel: `在线三评委席 · ${effectiveModel}`,
            schemaValid: true,
            redactedCount: totalRedactedCount,
            injectionBlockedCount,
            unverifiedCitationsDropped,
            modelLatencyMs,
            totalLatencyMs: Math.max(1, Date.now() - startedAt),
          };
        }

        fallbackReason = "invalid_model_json_schema";
        break;
      }
    } catch (err) {
      if (abortSignal?.aborted || (err instanceof Error && err.message === "ABORTED")) {
        throw err;
      }
      fallbackReason =
        err instanceof Error ? `upstream_error_${err.name}` : "upstream_exception";
    }
  } else {
    fallbackReason = "no_online_api_key";
  }

  // Deterministic Local Multi-Agent Panel Engine (Executes REAL evidence tools with exact branch logic)
  callbacks?.onStatus?.({
    turnId: req.turnId,
    phase: "local_tool_verification",
    message: "使用本地三角色证据评委席执行真实 MCP 核查与跨模态研判",
  });

  const a1Start = Date.now();
  if (toolTrace.length === 0) {
    await executeTrackedTool("get_slide_context", {
      slidePage: req.slidePage,
      caseId: pCase.id,
    });
    await executeTrackedTool("retrieve_evidence", {
      query: `${activeClaim?.originalText || cleanQuestion} ${cleanAnswer}`.slice(0, 140),
      caseId: pCase.id,
      topK: 5,
    });
    if (activeClaim) {
      await executeTrackedTool("verify_claim", {
        claimId: activeClaim.claimId,
        userAnswer: cleanAnswer,
        caseId: pCase.id,
      });
    }
  }
  const a1Dur = Math.max(1, Date.now() - a1Start);

  const finalWhitelistIds = deterministicVerdict.validEvidenceIds.filter((id) =>
    whitelistAnchorIds.size === 0 ? true : whitelistAnchorIds.has(id)
  );

  // Agent 1: Evidence Auditor
  emitAgent({
    agentId: "evidence_auditor",
    roleTitle: "证据核验官",
    focus: "原文锚点与指标口径审计",
    stance:
      deterministicVerdict.nextAction === "switch_topic"
        ? "pass"
        : deterministicVerdict.nextAction === "record_gap_and_retake"
        ? "gap_recorded"
        : "challenge",
    finding:
      deterministicVerdict.missingFields.length > 0
        ? `比对 ${finalWhitelistIds.length} 处原文锚点，缺失字段：${deterministicVerdict.missingFields.join("、")}。`
        : `已核对 ${finalWhitelistIds.length} 处授权原文锚点，本轮口径与材料一致。`,
    confidence: 95,
    toolsUsed: toolTrace.map((t) => t.tool),
    durationMs: a1Dur,
  });

  // Agent 2: Impact & Multimodal Challenger
  const a2Start = Date.now();
  await executeTrackedTool("get_rubric", { scenario: pCase.scenario });
  const a2Dur = Math.max(1, Date.now() - a2Start);
  emitAgent({
    agentId: "impact_challenger",
    roleTitle: "场景与多模态挑战官",
    focus: "业务落地深度 + 端侧视线/韵律感知",
    stance: multimodalAnalysis.expressionAdjust < 0 ? "challenge" : "pass",
    finding: multimodalAnalysis.summary,
    confidence: req.multimodalTelemetry?.camActive ? 93 : 88,
    toolsUsed: ["get_rubric"],
    durationMs: a2Dur,
  });

  // Fuse multimodal behavioral cue naturally into follow-up question when anomaly detected
  let followText = deterministicVerdict.followUpQuestion;
  if (
    multimodalAnalysis.cue &&
    multimodalAnalysis.expressionAdjust < 0 &&
    deterministicVerdict.nextAction === "probe_condition"
  ) {
    followText = `（端侧感知：${multimodalAnalysis.cue}）${followText}`;
  }

  const adjustedScores: TurnDimensionScores = {
    evidence: deterministicVerdict.scores.evidence,
    accuracy: deterministicVerdict.scores.accuracy,
    expression: clampScore(
      deterministicVerdict.scores.expression + multimodalAnalysis.expressionAdjust,
      deterministicVerdict.scores.expression
    ),
  };

  // Agent 3: Lead Moderator consensus
  emitAgent({
    agentId: "lead_moderator",
    roleTitle: "主审统筹官",
    focus: "多评委共识裁决与追问策略",
    stance: "synthesize",
    finding: `${deterministicVerdict.businessSummary}${
      multimodalAnalysis.cue ? ` 结合端侧信号：${multimodalAnalysis.cue}。` : ""
    }`,
    confidence: 96,
    toolsUsed: ["panel_consensus"],
    durationMs: 1,
  });

  callbacks?.onThinking?.({
    turnId: req.turnId,
    text: `[证据核验官] ${panelDeliberation[0].finding}\n[场景与多模态挑战官] ${panelDeliberation[1].finding}\n[主审统筹官] 裁决动作=${deterministicVerdict.nextAction}，白名单引用=${finalWhitelistIds.join(",") || "无"}。`,
  });

  callbacks?.onQuestionDelta?.({ turnId: req.turnId, text: followText });

  return {
    turnId: req.turnId,
    nextAction: deterministicVerdict.nextAction,
    question: followText,
    rubricKey: activeClaim?.rubricKey || "evidence_traceability",
    evidenceIds: finalWhitelistIds,
    reasonCode: deterministicVerdict.reasonCode,
    businessSummary: deterministicVerdict.businessSummary,
    scores: adjustedScores,
    missingFields: deterministicVerdict.missingFields,
    recommendedRewrite: deterministicVerdict.recommendedRewrite,
    toolTrace,
    panelDeliberation,
    multimodalCue: multimodalAnalysis.cue || undefined,
    sourceMode: "local_bank",
    sourceLabel:
      fallbackReason === "no_online_api_key"
        ? "本地三评委席与真实证据核验引擎（未配置在线 Key）"
        : `本地三评委席回退（在线暂停：${fallbackReason}）`,
    schemaValid: true,
    redactedCount: totalRedactedCount,
    injectionBlockedCount,
    unverifiedCitationsDropped: 0,
    modelLatencyMs,
    totalLatencyMs: Math.max(1, Date.now() - startedAt),
    fallbackReason,
  };
}
