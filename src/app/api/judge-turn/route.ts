import {
  runBoundedJudgeTurn,
  type JudgeTurnRequest,
  type JudgeTurnStructuredResult,
} from "@/lib/agent/bounded-judge-runner";
import { resolveManagedLlmCredentials } from "@/lib/security/managed-ai-key";

// Short-lived turnId deduplication cache (prevents duplicate submissions on retry)
const RECENT_TURNS = new Map<
  string,
  { result: JudgeTurnStructuredResult; cachedAt: number }
>();

function pruneOldTurns() {
  const cutoff = Date.now() - 5 * 60 * 1000;
  for (const [k, v] of RECENT_TURNS.entries()) {
    if (v.cachedAt < cutoff) RECENT_TURNS.delete(k);
  }
}

/**
 * Standardized SSE Multi-Agent Judge Turn Endpoint
 * Event sequence: status -> tool_started / tool_finished -> panel_agent -> thinking -> question_delta -> turn_done
 * Error / Cancel terminal states: turn_error / turn_cancelled (all tagged with turnId)
 */
export async function POST(request: Request) {
  let body: JudgeTurnRequest;
  try {
    body = (await request.json()) as JudgeTurnRequest;
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "invalid_json_payload" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const turnId =
    typeof body.turnId === "string" && body.turnId.trim()
      ? body.turnId.trim().slice(0, 80)
      : `turn-${Date.now()}`;

  if (!body.practiceCase || !Array.isArray(body.practiceCase.slides)) {
    return new Response(
      JSON.stringify({ ok: false, error: "missing_practice_case" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  pruneOldTurns();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // client disconnected
        }
      };

      try {
        const cached = RECENT_TURNS.get(turnId);
        if (cached) {
          send("status", {
            turnId,
            phase: "deduplicated",
            message: "已按轮次 ID 去重，沿用本轮核验结果",
          });
          for (const agent of cached.result.panelDeliberation ?? []) {
            send("panel_agent", { turnId, agent });
          }
          send("question_delta", { turnId, text: cached.result.question });
          send("turn_done", { ...cached.result, deduplicated: true });
          return;
        }

        const resolvedCreds = resolveManagedLlmCredentials(request, {
          apiKey: body.apiKey,
          baseUrl: body.baseUrl,
          model: body.model,
          allowServerFallback: body.allowServerFallback !== false,
        });

        const result = await runBoundedJudgeTurn(
          {
            ...body,
            turnId,
            apiKey: resolvedCreds.apiKey,
            baseUrl: resolvedCreds.baseUrl,
            model: resolvedCreds.model,
            allowServerFallback: resolvedCreds.managedByServer,
          },
          {
            onStatus: (p) => send("status", p),
            onPanelAgent: (p) => send("panel_agent", p),
            onThinking: (p) => send("thinking", p),
            onToolStarted: (p) => send("tool_started", p),
            onToolFinished: (p) => send("tool_finished", p),
            onQuestionDelta: (p) => {
              send("question_delta", {
                turnId: p.turnId,
                text: p.text,
              });
            },
          },
          request.signal
        );

        RECENT_TURNS.set(turnId, { result, cachedAt: Date.now() });
        send("turn_done", result);
      } catch (err) {
        if (
          request.signal.aborted ||
          (err instanceof Error && err.message === "ABORTED")
        ) {
          send("turn_cancelled", {
            turnId,
            message: "已中止本轮请求，你的原始回答已保留。",
          });
        } else {
          send("turn_error", {
            turnId,
            message:
              err instanceof Error ? err.message : "在线评委调用异常，原答已保留",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // already closed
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
