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
import { resolveManagedLlmCredentials } from "@/lib/security/managed-ai-key";
import { KAOYAN_UNIVERSITIES } from "@/data/kaoyan-university-directory";

interface AgentStreamRequest {
  prompt: string;
  history?: { role: "user" | "assistant"; content: string }[];
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  allowServerFallback?: boolean;
  enablePiiGuard?: boolean;
  context?: AgentToolContext;
}

function resolveEndpoint(rawUrl: string): string {
  const trimmed = (rawUrl || "https://api.deepseek.com/v1")
    .trim()
    .replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  if (/^https?:\/\/[^/]+$/i.test(trimmed)) return `${trimmed}/v1/chat/completions`;
  return `${trimmed}/chat/completions`;
}

function planToolsForIntent(
  prompt: string,
  ctx: AgentToolContext
): {
  tool: string;
  args: Record<string, unknown>;
}[] {
  const q = prompt.trim().toLowerCase();
  const plan: { tool: string; args: Record<string, unknown> }[] = [];

  const mentionsUniversity = KAOYAN_UNIVERSITIES.some((u) =>
    prompt.includes(u.name)
  );

  // Ordinary greeting / chitchat / explicit simple reply: do NOT trigger any tools
  if (
    /^(你好|您好|hi|hello|hey|在吗|谢谢|好的|收到|测试|请只说|只说一句|打个招呼)/.test(
      q
    ) ||
    (!mentionsUniversity &&
      q.length <= 14 &&
      !/(ppt|简历|岗位|jd|知识库|rag|报告|论文|实验|文档|面试|答辩|页码|复试线|分数线|考研|github|开源|文献|arxiv)/.test(
        q
      ))
  ) {
    return [];
  }

  if (/(github\.com\/[^\s]+|核验开源|核验仓库|代码仓库)/.test(q)) {
    const repoMatch = prompt.match(/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i);
    plan.push({
      tool: "verify_github_project_claims",
      args: { repoUrl: repoMatch ? `https://${repoMatch[0]}` : prompt },
    });
  }

  if (/(arxiv|文献|前沿论文|学术检索|综述|基线论文)/.test(q)) {
    plan.push({
      tool: "search_academic_literature",
      args: { query: prompt },
    });
  }

  if (
    mentionsUniversity ||
    /(复试线|分数线|考研|院线|国家线|近三年|近3年|近五年|择校)/.test(q)
  ) {
    plan.push({ tool: "lookup_kaoyan_scores", args: { query: prompt } });
  }

  if (/(ppt|幻灯片|答辩课件|溢字|排版|体检)/.test(q)) {
    plan.push({ tool: "evaluate_ppt_quality", args: {} });
  }
  if (/(岗位|匹配|对比|投哪个|最稳|jd|推荐岗位|锁岗|选岗)/.test(q)) {
    plan.push({
      tool: "analyze_resume_job_fit",
      args: { focus: prompt.slice(0, 60) },
    });
  }
  if (/(知识库|rag|实验|报告|论文|上传|页码|找出|检索|文档|佐证|项目亮点)/.test(q)) {
    plan.push({ tool: "retrieve_personal_knowledge", args: { query: prompt } });
  }
  if (/(简历|技能|补齐|改写|优化简历|缺口|润色)/.test(q)) {
    plan.push({
      tool: "propose_resume_upgrade",
      args: {
        targetRole: ctx.activeTargetJob?.title || ctx.resume?.targetRole || "",
      },
    });
  }
  if (/(面试|演练|上台|排练|考官|答辩策略|模拟)/.test(q)) {
    plan.push({
      tool: "configure_stage_rehearsal",
      args: { mode: /(答辩|ppt)/.test(q) ? "defense" : "interview" },
    });
  }

  return plan.slice(0, 4);
}

