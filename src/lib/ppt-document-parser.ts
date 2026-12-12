/**
 * Multi-Format Document Parser for Guided PPT Deconstruction
 * Supports: .pdf (via server /api/rag-extract-pdf unpdf), .docx (XML + embedded word/media/* images),
 * .pptx (slide XML + embedded ppt/media/* images), .md, .txt, .json.
 */

export interface ExtractedDocImage {
  id: string;
  fileName: string;
  dataUrl: string;
  caption: string;
  sourceDoc: string;
}

export interface ParsedSourceDocument {
  id: string;
  fileName: string;
  role: "content" | "rubric";
  format: "PDF" | "DOCX" | "PPTX" | "MD" | "TXT";
  pageOrSectionCount: number;
  charCount: number;
  text: string;
  pages: { pageNumber: number; text: string }[];
  embeddedImages: ExtractedDocImage[];
  warning?: string;
}

function stripXmlToParagraphs(xml: string): string {
  return xml
    .replace(/<w:p[^>]*>|<a:p[^>]*>/g, "\n")
    .replace(/<w:tr[^>]*>|<a:tr[^>]*>/g, "\n")
    .replace(/<w:tc[^>]*>|<a:tc[^>]*>/g, " | ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

interface RawZipEntry {
  name: string;
  bytes: Uint8Array;
}

/**
 * Browser-native ZIP reader using DecompressionStream("deflate-raw") with zero extra deps.
 * Reads both XML text entries and binary embedded images inside .docx / .pptx archives.
 */
export async function extractZipBinaryEntries(
  buffer: ArrayBuffer,
  predicate: (name: string) => boolean
): Promise<RawZipEntry[]> {
  const results: RawZipEntry[] = [];
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return results;

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");

  for (let i = 0; i < cdEntries; i++) {
    if (cdOffset + 46 > bytes.length) break;
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;

    const compression = view.getUint16(cdOffset + 10, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const name = decoder.decode(
      bytes.slice(cdOffset + 46, cdOffset + 46 + nameLen)
    );
    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (!predicate(name)) continue;

    try {
      const lNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
      const compressed = bytes.slice(dataStart, dataStart + compressedSize);

      if (compression === 0) {
        results.push({ name, bytes: compressed });
      } else if (
        compression === 8 &&
        typeof DecompressionStream !== "undefined"
      ) {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        writer.write(compressed);
        writer.close();
        const outBuf = await new Response(ds.readable).arrayBuffer();
        results.push({ name, bytes: new Uint8Array(outBuf) });
      }
    } catch {
      // skip corrupted or unsupported entry
    }
  }

  return results;
}

async function compressBlobToDataUrl(
  blob: Blob,
  maxEdge = 1200,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("图片解码失败"));
    };
    img.onload = () => {
      try {
        const { width, height } = img;
        // Skip tiny icons/bullets (< 120px) so we only keep real charts/screenshots!
        if (Math.max(width, height) < 120) {
          URL.revokeObjectURL(url);
          reject(new Error("too_small_icon"));
          return;
        }
        const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error("no_canvas"));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const out = canvas.toDataURL("image/jpeg", quality);
        URL.revokeObjectURL(url);
        resolve(out);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.src = url;
  });
}

