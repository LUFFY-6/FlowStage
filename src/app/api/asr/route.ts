import { NextResponse } from "next/server";
import { isServerKeyAllowedForRequest } from "@/lib/security/managed-ai-key";

/**
 * Cloud ASR Fallback Endpoint (OpenAI / SiliconFlow / Whisper Compatible)
 * Used when browser Web Speech API is unavailable (non-Chrome or restricted network).
 * Supports multipart/form-data with `file` (audio blob), plus optional `apiKey`, `baseUrl`, `model`.
 */
export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const audioFile = form.get("file");
    if (!(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { ok: false, error: "未接收到有效音频数据" },
        { status: 400 }
      );
    }

    const userKey = String(form.get("apiKey") || "").trim();
    const allowFallbackFlag = String(form.get("allowServerFallback") || "true") !== "false";
    const allowFallback = isServerKeyAllowedForRequest(
      request,
      allowFallbackFlag
    ).allowed;
    const apiKey =
      userKey ||
      (allowFallback
        ? (
            process.env.FLOWSTAGE_ASR_API_KEY ||
            process.env.FLOWSTAGE_LLM_API_KEY ||
            ""
          ).trim()
        : "");

    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          fallbackToText: true,
          error: "未配置云端语音识别 API Key，请切换 Chrome 浏览器语音转写或直接文字作答。",
        },
        { status: 400 }
      );
    }

    const usingManagedKey = !userKey && allowFallback;
    const rawBase = (
      usingManagedKey
        ? (
            process.env.FLOWSTAGE_ASR_BASE_URL ||
            process.env.FLOWSTAGE_LLM_BASE_URL ||
            String(form.get("baseUrl") || "") ||
            "https://api.siliconflow.cn/v1"
          ).trim()
        : String(form.get("baseUrl") || "").trim() ||
          (allowFallback
            ? process.env.FLOWSTAGE_ASR_BASE_URL ||
              process.env.FLOWSTAGE_LLM_BASE_URL ||
              ""
            : "") ||
          "https://api.siliconflow.cn/v1"
    ).replace(/\/+$/, "");

    if (rawBase.toLowerCase().includes("api.deepseek.com")) {
      return NextResponse.json(
        {
          ok: false,
          fallbackToText: true,
          error:
            "DeepSeek 接口仅支持文本对话；如需云端 ASR 兜底请配置硅基流动（SenseVoiceSmall）或 OpenAI（whisper-1）。",
        },
        { status: 400 }
      );
    }

    const model =
      String(form.get("model") || "").trim() ||
      process.env.FLOWSTAGE_ASR_MODEL ||
      (rawBase.includes("siliconflow")
        ? "FunAudioLLM/SenseVoiceSmall"
        : "whisper-1");

    const upstreamForm = new FormData();
    upstreamForm.append(
      "file",
      audioFile,
      audioFile instanceof File && audioFile.name ? audioFile.name : "speech.webm"
    );
    upstreamForm.append("model", model);
    upstreamForm.append("language", "zh");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch(`${rawBase}/audio/transcriptions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: upstreamForm,
        signal: controller.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        return NextResponse.json(
          {
            ok: false,
            fallbackToText: true,
            error: `语音识别服务返回 ${res.status}${errText ? `：${errText.slice(0, 100)}` : ""}`,
          },
          { status: res.status }
        );
      }

      const data = (await res.json()) as { text?: string };
      return NextResponse.json({
        ok: true,
        model,
        text: String(data?.text || "").trim(),
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToText: true,
        error: err instanceof Error ? err.message : "语音转写服务暂不可用",
      },
      { status: 500 }
    );
  }
}
