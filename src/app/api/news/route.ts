import { NextRequest, NextResponse } from "next/server";
import {
  fetchTrackLiveNews,
  isValidNewsTrack,
  type NewsTrackId,
} from "@/lib/live-news-fetcher";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawTrack = searchParams.get("track") || "kaogong";
    const track: NewsTrackId = isValidNewsTrack(rawTrack) ? rawTrack : "kaogong";
    const limit = Number(searchParams.get("limit")) || 24;
    const refresh = searchParams.get("refresh") === "1" || searchParams.get("refresh") === "true";

    const data = await fetchTrackLiveNews(track, { limit, refresh });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "实时资讯抓取失败",
        items: [],
        sourcesStatus: [],
      },
      { status: 500 }
    );
  }
}
