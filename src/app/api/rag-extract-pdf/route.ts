import { NextResponse } from "next/server";
import { extractText } from "unpdf";

export const runtime = "nodejs";

export interface ExtractedPdfPage {
  pageNumber: number;
  text: string;
}

/**
 * Reliable Server-Side PDF Page-Level Text Extractor (P0-3)
 * Handles FlateDecode compressed streams and ToUnicode / CMap Chinese fonts via PDF.js (unpdf).
 * Explicitly detects scanned/image-only PDFs and rejects empty/garbled extractions instead of returning fake success.
 */
export async function POST(request: Request) {
  try {
    let bytes: Uint8Array;
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { ok: false, error: "未接收到有效的 PDF 文件" },
          { status: 400 }
        );
      }
      const arrBuf = await file.arrayBuffer();
      bytes = new Uint8Array(arrBuf);
    } else {
      const arrBuf = await request.arrayBuffer();
      bytes = new Uint8Array(arrBuf);
    }

    if (bytes.byteLength === 0) {
      return NextResponse.json(
        { ok: false, error: "上传的 PDF 文件为空" },
        { status: 400 }
      );
    }

    const result = await extractText(bytes, { mergePages: false });
    const rawPages: string[] = Array.isArray(result.text)
      ? result.text
      : typeof result.text === "string"
      ? [result.text]
      : [];

    const pages: ExtractedPdfPage[] = rawPages
      .map((pageText, idx) => ({
        pageNumber: idx + 1,
        text: pageText
          .replace(/\u0000/g, "")
          .replace(/[ \t]+\n/g, "\n")
          .replace(/\n{3,}/g, "\n\n")
          .trim(),
      }))
      .filter((p) => p.text.length > 0);

    const totalSearchableChars = pages.reduce(
      (sum, p) => sum + p.text.replace(/\s+/g, "").length,
      0
    );

    if (pages.length === 0 || totalSearchableChars < 12) {
      return NextResponse.json(
        {
          ok: false,
          isScanned: true,
          totalPages: result.totalPages || rawPages.length || 0,
          pages: [],
          charCount: totalSearchableChars,
          error:
            "未读取到可检索文本（疑似扫描件或纯图片 PDF，请先使用 OCR 转文本后导入，或直接粘贴正文）",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      ok: true,
      isScanned: false,
      totalPages: result.totalPages || rawPages.length,
      pages,
      charCount: totalSearchableChars,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        isScanned: false,
        error:
          err instanceof Error
            ? `PDF 解析失败：${err.message}`
            : "PDF 解析失败，请确认文件未加密且格式完整",
      },
      { status: 422 }
    );
  }
}
