import { NextResponse } from "next/server";
import { proxyFetch } from "@/lib/server-proxy-fetch";

function resolveModelsEndpoint(rawUrl: string): string {
  let trimmed = (rawUrl || "https://api.deepseek.com/v1")
    .trim()
    .replace(/\/+$/, "");
  trimmed = trimmed.replace(/\/chat\/completions$/i, "");
  if (/\/models$/i.test(trimmed)) return trimmed;
  if (/^https?:\/\/[^/]+$/i.test(trimmed)) {
    return `${trimmed}/v1/models`;
  }
  return `${trimmed}/models`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      apiKey?: string;
      baseUrl?: string;
    };
    const rawKey = (body.apiKey || "").trim().replace(/^Bearer\s+/i, "").trim();
    const rawBaseUrl = (body.baseUrl || "").trim();

    if (!rawKey) {
      return NextResponse.json(
        { ok: false, error: "请先填写 API Key 再获取可用模型列表" },
        { status: 400 }
      );
    }
    if (!rawBaseUrl) {
      return NextResponse.json(
        { ok: false, error: "请先填写 API Base URL" },
        { status: 400 }
      );
    }

    const endpoint = resolveModelsEndpoint(rawBaseUrl);
    const res = await proxyFetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${rawKey}`,
        Accept: "application/json",
      },
      timeoutMs: 15000,
    });

    const text = await res.text();
    if (!res.ok) {
      let detail = text.slice(0, 220);
      try {
        const errJson = JSON.parse(text) as {
          error?: { message?: string } | string;
          message?: string;
        };
        if (typeof errJson.error === "string") detail = errJson.error;
        else if (errJson.error?.message) detail = errJson.error.message;
        else if (errJson.message) detail = errJson.message;
      } catch {
        // keep raw snippet
      }
      return NextResponse.json(
        {
          ok: false,
          endpoint,
          error: `获取模型列表失败 (HTTP ${res.status})：${detail}`,
        },
        { status: 200 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return NextResponse.json({
        ok: false,
        endpoint,
        error: "接口返回的不是标准 JSON，该平台可能未开放 /models 接口，请手动输入模型名",
      });
    }

    const rawItems: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as { data?: unknown[] })?.data)
      ? ((parsed as { data: unknown[] }).data)
      : Array.isArray((parsed as { models?: unknown[] })?.models)
      ? ((parsed as { models: unknown[] }).models)
      : [];

    const idSet = new Set<string>();
    for (const item of rawItems) {
      if (typeof item === "string" && item.trim()) {
        idSet.add(item.trim());
      } else if (item && typeof item === "object") {
        const obj = item as { id?: string; name?: string };
        const id = (obj.id || obj.name || "").trim();
        if (id) idSet.add(id);
      }
    }

    // Filter out pure embedding / audio / moderation / image-only models only if chat models exist
    const allIds = Array.from(idSet);
    const chatLikely = allIds.filter(
      (m) =>
        !/(embedding|whisper|tts-|dall-e|moderation|rerank|bge-|text-similarity|davinci-002|babbage-002)/i.test(
          m
        )
    );
    const finalList = (chatLikely.length > 0 ? chatLikely : allIds).sort((a, b) =>
      a.localeCompare(b)
    );

    if (finalList.length === 0) {
      return NextResponse.json({
        ok: false,
        endpoint,
        error: "接口连通成功但未返回任何模型 ID，请手动填写模型名称",
      });
    }

    return NextResponse.json({
      ok: true,
      endpoint,
      models: finalList,
    });
  } catch (err) {
    const msg =
      err instanceof Error && err.name === "AbortError"
        ? "拉取模型列表超时（15s），请检查网络或代理设置"
        : err instanceof Error
        ? err.message
        : "网络异常，无法连接目标 API 地址";
    return NextResponse.json({ ok: false, error: msg }, { status: 200 });
  }
}
