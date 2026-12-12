import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { REAL_PPT_TEMPLATES } from "@/data/real-ppt-templates";

interface ZipEntry {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function readZipEntries(buf: Buffer): Map<string, ZipEntry> {
  const entries = new Map<string, ZipEntry>();
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65558);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return entries;

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const centralDirOffset = buf.readUInt32LE(eocdOffset + 16);

  let pos = centralDirOffset;
  for (let i = 0; i < totalEntries && pos + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) break;
    const compressionMethod = buf.readUInt16LE(pos + 10);
    const compressedSize = buf.readUInt32LE(pos + 20);
    const uncompressedSize = buf.readUInt32LE(pos + 24);
    const fileNameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localHeaderOffset = buf.readUInt32LE(pos + 42);
    const name = buf
      .subarray(pos + 46, pos + 46 + fileNameLen)
      .toString("utf8");

    entries.set(name, {
      name,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
    pos += 46 + fileNameLen + extraLen + commentLen;
  }
  return entries;
}

function extractZipEntry(buf: Buffer, entry: ZipEntry): Buffer | null {
  try {
    const lh = entry.localHeaderOffset;
    if (lh + 30 > buf.length || buf.readUInt32LE(lh) !== 0x04034b50) return null;
    const nameLen = buf.readUInt16LE(lh + 26);
    const extraLen = buf.readUInt16LE(lh + 28);
    const dataStart = lh + 30 + nameLen + extraLen;
    const compressed = buf.subarray(dataStart, dataStart + entry.compressedSize);
    if (entry.compressionMethod === 0) return compressed;
    if (entry.compressionMethod === 8) return zlib.inflateRawSync(compressed);
    return null;
  } catch {
    return null;
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function parseSlideXmlText(xml: string): { title: string; bullets: string[] } {
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<a:p\b[\s\S]*?<\/a:p>/g) || [];
  for (const p of pMatches) {
    const texts: string[] = [];
    const tMatches = p.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g);
    for (const m of tMatches) {
      const cleaned = decodeXmlEntities(m[1]);
      if (cleaned) texts.push(cleaned);
    }
    const line = texts.join("").replace(/\s+/g, " ").trim();
    if (line.length >= 2) {
      paragraphs.push(line);
    }
  }

  // Deduplicate consecutive identical lines
  const unique: string[] = [];
  for (const line of paragraphs) {
    if (!unique.includes(line)) unique.push(line);
  }

  const title = unique[0] || "";
  const bullets = unique.slice(1, 6);
  return { title, bullets };
}

function findSlideImageDataUrl(
  buf: Buffer,
  entries: Map<string, ZipEntry>,
  slideNum: number
): string | undefined {
  const relPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
  const relEntry = entries.get(relPath);
  if (!relEntry) return undefined;
  const relBuf = extractZipEntry(buf, relEntry);
  if (!relBuf) return undefined;
  const relXml = relBuf.toString("utf8");

  const targets = Array.from(
    relXml.matchAll(/Target="([^"]*media\/[^"]+\.(?:png|jpe?g|webp))"/gi)
  ).map((m) => m[1]);

  for (const target of targets) {
    const normalized = target.replace(/^(\.\.\/)+/, "ppt/").replace(/^\/+/, "");
    const mediaEntry =
      entries.get(normalized) ||
      entries.get(`ppt/${normalized.replace(/^ppt\//, "")}`);
    if (!mediaEntry) continue;
    // Skip tiny icon/logo assets (< 12KB) and huge > 1.8MB assets
    if (mediaEntry.uncompressedSize < 12000 || mediaEntry.uncompressedSize > 1800000) {
      continue;
    }
    const imgBuf = extractZipEntry(buf, mediaEntry);
    if (!imgBuf) continue;
    const ext = path.extname(mediaEntry.name).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";
    return `data:${mime};base64,${imgBuf.toString("base64")}`;
  }
  return undefined;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing template id" }, { status: 400 });
    }