function buildFallbackMarkdown(
  prompt: string,
  results: McpToolExecutionResult[],
  ctx: AgentToolContext
): string {
  const trimmed = prompt.trim();

  if (results.length === 0) {
    if (/只说一句你好|说一句你好/.test(trimmed)) {
      return "你好！";
    }
    if (/^(你好|您好|hi|hello|hey|在吗)/i.test(trimmed)) {
      return "你好！我是 FlowStage 备战领航助手。你可以直接问我简历优化、岗位匹配、检索你上传的 PDF 报告、核验 GitHub 开源仓库、检索学术文献或体检答辩 PPT，我只在需要时调用对应 MCP 工具。";
    }
    return `收到你的消息：「${trimmed.slice(0, 60)}」。当前未触发站内工具（普通对话直答模式）；如需我检索个人知识库、核对人岗匹配或体检答辩 PPT，请直接说明具体任务。`;
  }

  const lines: string[] = [];
  const kaoyanRes = results.find((r) => r.tool === "lookup_kaoyan_scores");
  if (kaoyanRes && results.length === 1) {
    const formatted = String(kaoyanRes.data?.formattedMarkdown || "").trim();
    if (formatted) return formatted;
    return `${kaoyanRes.summary}\n\n如需查看全部已收录院校，可前往 [考研择校页](/kaoyan)。`;
  }

  const ragRes = results.find((r) => r.tool === "retrieve_personal_knowledge");
  if (ragRes && results.length === 1) {
    const rawHits =
      (ragRes.data?.hits as
        | {
            docTitle?: string;
            pageNumber?: number;
            content?: string;
            text?: string;
            citation?: string;
            sourceOrigin?: "user_upload" | "demo_sample";
          }[]
        | undefined) ?? [];
    const userDocsCount = (ctx.ragDocs ?? []).filter(
      (d) => d.sourceOrigin !== "demo_sample" && !d.id.includes("rag-sample-")
    ).length;
    const askingOwnUpload = /(我刚上传|我上传|我的报告|我的论文|我的实验|我的文档)/.test(
      trimmed
    );
    const userHits = rawHits.filter((h) => h.sourceOrigin !== "demo_sample");
    const effectiveHits = askingOwnUpload ? userHits : rawHits;

    if (effectiveHits.length > 0) {
      lines.push(`已在个人知识库中检索到 ${effectiveHits.length} 条相关片段：\n`);
      for (const h of effectiveHits) {
        const pageTag = h.pageNumber ? `第 ${h.pageNumber} 页` : "未标注页码";
        const demoTag =
          h.sourceOrigin === "demo_sample"
            ? "（内置演示材料，非本人上传）"
            : "（本人上传材料）";
        const bodyText = (h.content || h.text || "").slice(0, 180);
        lines.push(
          `- **${h.docTitle || "文档"} · ${pageTag}**${demoTag}：\n  > ${bodyText}`
        );
      }
    } else if (userDocsCount === 0) {
      lines.push(
        `当前**未找到**你上传报告中的实验结果：你的个人知识库中**尚未上传任何本人文档**（内置演示材料不作为你的个人实验依据）。\n\n- **缺少项**：包含可检索正文的个人 PDF / Markdown 报告\n- **建议操作**：请先前往「工作台 → 作品与个人知识库」上传你的报告，再向我提问以获取带页码的原文引用。`
      );
    } else {
      lines.push(
        `已检索你上传的 ${userDocsCount} 份文档，但**未找到**与「${trimmed.slice(0, 36)}」直接匹配的实验结果片段。\n\n- **缺少项**：与查询词匹配的可检索正文（若上传的是扫描件 PDF，需先使用视觉提取或 OCR 转文本）。\n- **建议操作**：请核对文档正文是否已成功提取，或换用报告中的具体指标/实验名称重新检索。`
      );
    }
    return lines.join("\n");
  }

  lines.push(
    `已按需完成 ${results.length} 项 MCP 工具核查（当前主简历：**${ctx.resume?.name || "当前候选人"}**）：\n`
  );

  for (const r of results) {
    lines.push(`- **${r.label}**：${r.summary}`);
    if (r.citations && r.citations.length > 0) {
      lines.push(`  - 检索溯源：${r.citations.join("、")}`);
    }
  }

  const upgradeRes = results.find((r) => r.tool === "propose_resume_upgrade");
  const skills = (upgradeRes?.data?.suggestedSkills as string[] | undefined) ?? [];
  if (skills.length > 0) {
    lines.push(
      `\n### 建议执行的受控动作\n1. 点击下方按钮打开**受控写入核对单**，仅勾选你真实掌握并有项目依据的 \`${skills.join(" / ")}\` 再写入简历（支持撤销）。\n2. 仅引用你本人上传的项目文档指标补充量化结果（切勿将内置「演示材料」中的示例数字写成个人经历）。`
    );
  }
  return lines.join("\n");
}

