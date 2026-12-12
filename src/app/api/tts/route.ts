import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export type NeuralVoiceId =
  | "female-warm"
  | "male-steady"
  | "male-judge"
  | "female-senior"
  | "en-female"
  | "en-male";

const VOICE_MAP: Record<NeuralVoiceId, string> = {
  "female-warm": "zh-CN-XiaoxiaoNeural",
  "male-steady": "zh-CN-YunxiNeural",
  "male-judge": "zh-CN-YunjianNeural",
  "female-senior": "zh-CN-XiaoyiNeural",
  "en-female": "en-US-AriaNeural",
  "en-male": "en-US-GuyNeural",
};

const RATE_REGEX = /^[+-]?\d{1,2}%$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      text?: string;
      voiceId?: NeuralVoiceId;
      voice?: NeuralVoiceId;
      rate?: string;
    };
    const cleanText = (body.text || "").trim().slice(0, 420);
    if (!cleanText) {
      return NextResponse.json({ error: "朗读文本为空" }, { status: 400 });
    }

    const requestedId = body.voiceId ?? body.voice ?? "female-warm";
    const resolvedId: NeuralVoiceId =
      requestedId in VOICE_MAP ? requestedId : "female-warm";
    const voiceName = VOICE_MAP[resolvedId];
    const safeRate =
      typeof body.rate === "string" && RATE_REGEX.test(body.rate.trim())
        ? body.rate.trim()
        : "+0%";

    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      voiceName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = tts.toStream(cleanText, { rate: safeRate });
    const chunks: Buffer[] = [];

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error("语音合成超时"));
      }, 15000);

      audioStream.on("data", (chunk: Buffer) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("end", () => {
        clearTimeout(timeout);
        resolve();
      });
      audioStream.on("error", (err: Error) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    const audioBuffer = Buffer.concat(chunks);
    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "X-FlowStage-Voice-Id": resolvedId,
        "X-FlowStage-Voice-Name": voiceName,
        "X-FlowStage-Rate": safeRate,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "真人语音合成暂不可用";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
