import { NextResponse } from "next/server";
import type { PptDeckTemplate } from "@/data/mocks/ppt-mock";
import { generateNativePptxBuffer } from "@/lib/pptx-native-generator";

interface ExportNativePptBody {
  deck: PptDeckTemplate;
  speakerNotes?: Record<string, string>;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ExportNativePptBody;
    if (!body?.deck || !Array.isArray(body.deck.slides) || body.deck.slides.length === 0) {
      return NextResponse.json({ error: "缺少有效 PPT 幻灯片数据" }, { status: 400 });
    }

    const buffer = await generateNativePptxBuffer({
      deck: body.deck,
      speakerNotes: body.speakerNotes,
    });

    const baseName = (body.deck.name || "答辩PPT")
      .replace(/[\\/:*?"<>|]/g, "_")
      .slice(0, 56);
    const encoded = encodeURIComponent(`${baseName}.pptx`);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Length": String(buffer.length),
        "Content-Disposition": `attachment; filename="presentation.pptx"; filename*=UTF-8''${encoded}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "生成原生 PPTX 失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