    const tpl = REAL_PPT_TEMPLATES.find((t) => t.id === id);
    if (!tpl) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const relativeUrl = tpl.downloadUrl.replace(/^\/+/, "");
    const diskPath = path.join(process.cwd(), "public", relativeUrl);
    const pdfDiskPath = path.join(
      process.cwd(),
      "public",
      "ppt-templates",
      "pdfs",
      `${tpl.id}.pdf`
    );
    const pdfUrl = fs.existsSync(pdfDiskPath)
      ? `/ppt-templates/pdfs/${tpl.id}.pdf`
      : null;

    if (!fs.existsSync(diskPath)) {
      return NextResponse.json({
        id: tpl.id,
        title: tpl.title,
        pdfUrl,
        slides: tpl.slides.map((s, idx) => ({
          page: idx + 1,
          title: s.title,
          bullets: s.bullets,
          imageUrl: idx === 0 ? tpl.thumbnailUrl ?? undefined : undefined,
        })),
      });
    }

    const buf = fs.readFileSync(diskPath);
    const entries = readZipEntries(buf);

    // Find all ppt/slides/slideN.xml sorted numerically
    const slideEntries = Array.from(entries.values())
      .filter((e) => /^ppt\/slides\/slide\d+\.xml$/i.test(e.name))
      .sort((a, b) => {
        const na = Number(a.name.match(/slide(\d+)\.xml/i)?.[1] || 0);
        const nb = Number(b.name.match(/slide(\d+)\.xml/i)?.[1] || 0);
        return na - nb;
      });

    // Cap preview at 16 slides for snappy payload while covering full deck structure
    const selected = slideEntries.slice(0, 16);
    const parsedSlides = selected.map((entry, idx) => {
      const slideNum = Number(entry.name.match(/slide(\d+)\.xml/i)?.[1] || idx + 1);
      const xmlBuf = extractZipEntry(buf, entry);
      const { title, bullets } = xmlBuf
        ? parseSlideXmlText(xmlBuf.toString("utf8"))
        : { title: "", bullets: [] };

      const extractedImg =
        idx === 0 && tpl.thumbnailUrl
          ? tpl.thumbnailUrl
          : findSlideImageDataUrl(buf, entries, slideNum);

      return {
        page: idx + 1,
        title:
          title ||
          tpl.slides[idx]?.title ||
          (idx === 0 ? tpl.title : `${tpl.category} · 第 ${idx + 1} 页`),
        bullets:
          bullets.length > 0
            ? bullets
            : tpl.slides[idx]?.bullets || [
                `源自《${tpl.title}》第 ${idx + 1} 页原版母版结构，支持在线修改或调用大模型自动填充`,
              ],
        imageUrl: extractedImg,
      };
    });

    // If legacy .ppt binary (not OOXML zip), provide rich structured slides from metadata
    const finalSlides =
      parsedSlides.length > 0
        ? parsedSlides
        : (tpl.slides.length > 0
            ? tpl.slides
            : [
                {
                  title: tpl.title,
                  bullets: [
                    `${tpl.category}专题原版课件（共 ${tpl.slideCount} 页）`,
                    "支持在线编辑每页大纲或调用大模型一键生成完整答辩内容",
                  ],
                },
                {
                  title: "研究背景与核心痛点",
                  bullets: [
                    "结合项目实际需求拆解行业/学术核心痛点",
                    "明确本次答辩的核心目标与关键交付成果",
                  ],
                },
                {
                  title: "系统架构与核心方案",
                  bullets: [
                    "阐述核心技术路线、模块划分与创新亮点",
                    "展示关键算法/工程优化方案与落地细节",
                  ],
                },
                {
                  title: "实验成果与量化验证",
                  bullets: [
                    "用基准对比数据与实测指标支撑方案价值",
                    "总结团队分工、收获体会与后续演进方向",
                  ],
                },
              ]
          ).map((s, idx) => ({
            page: idx + 1,
            title: s.title,
            bullets: s.bullets,
            imageUrl: idx === 0 ? tpl.thumbnailUrl ?? undefined : undefined,
          }));

    return NextResponse.json({
      id: tpl.id,
      title: tpl.title,
      pdfUrl,
      totalSlideCount: slideEntries.length || tpl.slideCount,
      slides: finalSlides,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "解析 PPT 失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
