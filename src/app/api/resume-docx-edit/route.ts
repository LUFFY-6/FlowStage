import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import os from "os";

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const DOCX_DIR = path.join(ROOT, "public", "resume-templates", "docx");
const ORIG_PDF_DIR = path.join(ROOT, "public", "resume-templates", "pdfs");
const EDITED_DIR = path.join(ROOT, "public", "resume-templates", "edited");
const PY_ENGINE = path.join(ROOT, "scripts", "word-docx-engine.py");
const PS_PDF = path.join(ROOT, "scripts", "word-export-pdf.ps1");

async function renderDocxToPdf(docxPath: string, pdfPath: string) {
  await execFileAsync(
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      PS_PDF,
      "-DocxPath",
      docxPath,
      "-PdfPath",
      pdfPath,
    ],
    { timeout: 30000 }
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origPdf = searchParams.get("origPdf") || "";
  const file = searchParams.get("file") || "";

  let fullPath = "";
  let safeName = "";

  if (origPdf) {
    safeName = path.basename(origPdf);
    if (!safeName.endsWith(".pdf")) {
      return NextResponse.json({ error: "非法 PDF 文件名" }, { status: 400 });
    }
    fullPath = path.join(ORIG_PDF_DIR, safeName);
  } else {
    safeName = path.basename(file);
    if (!safeName || (!safeName.endsWith(".docx") && !safeName.endsWith(".pdf"))) {
      return NextResponse.json({ error: "非法文件名" }, { status: 400 });
    }
    fullPath = path.join(EDITED_DIR, safeName);
  }

  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "文件不存在" }, { status: 404 });
  }

  const buffer = fs.readFileSync(fullPath);
  const contentType = safeName.endsWith(".pdf")
    ? "application/pdf"
    : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": safeName.endsWith(".docx")
        ? `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`
        : "inline",
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "inspect" | "inspect_visual" | "apply" | "fill_profile" | "open_local";
      templateId?: string;
      edits?: Record<string, string>;
      profile?: Record<string, unknown>;
      photoBase64?: string;
      editedFileName?: string;
    };

    const action = body.action || "inspect";
    const safeId = path.basename(body.templateId || "");

    if (action === "open_local") {
      const safeEdited = path.basename(body.editedFileName || "");
      const targetPath = safeEdited
        ? path.join(EDITED_DIR, safeEdited)
        : path.join(DOCX_DIR, `${safeId}.docx`);
      if (!fs.existsSync(targetPath)) {
        return NextResponse.json({ error: "找不到可打开的 Word 文件" }, { status: 404 });
      }
      await execFileAsync("cmd.exe", ["/c", "start", "", targetPath]);
      return NextResponse.json({ ok: true });
    }

    const srcDocx = path.join(DOCX_DIR, `${safeId}.docx`);
    if (!safeId || !fs.existsSync(srcDocx)) {
      return NextResponse.json(
        { error: `未找到原版 Word 模板：${safeId}.docx` },
        { status: 404 }
      );
    }

    if (action === "inspect_visual") {
      const { stdout } = await execFileAsync(
        "python",
        [PY_ENGINE, "inspect_visual", srcDocx],
        {
          maxBuffer: 12 * 1024 * 1024,
          env: { ...process.env, PYTHONIOENCODING: "utf-8" },
        }
      );
      const parsed = JSON.parse(stdout.trim());
      return NextResponse.json({
        templateId: safeId,
        slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      });
    }

    if (action === "inspect") {
      const { stdout } = await execFileAsync("python", [PY_ENGINE, "inspect", srcDocx], {
        maxBuffer: 12 * 1024 * 1024,
        env: { ...process.env, PYTHONIOENCODING: "utf-8" },
      });
      const parsed = JSON.parse(stdout.trim());

      // Ensure 100% real Microsoft Word rendered PDF exists for this original template (cached on disk!)
      if (!fs.existsSync(ORIG_PDF_DIR)) {
        fs.mkdirSync(ORIG_PDF_DIR, { recursive: true });
      }
      const origPdfName = `${safeId}.pdf`;
      const origPdfPath = path.join(ORIG_PDF_DIR, origPdfName);
      if (!fs.existsSync(origPdfPath)) {
        await renderDocxToPdf(srcDocx, origPdfPath);
      }

      return NextResponse.json({
        templateId: safeId,
        slots: Array.isArray(parsed.slots) ? parsed.slots : [],
        hasPhoto: Boolean(parsed.hasPhoto),
        photoPreview: parsed.photoPreview || null,
        pdfUrl: `/api/resume-docx-edit?origPdf=${encodeURIComponent(origPdfName)}`,
      });
    }

    if (action === "fill_profile") {
      if (!fs.existsSync(EDITED_DIR)) {
        fs.mkdirSync(EDITED_DIR, { recursive: true });
      }
      const stamp = Date.now();
      const outDocxName = `${safeId}-filled-${stamp}.docx`;
      const outPdfName = `${safeId}-filled-${stamp}.pdf`;
      const outDocxPath = path.join(EDITED_DIR, outDocxName);
      const outPdfPath = path.join(EDITED_DIR, outPdfName);

      const tmpPayloadPath = path.join(
        os.tmpdir(),
        `flowstage-docx-profile-${stamp}.json`
      );
      fs.writeFileSync(
        tmpPayloadPath,
        JSON.stringify(
          {
            profile: body.profile || {},
            photoBase64: body.photoBase64 || "",
          },
          null,
          2
        ),
        "utf8"
      );

      try {
        await execFileAsync(
          "python",
          [PY_ENGINE, "fill_profile", srcDocx, outDocxPath, tmpPayloadPath],
          {
            maxBuffer: 12 * 1024 * 1024,
            env: { ...process.env, PYTHONIOENCODING: "utf-8" },
          }
        );
      } finally {
        if (fs.existsSync(tmpPayloadPath)) fs.unlinkSync(tmpPayloadPath);
      }

      await renderDocxToPdf(outDocxPath, outPdfPath);

      return NextResponse.json({
        ok: true,
        editedFileName: outDocxName,
        docxUrl: `/api/resume-docx-edit?file=${encodeURIComponent(outDocxName)}`,
        pdfUrl: `/api/resume-docx-edit?file=${encodeURIComponent(outPdfName)}`,
      });
    }

    if (action === "apply") {
      if (!fs.existsSync(EDITED_DIR)) {
        fs.mkdirSync(EDITED_DIR, { recursive: true });
      }
      const stamp = Date.now();
      const outDocxName = `${safeId}-edited-${stamp}.docx`;
      const outPdfName = `${safeId}-edited-${stamp}.pdf`;
      const outDocxPath = path.join(EDITED_DIR, outDocxName);
      const outPdfPath = path.join(EDITED_DIR, outPdfName);

      const tmpEditsPath = path.join(
        os.tmpdir(),
        `flowstage-docx-edits-${stamp}.json`
      );
      fs.writeFileSync(
        tmpEditsPath,
        JSON.stringify(
          {
            edits: body.edits || {},
            photoBase64: body.photoBase64 || "",
          },
          null,
          2
        ),
        "utf8"
      );

      try {
        await execFileAsync(
          "python",
          [PY_ENGINE, "apply", srcDocx, outDocxPath, tmpEditsPath],
          {
            maxBuffer: 12 * 1024 * 1024,
            env: { ...process.env, PYTHONIOENCODING: "utf-8" },
          }
        );
      } finally {
        if (fs.existsSync(tmpEditsPath)) fs.unlinkSync(tmpEditsPath);
      }

      // Render 100% pixel-perfect real Microsoft Word PDF of the edited .docx!
      await renderDocxToPdf(outDocxPath, outPdfPath);

      return NextResponse.json({
        ok: true,
        editedFileName: outDocxName,
        docxUrl: `/api/resume-docx-edit?file=${encodeURIComponent(outDocxName)}`,
        pdfUrl: `/api/resume-docx-edit?file=${encodeURIComponent(outPdfName)}`,
      });
    }

    return NextResponse.json({ error: "不支持的操作" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Word 原版编辑引擎异常";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
