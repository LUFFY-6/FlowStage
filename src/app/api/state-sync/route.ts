import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { readVerifiedSessionFromRequest } from "@/lib/security/session-auth";

const DATA_DIR = path.join(process.cwd(), ".data");
const STATE_FILE = path.join(DATA_DIR, "flowstage-state.json");

interface SyncedAccountState {
  ownerId: string;
  version: number;
  lastRequestId?: string;
  workflowTrack?: string;
  resume?: unknown;
  jdText?: string;
  replayHistory?: unknown[];
  practiceCases?: unknown[];
  updatedAt: string;
}

type StateStore = Record<string, SyncedAccountState>;

async function readStore(): Promise<StateStore> {
  try {
    const raw = await fs.readFile(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as StateStore;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeStore(store: StateStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${STATE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tmpFile, STATE_FILE);
}

/**
 * Owner-isolated, version-checked state sync endpoint.
 * NEVER trusts client-supplied scope query/body; owner is derived strictly from HMAC-signed session cookie.
 * Guests use browser localStorage only; demo samples load from read-only /api/demo-case.
 */
export async function GET(request: Request) {
  const session = readVerifiedSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      {
        ok: false,
        error: "unauthorized_session",
        message: "访客模式仅使用浏览器本地存储；云同步需先建立签名会话。",
      },
      { status: 401 }
    );
  }

  const store = await readStore();
  const record = store[session.ownerId] ?? null;

  return NextResponse.json({
    ok: true,
    ownerId: session.ownerId,
    version: record?.version ?? 0,
    state: record,
  });
}

export async function POST(request: Request) {
  const session = readVerifiedSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      {
        ok: false,
        error: "unauthorized_session",
        message: "未验证签名会话，禁止读写服务端私人档案。",
      },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      expectedVersion?: number;
      requestId?: string;
      state?: {
        workflowTrack?: string;
        resume?: unknown;
        jdText?: string;
        replayHistory?: unknown[];
        practiceCases?: unknown[];
      };
    };

    if (!body.state || typeof body.state !== "object") {
      return NextResponse.json(
        { ok: false, error: "missing_state" },
        { status: 400 }
      );
    }

    const store = await readStore();
    const existing = store[session.ownerId];
    const currentVersion = existing?.version ?? 0;

    // Deduplicate retried submissions with identical requestId
    const requestId =
      typeof body.requestId === "string" ? body.requestId.trim().slice(0, 80) : "";
    if (requestId && existing?.lastRequestId === requestId) {
      return NextResponse.json({
        ok: true,
        deduplicated: true,
        ownerId: session.ownerId,
        version: currentVersion,
        updatedAt: existing.updatedAt,
      });
    }

    // Optimistic concurrency guard: reject stale writes so old versions never overwrite newer ones
    if (
      typeof body.expectedVersion === "number" &&
      body.expectedVersion < currentVersion
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "version_conflict",
          currentVersion,
          expectedVersion: body.expectedVersion,
          message: "检测到更新的档案版本，已阻止旧版本覆盖，请先拉取最新状态。",
        },
        { status: 409 }
      );
    }

    const nextVersion = currentVersion + 1;
    const nowIso = new Date().toISOString();

    store[session.ownerId] = {
      ownerId: session.ownerId,
      version: nextVersion,
      lastRequestId: requestId || existing?.lastRequestId,
      workflowTrack:
        typeof body.state.workflowTrack === "string"
          ? body.state.workflowTrack
          : existing?.workflowTrack,
      resume: body.state.resume ?? existing?.resume,
      jdText:
        typeof body.state.jdText === "string"
          ? body.state.jdText.slice(0, 12000)
          : existing?.jdText,
      replayHistory: Array.isArray(body.state.replayHistory)
        ? body.state.replayHistory.slice(0, 20)
        : existing?.replayHistory,
      practiceCases: Array.isArray(body.state.practiceCases)
        ? body.state.practiceCases.slice(0, 12)
        : existing?.practiceCases,
      updatedAt: nowIso,
    };

    await writeStore(store);

    return NextResponse.json({
      ok: true,
      ownerId: session.ownerId,
      version: nextVersion,
      updatedAt: nowIso,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "persist_failed" },
      { status: 500 }
    );
  }
}
