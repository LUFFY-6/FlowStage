import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import os from "os";
import { REAL_PPT_TEMPLATES } from "@/data/real-ppt-templates";

const execFileAsync = promisify(execFile);

interface PptEditSlot {
  slideIndex: number;
  shapePath: string;
  shapeName?: string;
  newText: string;
}

interface PptEditBody {
  action: "blueprint" | "inspect" | "apply" | "open_local";
  templateId: string;
  sessionId?: string;
  edits?: PptEditSlot[];
  keepSlides?: number[];
  speakerNotes?: Record<string, string>;
}

interface BlueprintCacheShape {
  shapePath: string;
  shapeName?: string;
  text: string;
  fontSize: number;
  maxChars: number;
  leftPct?: number;
  topPct?: number;
  roleHint?: string;
}

interface BlueprintSlide {
  slideIndex: number;
  role: string;
  shapeCount: number;
  shapes: BlueprintCacheShape[];
}

interface TemplateBlueprint {
  templateId: string;
  totalSlides: number;
  recommendedSlideIndices: number[];
  slides: BlueprintSlide[];
}

let blueprintsCache: Record<string, TemplateBlueprint> | null = null;

function loadBlueprints(): Record<string, TemplateBlueprint> {
  if (blueprintsCache) return blueprintsCache;
  const bpPath = path.join(process.cwd(), "scripts", "ppt-template-blueprints.json");
  if (fs.existsSync(bpPath)) {
    try {
      blueprintsCache = JSON.parse(fs.readFileSync(bpPath, "utf8")) as Record<
        string,
        TemplateBlueprint
      >;
      return blueprintsCache;
    } catch {
      return {};
    }
  }
  return {};
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawFile = searchParams.get("file") || "";
    const download = searchParams.get("download") === "1";
    const safeName = path.basename(rawFile);
    if (!/^[a-zA-Z0-9_-]+\.(pdf|pptx)$/i.test(safeName)) {
      return NextResponse.json({ error: "非法文件名" }, { status: 400 });
    }

    const editedDir = path.join(process.cwd(), "public", "ppt-templates", "edited");
    const diskPath = path.join(editedDir, safeName);
    if (!fs.existsSync(diskPath)) {
      return NextResponse.json({ error: "文件不存在" }, { status: 404 });
    }

    const buf = fs.readFileSync(diskPath);
    const isPdf = safeName.toLowerCase().endsWith(".pdf");
    const contentType = isPdf
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.presentationml.presentation";

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buf.length),
        "Cache-Control": "no-store, must-revalidate",
        "Content-Disposition": download
          ? `attachment; filename="${safeName}"`
          : `inline; filename="${safeName}"`,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "读取文件失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PptEditBody;
    const {
      action,
      templateId,
      edits = [],
      keepSlides,
      speakerNotes,
    } = body;

    const tpl = REAL_PPT_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) {
      return NextResponse.json({ error: "未找到对应 PPT 模板" }, { status: 404 });
    }

    const origFilePath = path.join(
      process.cwd(),
      "public",
      tpl.downloadUrl.replace(/^\/+/, "")
    );
    if (!fs.existsSync(origFilePath)) {
      return NextResponse.json(
        { error: "原版 PPT 文件不存在" },
        { status: 404 }
      );
    }

    const origPdfDisk = path.join(
      process.cwd(),
      "public",
      "ppt-templates",
      "pdfs",
      `${tpl.id}.pdf`
    );
    const origPdfUrl = fs.existsSync(origPdfDisk)
      ? `/ppt-templates/pdfs/${tpl.id}.pdf`
      : null;

    // Instant 0ms pre-analyzed blueprint lookup!
    if (action === "blueprint" || (action === "inspect" && !body.sessionId)) {
      const bpMap = loadBlueprints();
      const bp = bpMap[tpl.id];
      if (bp) {
        return NextResponse.json({
          source: "preanalyzed-blueprint",
          totalSlides: bp.totalSlides,
          recommendedSlideIndices: bp.recommendedSlideIndices,
          slides: bp.slides,
          pdfUrl: origPdfUrl,
          pptxUrl: tpl.downloadUrl,
        });
      }
      if (action === "blueprint") {
        return NextResponse.json(
          { error: "该模板尚未生成蓝图" },
          { status: 404 }
        );
      }
    }

    const scriptPath = path.join(process.cwd(), "scripts", "ppt-com-engine.ps1");
    if (!fs.existsSync(scriptPath)) {
      return NextResponse.json(
        { error: "缺少 PowerPoint COM 编辑脚本" },
        { status: 500 }
      );
    }

    const editedDir = path.join(process.cwd(), "public", "ppt-templates", "edited");
    if (!fs.existsSync(editedDir)) {
      fs.mkdirSync(editedDir, { recursive: true });
    }

    const cacheDir = path.join(os.tmpdir(), "flowstage-ppt-cache");
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }

    if (action === "inspect") {
      const safeSession = body.sessionId ? sanitizeId(body.sessionId) : "";
      const sessionPptx = safeSession
        ? path.join(editedDir, `${safeSession}.pptx`)
        : "";
      const targetSource =
        sessionPptx && fs.existsSync(sessionPptx) ? sessionPptx : origFilePath;

      const outJsonPath = path.join(
        cacheDir,
        `inspect-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
      );

      await execFileAsync(
        "powershell.exe",
        [
          "-NoProfile",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          scriptPath,
          "-Mode",
          "inspect",
          "-SourcePath",
          targetSource,
          "-OutJsonPath",
          outJsonPath,
        ],
        { timeout: 60000, windowsHide: true }
      );

      const parsed = JSON.parse(fs.readFileSync(outJsonPath, "utf8"));
      try {
        fs.unlinkSync(outJsonPath);
      } catch {
        // ignore
      }

      const pdfUrl =
        safeSession && fs.existsSync(path.join(editedDir, `${safeSession}.pdf`))
          ? `/api/ppt-edit?file=${encodeURIComponent(`${safeSession}.pdf`)}`
          : origPdfUrl;

      return NextResponse.json({
        ...parsed,
        pdfUrl,
        pptxUrl:
          safeSession && fs.existsSync(sessionPptx)
            ? `/api/ppt-edit?file=${encodeURIComponent(`${safeSession}.pptx`)}&download=1`
            : tpl.downloadUrl,
      });
    }

    if (action === "apply") {
      if (!Array.isArray(edits) || edits.length === 0) {
        return NextResponse.json(
          { error: "没有需要应用的修改内容" },
          { status: 400 }
        );
      }

      // Whenever keepSlides trimming is requested, ALWAYS start fresh from origFilePath so slide indices match the blueprint!
      const isTrimmedRewrite = Array.isArray(keepSlides) && keepSlides.length > 0;
      const safeSession =
        (!isTrimmedRewrite && body.sessionId && sanitizeId(body.sessionId)) ||
        `${tpl.id}-${Date.now()}`;
      const existingSessionPptx = path.join(editedDir, `${safeSession}.pptx`);
      const sourceToEdit =
        !isTrimmedRewrite && fs.existsSync(existingSessionPptx)
          ? existingSessionPptx
          : origFilePath;

      const outPptxPath = path.join(editedDir, `${safeSession}.pptx`);
      const outPdfPath = path.join(editedDir, `${safeSession}.pdf`);
      const editsJsonPath = path.join(
        cacheDir,
        `edits-${safeSession}-${Date.now()}.json`
      );
      const outJsonPath = path.join(
        cacheDir,
        `apply-${safeSession}-${Date.now()}.json`
      );

      const payload = {
        edits,
        keepSlides: isTrimmedRewrite ? keepSlides : [],
        speakerNotes: speakerNotes || {},
      };
      fs.writeFileSync(editsJsonPath, JSON.stringify(payload), "utf8");

      try {
        await execFileAsync(
          "powershell.exe",
          [
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            scriptPath,
            "-Mode",
            "apply",
            "-SourcePath",
            sourceToEdit,
            "-EditsJsonPath",
            editsJsonPath,
            "-OutPptxPath",
            outPptxPath,
            "-OutPdfPath",
            outPdfPath,
            "-OutJsonPath",
            outJsonPath,
          ],
          { timeout: 120000, windowsHide: true }
        );
      } finally {
        try {
          fs.unlinkSync(editsJsonPath);
        } catch {
          // ignore
        }
      }

      const result = fs.existsSync(outJsonPath)
        ? JSON.parse(fs.readFileSync(outJsonPath, "utf8"))
        : { ok: true, applied: edits.length, trimmed: 0, slides: tpl.slideCount };
      try {
        if (fs.existsSync(outJsonPath)) fs.unlinkSync(outJsonPath);
      } catch {
        // ignore
      }

      return NextResponse.json({
        ok: true,
        sessionId: safeSession,
        applied: result.applied ?? edits.length,
        trimmed: result.trimmed ?? 0,
        finalSlides: result.slides ?? tpl.slideCount,
        pptxUrl: `/api/ppt-edit?file=${encodeURIComponent(`${safeSession}.pptx`)}&download=1`,
        pdfUrl: `/api/ppt-edit?file=${encodeURIComponent(`${safeSession}.pdf`)}`,
        diskPath: outPptxPath,
        version: Date.now(),
      });
    }

    if (action === "open_local") {
      const safeSession = body.sessionId ? sanitizeId(body.sessionId) : "";
      const targetPptx =
        safeSession && fs.existsSync(path.join(editedDir, `${safeSession}.pptx`))
          ? path.join(editedDir, `${safeSession}.pptx`)
          : origFilePath;

      await execFileAsync(
        "powershell.exe",
        [
          "-NoProfile",
          "-Command",
          `Start-Process -FilePath '${targetPptx.replace(/'/g, "''")}'`,
        ],
        { timeout: 10000, windowsHide: true }
      );
      return NextResponse.json({ ok: true, opened: targetPptx });
    }

    return NextResponse.json({ error: "不支持的操作类型" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "原版 PPT 编辑处理失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
