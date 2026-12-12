import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import os from "os";
import {
  cleanJobDescription,
  isSingleJobDetailPage,
} from "@/lib/job-jd-cleaner";

interface InboxJob {
  id: string;
  title: string;
  company: string;
  salary: string;
  source: string;
  url?: string;
  jd: string;
  collectedAt: string;
}

const INBOX_FILE = path.join(os.tmpdir(), "flowstage-job-inbox-v1.json");

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Private-Network": "true",
  "Cache-Control": "no-store",
};

function readInbox(): InboxJob[] {
  try {
    if (!fs.existsSync(INBOX_FILE)) return [];
    const raw = fs.readFileSync(INBOX_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InboxJob[]) : [];
  } catch {
    return [];
  }
}

function writeInbox(items: InboxJob[]) {
  fs.writeFileSync(INBOX_FILE, JSON.stringify(items), "utf8");
}

const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

function saveIncomingJob(
  data: Partial<InboxJob>
): { job: InboxJob | null; rejectedReason?: string } {
  const title = String(data.title || "").trim();
  const rawJd = String(data.jd || "").trim();
  const url = data.url ? String(data.url).trim() : undefined;
  if (!title && !rawJd) return { job: null, rejectedReason: "空的岗位信息" };

  const pageCheck = isSingleJobDetailPage({ url, title, jd: rawJd });
  if (!pageCheck.ok) {
    return { job: null, rejectedReason: pageCheck.reason };
  }

  const cleanedJd = cleanJobDescription(rawJd);
  if (!cleanedJd && !title) {
    return { job: null, rejectedReason: "清洗后未提取到有效岗位职责或要求" };
  }

  const existing = readInbox();
  const newItem: InboxJob = {
    id: `inbox-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || "未命名岗位",
    company: String(data.company || "目标企业").trim(),
    salary: String(data.salary || "薪资见JD").trim(),
    source: String(data.source || "招聘平台").trim(),
    url,
    jd: cleanedJd || title,
    collectedAt: new Date().toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  // Avoid duplicate URL spam within the same batch
  const deduped = existing.filter(
    (x) => !(x.url && newItem.url && x.url === newItem.url)
  );
  writeInbox([newItem, ...deduped].slice(0, 30));
  return { job: newItem };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const addPayload = searchParams.get("add");

  // Bulletproof 1x1 GIF beacon fallback for strict-CSP sites (never opens or switches tabs!)
  if (addPayload) {
    try {
      const data = JSON.parse(addPayload) as Partial<InboxJob>;
      saveIncomingJob(data);
    } catch {
      // ignore malformed
    }
    return new NextResponse(TRANSPARENT_GIF, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "image/gif",
      },
    });
  }

  const items = readInbox();
  return NextResponse.json({ jobs: items }, { headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  try {
    // Support both application/json and text/plain (CORS-safelisted no-cors bookmarklet payload)
    const rawText = await request.text();
    const data = JSON.parse(rawText) as Partial<InboxJob>;
    const { job: saved, rejectedReason } = saveIncomingJob(data);

    if (!saved) {
      return NextResponse.json(
        { error: rejectedReason || "空的岗位信息" },
        { status: rejectedReason ? 422 : 400, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, count: readInbox().length, job: saved },
      { headers: CORS_HEADERS }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "接收岗位失败";
    return NextResponse.json(
      { error: msg },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}

export async function DELETE() {
  try {
    writeInbox([]);
    return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500, headers: CORS_HEADERS });
  }
}