function splitTextIntoLogicalSections(
  text: string
): { pageNumber: number; text: string }[] {
  const clean = text.trim();
  if (!clean) return [];
  // Prefer markdown headings or numbered chapters when available
  const chunks = clean
    .split(/\n(?=(?:#{1,3}\s+|[一二三四五六七八九十]+、|第[一二三四五六七八九十\d]+[章节部分]|(?:\d+\.)+\s+[^\n]{2,40}\n))/)
    .map((c) => c.trim())
    .filter((c) => c.length >= 15);
  if (chunks.length >= 2) {
    return chunks.slice(0, 30).map((t, i) => ({ pageNumber: i + 1, text: t }));
  }
  // Fallback fixed-size ~1200 char sections
  const out: { pageNumber: number; text: string }[] = [];
  for (let offset = 0; offset < clean.length && out.length < 25; offset += 1200) {
    out.push({
      pageNumber: out.length + 1,
      text: clean.slice(offset, offset + 1200).trim(),
    });
  }
  return out;
}

export async function parseDocumentForPpt(
  file: File,
  role: "content" | "rubric"
): Promise<ParsedSourceDocument> {
  const ext = (file.name.split(".").pop() || "txt").toLowerCase();
  const id = `doc-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const decoder = new TextDecoder("utf-8");

  if (ext === "pdf") {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/rag-extract-pdf", { method: "POST", body: fd });
    const data = (await res.json()) as {
      ok?: boolean;
      isScanned?: boolean;
      totalPages?: number;
      pages?: { pageNumber: number; text: string }[];
      error?: string;
    };
    if (!res.ok || !data.ok) {
      throw new Error(
        data.isScanned
          ? `《${file.name}》识别为纯图片/扫描件 PDF（共 ${data.totalPages || 1} 页），无法直接提取文字，请上传可复制文本的 PDF / Word / Markdown。`
          : data.error || "PDF 解析失败"
      );
    }
    const pages = data.pages ?? [];
    const text = pages.map((p) => `【第 ${p.pageNumber} 页】\n${p.text}`).join("\n\n");
    return {
      id,
      fileName: file.name,
      role,
      format: "PDF",
      pageOrSectionCount: pages.length,
      charCount: text.length,
      text,
      pages,
      embeddedImages: [],
    };
  }

  if (ext === "docx") {
    const buf = await file.arrayBuffer();
    const entries = await extractZipBinaryEntries(
      buf,
      (name) =>
        name === "word/document.xml" ||
        /^word\/media\/.+\.(png|jpe?g|webp)$/i.test(name)
    );
    const xmlEntry = entries.find((e) => e.name === "word/document.xml");
    const text = xmlEntry ? stripXmlToParagraphs(decoder.decode(xmlEntry.bytes)) : "";
    const pages = splitTextIntoLogicalSections(text);

    const embeddedImages: ExtractedDocImage[] = [];
    if (role === "content" && typeof window !== "undefined") {
      const mediaEntries = entries
        .filter((e) => /^word\/media\/.+\.(png|jpe?g|webp)$/i.test(e.name))
        .slice(0, 8);
      for (let i = 0; i < mediaEntries.length; i++) {
        const entry = mediaEntries[i];
        try {
          const mime = entry.name.toLowerCase().endsWith(".png")
            ? "image/png"
            : entry.name.toLowerCase().endsWith(".webp")
            ? "image/webp"
            : "image/jpeg";
          const copyBytes = new Uint8Array(entry.bytes.byteLength);
          copyBytes.set(entry.bytes);
          const dataUrl = await compressBlobToDataUrl(
            new Blob([copyBytes.buffer], { type: mime })
          );
          const shortName = entry.name.split("/").pop() || `图${i + 1}`;
          embeddedImages.push({
            id: `doc-img-${Date.now()}-${i}`,
            fileName: shortName,
            dataUrl,
            caption: `${file.name.replace(/\.[^.]+$/, "").slice(0, 14)} · 原文插图 ${i + 1}`,
            sourceDoc: file.name,
          });
        } catch {
          // skip tiny icons or undecodable media
        }
      }
    }

    if (text.length < 15) {
      throw new Error(`《${file.name}》未能提取到有效正文文字，请确认是否为标准 .docx 文件。`);
    }

    return {
      id,
      fileName: file.name,
      role,
      format: "DOCX",
      pageOrSectionCount: Math.max(1, pages.length),
      charCount: text.length,
      text,
      pages,
      embeddedImages,
    };
  }

  if (ext === "pptx") {
    const buf = await file.arrayBuffer();
    const entries = await extractZipBinaryEntries(
      buf,
      (name) =>
        /^ppt\/slides\/slide\d+\.xml$/.test(name) ||
        /^ppt\/media\/.+\.(png|jpe?g|webp)$/i.test(name)
    );
    const slideEntries = entries
      .filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name))
      .sort((a, b) => {
        const na = Number(a.name.match(/\d+/)?.[0] || 0);
        const nb = Number(b.name.match(/\d+/)?.[0] || 0);
        return na - nb;
      });
    const pages = slideEntries
      .map((entry, idx) => ({
        pageNumber: idx + 1,
        text: stripXmlToParagraphs(decoder.decode(entry.bytes)),
      }))
      .filter((p) => p.text.length > 0);
    const text = pages.map((p) => `【原课件 P${p.pageNumber}】\n${p.text}`).join("\n\n");

    const embeddedImages: ExtractedDocImage[] = [];
    if (role === "content" && typeof window !== "undefined") {
      const mediaEntries = entries
        .filter((e) => /^ppt\/media\/.+\.(png|jpe?g|webp)$/i.test(e.name))
        .slice(0, 8);
      for (let i = 0; i < mediaEntries.length; i++) {
        const entry = mediaEntries[i];
        try {
          const mime = entry.name.toLowerCase().endsWith(".png")
            ? "image/png"
            : entry.name.toLowerCase().endsWith(".webp")
            ? "image/webp"
            : "image/jpeg";
          const copyBytes = new Uint8Array(entry.bytes.byteLength);
          copyBytes.set(entry.bytes);
          const dataUrl = await compressBlobToDataUrl(
            new Blob([copyBytes.buffer], { type: mime })
          );
          const shortName = entry.name.split("/").pop() || `图${i + 1}`;
          embeddedImages.push({
            id: `ppt-img-${Date.now()}-${i}`,
            fileName: shortName,
            dataUrl,
            caption: `${file.name.replace(/\.[^.]+$/, "").slice(0, 14)} · 课件插图 ${i + 1}`,
            sourceDoc: file.name,
          });
        } catch {
          // skip tiny icons
        }
      }
    }

    if (text.length < 15) {
      throw new Error(`《${file.name}》未提取到有效文本内容。`);
    }

    return {
      id,
      fileName: file.name,
      role,
      format: "PPTX",
      pageOrSectionCount: Math.max(1, pages.length),
      charCount: text.length,
      text,
      pages,
      embeddedImages,
    };
  }

  // .md / .txt / .json fallback
  const text = (await file.text()).trim();
  if (text.length < 15) {
    throw new Error(`《${file.name}》内容过短，请上传包含正文信息的文档。`);
  }
  const pages = splitTextIntoLogicalSections(text);
  return {
    id,
    fileName: file.name,
    role,
    format: ext === "md" ? "MD" : "TXT",
    pageOrSectionCount: Math.max(1, pages.length),
    charCount: text.length,
    text,
    pages,
    embeddedImages: [],
  };
}
