import { NextRequest, NextResponse } from "next/server";
import type { KaogongPosition } from "@/data/kaogong-data";

const globalForKaogongInbox = globalThis as unknown as {
  __flowstageKaogongInbox?: KaogongPosition[];
};

function getQueue(): KaogongPosition[] {
  if (!globalForKaogongInbox.__flowstageKaogongInbox) {
    globalForKaogongInbox.__flowstageKaogongInbox = [];
  }
  return globalForKaogongInbox.__flowstageKaogongInbox;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function normalizeIncoming(raw: Record<string, unknown>, idx: number): KaogongPosition | null {
  const title = String(raw.title || "").replace(/\s+/g, " ").trim();
  const org = String(raw.org || raw.company || "").replace(/\s+/g, " ").trim();
  if (!title && !org) return null;

  const examRaw = String(raw.examType || "");
  const examType: KaogongPosition["examType"] =
    examRaw === "国考" || examRaw === "省考" || examRaw === "选调生" || examRaw === "事业编"
      ? examRaw
      : /选调/.test(`${org} ${title}`)
      ? "选调生"
      : /事业|医院|中学|学院|中心|编外/.test(`${org} ${title}`)
      ? "事业编"
      : /税务|海关|铁路公安|统计局调查|金融监管|中央|国家/.test(`${org} ${title}`)
      ? "国考"
      : "省考";

  const degRaw = String(raw.degreeReq || "");
  const degreeReq: KaogongPosition["degreeReq"] = /硕士|研究生/.test(degRaw)
    ? "硕士及以上"
    : /大专|专科/.test(degRaw)
    ? "大专及以上"
    : "本科及以上";

  const headcountNum = Number(String(raw.headcount || "").replace(/[^\d]/g, ""));
  const sourceUrl = String(raw.sourceUrl || raw.url || "").trim() || undefined;
  const positionCode = String(raw.positionCode || "").trim() || undefined;
  const majorReq = String(raw.majorReq || "").trim() || "详见原网页职位要求";
  const region = String(raw.region || "").trim() || "全国多省";
  const workExpReq = String(raw.workExpReq || "").trim() || "无限制";
  const sourceName = String(raw.source || "外部公考网站").trim();
  const note = String(raw.note || raw.snippet || "").trim();

  return {
    id: `kg-bm-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    positionCode,
    department: String(raw.department || "").trim() || undefined,
    examType,
    org: org || title.slice(0, 28),
    title: title || org,
    region,
    majorReq,
    degreeReq,
    partyRequired: Boolean(raw.partyRequired) || /中共党员/.test(`${majorReq} ${note}`),
    freshGradOnly: Boolean(raw.freshGradOnly) || /仅限应届|应届毕业生/.test(`${title} ${note}`),
    workExpReq,
    headcount: Number.isFinite(headcountNum) && headcountNum > 0 ? headcountNum : undefined,
    scoreScale: "200分制",
    entryMin: 0,
    entryAvg: 0,
    entryMax: 0,
    scoreRangeNote: note ? note.slice(0, 120) : `书签插件实采自 ${sourceName}`,
    compRatio: "插件实采",
    heatLevel: "适中",
    sourceType: "official",
    sourceUrl,
    sourceNote: `书签插件实时采集 · ${sourceName}`,
    fetchedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
    highlights: [
      `来源渠道：${sourceName}`,
      ...(positionCode ? [`官方职位代码：${positionCode}`] : []),
      ...(note ? [note.slice(0, 160)] : ["可点击右下角「直达官方/原网页」核对完整公告"]),
    ],
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const addParam = req.nextUrl.searchParams.get("add");
  if (addParam) {
    try {
      const parsed = JSON.parse(addParam);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const queue = getQueue();
      let added = 0;
      for (let i = 0; i < Math.min(list.length, 80); i++) {
        const item = normalizeIncoming(list[i] as Record<string, unknown>, i);
        if (!item) continue;
        const dup = queue.some(
          (x) =>
            (item.positionCode && x.positionCode === item.positionCode) ||
            (x.title === item.title && x.org === item.org)
        );
        if (!dup) {
          queue.unshift(item);
          added++;
        }
      }
      if (queue.length > 200) queue.length = 200;
      return NextResponse.json({ ok: true, added }, { headers: CORS_HEADERS });
    } catch {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400, headers: CORS_HEADERS });
    }
  }

  return NextResponse.json(
    { ok: true, items: getQueue() },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawText = await req.text();
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed?.items)
      ? parsed.items
      : Array.isArray(parsed)
      ? parsed
      : [parsed];

    const queue = getQueue();
    let added = 0;
    for (let i = 0; i < Math.min(list.length, 100); i++) {
      const item = normalizeIncoming(list[i] as Record<string, unknown>, i);
      if (!item) continue;
      const dup = queue.some(
        (x) =>
          (item.positionCode && x.positionCode === item.positionCode) ||
          (x.title === item.title && x.org === item.org)
      );
      if (!dup) {
        queue.unshift(item);
        added++;
      }
    }
    if (queue.length > 200) queue.length = 200;
    return NextResponse.json({ ok: true, added, total: queue.length }, { headers: CORS_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "无法解析回传岗位数据" },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}

export async function DELETE() {
  globalForKaogongInbox.__flowstageKaogongInbox = [];
  return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
}