/**
 * True upstream OpenAI-compatible SSE streaming reader:
 * Forwards live `delta.reasoning_content` (thinking) and `delta.content` tokens in real time
 * with shared-map PII restoration and output safety sanitization.
 */
async function streamUpstreamChatResponse(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  messages: Record<string, unknown>[];
  enablePiiGuard: boolean;
  sharedRestoreMap: Record<string, string>;
  onThinkingDelta: (text: string) => void;
  onContentDelta: (text: string) => void;
  abortSignal?: AbortSignal;
}): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  const onParentAbort = () => controller.abort();
  params.abortSignal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const upstream = await fetch(params.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        stream: true,
        max_tokens: 1000,
        messages: params.messages,
      }),
      signal: controller.signal,
    });

    if (!upstream.ok || !upstream.body) return false;

    let receivedAnyDelta = false;
    const reader = upstream.body.getReader();
    const dec = new TextDecoder();
    let buf = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const parsed = JSON.parse(payload);
          const delta = parsed?.choices?.[0]?.delta;
          if (!delta) continue;

          if (
            typeof delta.reasoning_content === "string" &&
            delta.reasoning_content.length > 0
          ) {
            params.onThinkingDelta(delta.reasoning_content);
          }

          if (typeof delta.content === "string" && delta.content.length > 0) {
            receivedAnyDelta = true;
            const restored = params.enablePiiGuard
              ? restorePii(delta.content, params.sharedRestoreMap)
              : delta.content;
            const safeChunk = auditAiOutputSafety(restored).sanitized;
            params.onContentDelta(safeChunk);
          }
        } catch {
          // ignore partial SSE json chunks
        }
      }
    }

    return receivedAnyDelta;
  } finally {
    clearTimeout(timer);
    params.abortSignal?.removeEventListener("abort", onParentAbort);
  }
}

