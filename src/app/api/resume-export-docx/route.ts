import { NextResponse } from "next/server";
import type { ResumeProfile } from "@/data/mocks/resume-mock";
import {
  generateResumeDocxBuffer,
  type ResumeDensity,
} from "@/lib/docx-resume-generator";

import type { ResumeMode } from "@/lib/resume-mode-config";

interface ExportDocxBody {
  resumeMode?: ResumeMode;
  profile: ResumeProfile;
  templateId?: string;
  density?: ResumeDensity;
  accentOverride?: string;
  fileName?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ExportDocxBody;
    if (!body?.profile) {
      return NextResponse.json({ error: "缺少简历数据" }, { status: 400 });
    }

    const buffer = await generateResumeDocxBuffer({
      profile: body.profile,
      templateId: body.templateId,
      density: body.density || "standard",
      accentOverride: body.accentOverride,
      resumeMode: body.resumeMode,
    });

    const baseName = (
      body.fileName ||
      `${body.profile.name?.trim() || "我的简历"}-${body.profile.targetRole?.trim() || "精修版"}`
    )
      .replace(/[\\/:*?"<>|]/g, "_")
      .slice(0, 60);

    const encodedName = encodeURIComponent(`${baseName}.docx`);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Length": String(buffer.length),
        "Content-Disposition": `attachment; filename="resume.docx"; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "生成 Word 简历失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
