import { NextResponse } from "next/server";
import { isServerKeyAllowedForRequest } from "@/lib/security/managed-ai-key";

interface EmbeddingRequest {
  texts?: string[];
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  allowServerFallback?: boolean;
}

const KNOWN_NO_EMBEDDING_HOSTS = [
  "api.deepseek.com",
  "api.anthropic.com",
];

function isEmbeddingUnsupportedHost(baseUrl: string): boolean {
  const lower = baseUrl.toLowerCase();
  return KNOWN_NO_EMBEDDING_HOSTS.some((h) => lower.includes(h));
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as EmbeddingRequest;
    const texts = Array.isArray(body.texts)
      ? body.texts.map((t) => String(t).slice(0, 2000)).filter(Boolean)
      : [];

    if (texts.length === 0) {
      return NextResponse.json(
        { ok: false, fallback: true, reason: "empty_texts" },
        { status: 400 }
      );
    }

    const serverAuth = isServerKeyAllowedForRequest(
      request,
      body.allowServerFallback !== false
    );
    const allowManaged = serverAuth.allowed;

    const userKey = (body.apiKey || "").trim();
    const serverEmbedKey = allowManaged
      ? (process.env.FLOWSTAGE_EMBEDDING_API_KEY || "").trim()
      : "";
    const serverLlmKey = allowManaged
      ? (process.env.FLOWSTAGE_LLM_API_KEY || "").trim()
      : "";
    const apiKey = userKey || serverEmbedKey || serverLlmKey;

    if (!apiKey) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        reason: "no_api_key",
      });
    }

    const usingManagedKey = !userKey && allowManaged;
    const rawBase = usingManagedKey
      ? (
          process.env.FLOWSTAGE_EMBEDDING_BASE_URL ||
          process.env.FLOWSTAGE_LLM_BASE_URL ||
          body.baseUrl ||
          "https://api.openai.com/v1"
        ).trim()
      : (
          (body.baseUrl || "").trim() ||
          (allowManaged
            ? process.env.FLOWSTAGE_EMBEDDING_BASE_URL ||
              process.env.FLOWSTAGE_LLM_BASE_URL
            : "") ||
          "https://api.openai.com/v1"
        );
    const baseUrl = rawBase.replace(/\/+$/, "");

    // Avoid guaranteed HTTP 404 latency penalty on chat-only providers like DeepSeek
    if (isEmbeddingUnsupportedHost(baseUrl)) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        reason: "provider_chat_only_no_embeddings",
      });
    }

    const model =
      (body.model || "").trim() ||
      process.env.FLOWSTAGE_EMBEDDING_MODEL ||
      (baseUrl.includes("siliconflow")
        ? "BAAI/bge-m3"
        : baseUrl.includes("dashscope")
        ? "text-embedding-v3"
        : "text-embedding-3-small");

    // Support automatic batching up to 128 texts (32 per upstream request)
    const capped = texts.slice(0, 128);
    const allVectors: number[][] = [];

    for (let offset = 0; offset < capped.length; offset += 32) {
      const batch = capped.slice(offset, offset + 32);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);

      try {
        const res = await fetch(`${baseUrl}/embeddings`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            input: batch,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          return NextResponse.json({
            ok: false,
            fallback: true,
            reason: `upstream_${res.status}`,
          });
        }

        const data = (await res.json()) as {
          data?: { index: number; embedding: number[] }[];
        };
        const vectors = Array.isArray(data?.data)
          ? [...data.data]
              .sort((a, b) => a.index - b.index)
              .map((d) => d.embedding)
          : [];

        if (vectors.length !== batch.length) {
          return NextResponse.json({
            ok: false,
            fallback: true,
            reason: "invalid_vector_shape",
          });
        }

        allVectors.push(...vectors);
      } finally {
        clearTimeout(timer);
      }
    }

    return NextResponse.json({
      ok: true,
      model,
      embeddings: allVectors,
    });
  } catch {
    return NextResponse.json({
      ok: false,
      fallback: true,
      reason: "network_or_parse_error",
    });
  }
}