export async function POST(request: Request) {
  const body = (await request.json()) as AgentStreamRequest;
  const injectionAudit = detectAndStripPromptInjection(body.prompt || "");
  const cleanPrompt = injectionAudit.sanitized;
  const ctx = body.context || {};
  const enablePiiGuard = body.enablePiiGuard !== false;

  const resolvedCreds = resolveManagedLlmCredentials(request, {
    apiKey: body.apiKey,
    baseUrl: body.baseUrl,
    model: body.model,
    allowServerFallback: body.allowServerFallback !== false,
  });
  const effectiveKey = resolvedCreds.apiKey;
  const effectiveBaseUrl = resolvedCreds.baseUrl;
  const effectiveModel = resolvedCreds.model;
  const effectiveServerFallback = resolvedCreds.managedByServer;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // stream already closed
        }
      };

      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

      try {
        // 1. Unified Shared-Map Privacy Guard & Injection Defense
        const sharedRestoreMap: Record<string, string> = {};
        let totalRedactedCount = 0;
        const mask = (raw: string): string => {
          if (!enablePiiGuard || !raw) return raw;
          const r = redactPiiWithMap(raw, sharedRestoreMap);
          totalRedactedCount += r.redactedCount;
          return r.sanitized;
        };

        // Pre-register resume contact PII & prompt PII into the SAME restoreMap
        if (ctx.resume?.phone) mask(ctx.resume.phone);
        if (ctx.resume?.email) mask(ctx.resume.email);
        const safePromptOnly = mask(cleanPrompt);
        const sanitizedHistory = (body.history ?? []).slice(-4).map((m) => ({
          role: m.role,
          content: mask(m.content),
        }));

        send("security", {
          enabled: enablePiiGuard,
          redactedCount: totalRedactedCount,
          injectionBlockedCount: injectionAudit.blockedCount,
        });

        send("step", {
          id: "plan",
          title:
            injectionAudit.blockedCount > 0
              ? `安全护栏已拦截 ${injectionAudit.blockedCount} 处越权指令，规划 MCP 工具链`
              : "理解目标并规划站内/外部 MCP 工具调用链路",
          status: "done",
        });

        // 2. Execute Tools: True LLM Function Calling when API Key is configured, else bounded deterministic plan
        const toolResults: McpToolExecutionResult[] = [];
        const richCtx: AgentToolContext = {
          ...ctx,
          apiKey: effectiveKey,
          baseUrl: effectiveBaseUrl,
          allowServerFallback: effectiveServerFallback,
        };
        const callMemo = new Map<string, McpToolExecutionResult>();
        let streamedFromLlm = false;
        let fcMessagesForStreaming: Record<string, unknown>[] | null = null;

        const runTrackedMcpTool = async (
          toolName: string,
          args: Record<string, unknown>
        ): Promise<McpToolExecutionResult> => {
          const memoKey = `${toolName}::${JSON.stringify(args)}`;
          const existing = callMemo.get(memoKey);
          if (existing) return existing;

          send("tool_call", { tool: toolName, args });
          const t0 = Date.now();
          const res = await executeFlowStageMcpToolAsync(toolName, args, richCtx);
          const durationMs = Math.max(1, Date.now() - t0);
          const enriched: McpToolExecutionResult = {
            ...res,
            data: { ...res.data, durationMs },
          };
          callMemo.set(memoKey, enriched);
          toolResults.push(enriched);
          send("tool_result", enriched);
          return enriched;
        };

        const deterministicPlan = planToolsForIntent(cleanPrompt, richCtx);
        const isPureKaoyanIntent =
          deterministicPlan.length === 1 &&
          deterministicPlan[0].tool === "lookup_kaoyan_scores";

        if (effectiveKey && !isPureKaoyanIntent) {
          try {
            const openAiTools = FLOWSTAGE_MCP_TOOLS.map((t) => ({
              type: "function" as const,
              function: {
                name: t.name,
                description: t.description,
                parameters: t.inputSchema,
              },
            }));

            const fcMessages: Record<string, unknown>[] = [
              {
                role: "system",
                content:
                  "你是 FlowStage 备战领航助手。只在必要时调用站内与外部 MCP 工具（每轮最多 3 次调用）；普通问候直接回答不调工具。回答简洁有条理，可使用清晰的 Markdown 表格与列表，引用知识库片段须保留真实来源标注，严禁编造数据。",
              },
              ...sanitizedHistory,
              { role: "user", content: safePromptOnly },
            ];

            let calledCount = 0;
            for (let step = 0; step < 3; step++) {
              const controller = new AbortController();
              const timer = setTimeout(() => controller.abort(), 28000);
              let fcResp: Response;
              try {
                fcResp = await fetch(resolveEndpoint(effectiveBaseUrl), {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${effectiveKey}`,
                  },
                  body: JSON.stringify({
                    model: effectiveModel,
                    messages: fcMessages,
                    tools: calledCount < 3 ? openAiTools : undefined,
                    tool_choice: calledCount < 3 ? "auto" : "none",
                    max_tokens: 700,
                  }),
                  signal: controller.signal,
                });
              } finally {
                clearTimeout(timer);
              }

              if (!fcResp.ok) break;
              const fcData = (await fcResp.json()) as {
                choices?: {
                  message?: {
                    content?: string | null;
                    reasoning_content?: string | null;
                    tool_calls?: {
                      id: string;
                      function: { name: string; arguments: string };
                    }[];
                  };
                }[];
              };
              const msg = fcData?.choices?.[0]?.message;
              if (!msg) break;

              if (typeof msg.reasoning_content === "string" && msg.reasoning_content.trim()) {
                send("thinking", { text: msg.reasoning_content.trim() });
              }

              const tcs = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
              if (tcs.length > 0 && calledCount < 3) {
                fcMessages.push({
                  role: "assistant",
                  content: msg.content || "",
                  tool_calls: tcs,
                });
                for (const tc of tcs) {
                  if (calledCount >= 3) break;
                  calledCount++;
                  let parsedArgs: Record<string, unknown> = {};
                  try {
                    parsedArgs = JSON.parse(tc.function.arguments || "{}") as Record<
                      string,
                      unknown
                    >;
                  } catch {
                    parsedArgs = {};
                  }
                  const res = await runTrackedMcpTool(tc.function.name, parsedArgs);
                  const safeToolJson = mask(JSON.stringify(res.data));
                  fcMessages.push({
                    role: "tool",
                    tool_call_id: tc.id,
                    content: safeToolJson.slice(0, 2200),
                  });
                }
                // After executing tool calls, let Step 4 perform TRUE upstream SSE streaming synthesis!
                fcMessagesForStreaming = fcMessages;
                continue;
              }

              // Direct no-tool LLM answer: still emit cleanly without fake sleep loop
              if (typeof msg.content === "string" && msg.content.trim()) {
                const restored = enablePiiGuard
                  ? restorePii(msg.content.trim(), sharedRestoreMap)
                  : msg.content.trim();
                const safeText = auditAiOutputSafety(restored).sanitized;
                send("source", {
                  mode: "online_llm",
                  label: `在线模型 Function Calling · ${effectiveModel}`,
                });
                send("delta", { text: safeText });
                streamedFromLlm = true;
              }
              break;
            }
          } catch {
            streamedFromLlm = false;
          }
        }

        // If Function Calling was unavailable or skipped (offline / pure site lookup), run deterministic tools
        if (!streamedFromLlm && toolResults.length === 0) {
          for (const item of deterministicPlan) {
            await runTrackedMcpTool(item.tool, item.args);
          }
        }

        // 3. Emit Actionable Client Commands Derived from Tool Results
        const actions: {
          id: string;
          label: string;
          type: "add_skills" | "lock_job" | "navigate";
          payload: Record<string, unknown>;
        }[] = [];

        const fitRes = toolResults.find((r) => r.tool === "analyze_resume_job_fit");
        const bestJob = fitRes?.data?.bestJob as
          | { id: string; title: string; company: string }
          | undefined;
        if (bestJob) {
          actions.push({
            id: `act-lock-${bestJob.id}`,
            label: `锁定最优岗位：${bestJob.company} · ${bestJob.title}`,
            type: "lock_job",
            payload: bestJob,
          });
        }

        const upgRes = toolResults.find((r) => r.tool === "propose_resume_upgrade");
        const suggestedSkills =
          (upgRes?.data?.suggestedSkills as string[] | undefined) ?? [];
        if (suggestedSkills.length > 0) {
          actions.push({
            id: "act-add-skills",
            label: `一键补齐 ${suggestedSkills.length} 项缺失技能到主简历`,
            type: "add_skills",
            payload: { skills: suggestedSkills },
          });
        }

        const stageRes = toolResults.find(
          (r) => r.tool === "configure_stage_rehearsal"
        );
        if (stageRes?.data?.route) {
          actions.push({
            id: "act-stage",
            label: `前往演练舞台（${String(stageRes.data.recommendedPreset || "立即登台")}）`,
            type: "navigate",
            payload: { href: String(stageRes.data.route) },
          });
        }

        const kaoyanLookupRes = toolResults.find(
          (r) => r.tool === "lookup_kaoyan_scores"
        );
        if (
          kaoyanLookupRes?.ok &&
          Array.isArray(kaoyanLookupRes.data?.records) &&
          kaoyanLookupRes.data.records.length > 0
        ) {
          actions.push({
            id: "act-kaoyan-stage",
            label: "进入考研复试模拟舞台（结合主简历追问）",
            type: "navigate",
            payload: { href: "/studio?track=kaoyan" },
          });
          actions.push({
            id: "act-kaoyan-page",
            label: "打开考研详情页核对原表",
            type: "navigate",
            payload: { href: "/kaoyan" },
          });
        }

        const pptRes = toolResults.find((r) => r.tool === "evaluate_ppt_quality");
        if (pptRes?.ok) {
          actions.push({
            id: "act-ppt",
            label: "打开 PPT 工坊精修课件",
            type: "navigate",
            payload: { href: "/ppt" },
          });
        }

        if (actions.length > 0) {
          send("actions", { items: actions });
        }

        // 4. True Upstream SSE Streaming Synthesis
        send("step", {
          id: "synth",
          title: effectiveKey
            ? `真流式综合工具证据与知识库片段（${effectiveModel}）`
            : "结合工具实测结果与知识库证据，流式生成行动方案",
          status: "running",
        });

        const isPureKaoyanLookup =
          toolResults.length === 1 &&
          toolResults[0].tool === "lookup_kaoyan_scores" &&
          Boolean(toolResults[0].data?.formattedMarkdown);

        if (!streamedFromLlm && effectiveKey && !isPureKaoyanLookup) {
          try {
            const synthMessages: Record<string, unknown>[] =
              fcMessagesForStreaming && fcMessagesForStreaming.length > 0
                ? fcMessagesForStreaming
                : [
                    {
                      role: "system",
                      content:
                        "你是 FlowStage 备战领航助手。请基于下面已经真实执行完成的站内/外部 MCP 工具数据与个人知识库片段，用简洁、有条理、可直接落地的中文回答用户。若引用了知识库片段请保留 [来源: ...] 标注；绝不编造不存在的数据；使用清晰的 Markdown 表格或列表。",
                    },
                    ...sanitizedHistory,
                    {
                      role: "user",
                      content: mask(
                        `用户指令：${cleanPrompt}\n\nMCP 工具真实执行结果：\n${toolResults
                          .map((r) => {
                            if (
                              r.tool === "lookup_kaoyan_scores" &&
                              r.data?.formattedMarkdown
                            ) {
                              return `[工具:${r.label}] ${r.summary}\n完整精确结果：\n${String(
                                r.data.formattedMarkdown
                              ).slice(0, 2400)}`;
                            }
                            return `[工具:${r.label}] ${r.summary}\n细节:${JSON.stringify(
                              r.data
                            ).slice(0, 900)}`;
                          })
                          .join("\n\n")}`
                      ),
                    },
                  ];

            send("source", {
              mode: "online_llm",
              label: `在线真流式 SSE · ${effectiveModel}`,
            });

            streamedFromLlm = await streamUpstreamChatResponse({
              endpoint: resolveEndpoint(effectiveBaseUrl),
              apiKey: effectiveKey,
              model: effectiveModel,
              messages: synthMessages,
              enablePiiGuard,
              sharedRestoreMap,
              onThinkingDelta: (t) => send("thinking", { text: t }),
              onContentDelta: (t) => send("delta", { text: t }),
              abortSignal: request.signal,
            });
          } catch {
            streamedFromLlm = false;
          }
        }

        if (!streamedFromLlm) {
          send("source", {
            mode: isPureKaoyanLookup ? "site_data" : "local_rule",
            label: isPureKaoyanLookup
              ? "站内数据 · 考研复试线库直出（与详情页逐条一致）"
              : "本地规则与工具引擎（未接入在线大模型）",
          });
          if (toolResults.length > 0) {
            send("thinking", {
              text: toolResults
                .map((r) => `[${r.label}] ${r.summary}`)
                .join("\n"),
            });
          }
          const fallbackText = auditAiOutputSafety(
            buildFallbackMarkdown(cleanPrompt, toolResults, ctx)
          ).sanitized;
          for (let i = 0; i < fallbackText.length; i += 16) {
            send("delta", { text: fallbackText.slice(i, i + 16) });
            await sleep(6);
          }
        }

        send("step", {
          id: "synth",
          title: "全链路分析与方案生成完成",
          status: "done",
        });
        send("done", { ok: true });
      } catch (err) {
        send("error", {
          message: err instanceof Error ? err.message : "流式编排异常",
        });
      } finally {
        try {
          controller.close();
        } catch {
          // ignore
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
