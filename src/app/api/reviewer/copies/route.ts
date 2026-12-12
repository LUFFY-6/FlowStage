import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { readVerifiedSessionFromRequest } from "@/lib/security/session-auth";
import {
  createDefenseDemoCase,
  createInterviewDemoCase,
  createKaoyanDemoCase,
} from "@/lib/practice-case/demo-cases";
import type { PracticeCase } from "@/lib/practice-case/types";

export type ReviewerSampleKey = "defense" | "interview" | "kaoyan";

const COPIES_DIR = path.join(process.cwd(), ".data", "reviewer-copies");

function isSampleKey(val: unknown): val is ReviewerSampleKey {
  return val === "defense" || val === "interview" || val === "kaoyan";
}

function buildPristineTemplate(
  sampleKey: ReviewerSampleKey,
  ownerId: string
): PracticeCase {
  if (sampleKey === "interview") return createInterviewDemoCase(ownerId);
  if (sampleKey === "kaoyan") return createKaoyanDemoCase(ownerId);
  return createDefenseDemoCase(ownerId);
}

function filePathForReviewer(ownerId: string): string {
  const safe = ownerId.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
  return path.join(COPIES_DIR, `${safe}.json`);
}

async function readReviewerStore(
  ownerId: string
): Promise<Partial<Record<ReviewerSampleKey, PracticeCase>>> {
  try {
    const raw = await fs.readFile(filePathForReviewer(ownerId), "utf8");
    const parsed = JSON.parse(raw) as Partial<Record<ReviewerSampleKey, PracticeCase>>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeReviewerStore(
  ownerId: string,
  store: Partial<Record<ReviewerSampleKey, PracticeCase>>
): Promise<void> {
  await fs.mkdir(COPIES_DIR, { recursive: true });
  const target = filePathForReviewer(ownerId);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tmp, target);
}

function requireReviewer(request: Request) {
  const session = readVerifiedSessionFromRequest(request);
  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "unauthorized", message: "请先使用评审账号登录。" },
        { status: 401 }
      ),
    };
  }
  if (session.role !== "reviewer") {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          ok: false,
          error: "forbidden_reviewer_only",
          message: "评审样例副本仅对已认证评审账号开放，普通用户请上传本人材料。",
        },
        { status: 403 }
      ),
    };
  }
  return { ok: true as const, session };
}

/**
 * Per-Reviewer Isolated Sample Copies Endpoint
 * - Strictly requires verified reviewer session (401/403 otherwise).
 * - Each reviewer owns an isolated copy under .data/reviewer-copies/<ownerId>.json.
 * - Original read-only templates are never mutated; resetting only resets this reviewer's copy.
 */
export async function GET(request: Request) {
  const auth = requireReviewer(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const requested = searchParams.get("sample");
  const store = await readReviewerStore(auth.session.ownerId);

  if (requested) {
    if (!isSampleKey(requested)) {
      return NextResponse.json(
        { ok: false, error: "invalid_sample_key" },
        { status: 400 }
      );
    }
    const copy =
      store[requested] ?? buildPristineTemplate(requested, auth.session.ownerId);
    return NextResponse.json({
      ok: true,
      ownerId: auth.session.ownerId,
      reviewerName: auth.session.name,
      sampleKey: requested,
      practiceCase: { ...copy, owner: auth.session.ownerId, isDemoSample: true, sampleKey: requested },
    });
  }

  const keys: ReviewerSampleKey[] = ["defense", "interview", "kaoyan"];
  const copies = Object.fromEntries(
    keys.map((k) => {
      const c = store[k] ?? buildPristineTemplate(k, auth.session.ownerId);
      return [
        k,
        {
          sampleKey: k,
          title: c.title,
          subtitle: c.subtitle,
          scenario: c.scenario,
          turnCount: c.turns.length,
          retakeCount: c.retakes.length,
          updatedAt: c.updatedAt,
          customized: Boolean(store[k]),
        },
      ];
    })
  );

  return NextResponse.json({
    ok: true,
    ownerId: auth.session.ownerId,
    reviewerName: auth.session.name,
    copies,
  });
}

export async function POST(request: Request) {
  const auth = requireReviewer(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      sampleKey?: string;
      practiceCase?: PracticeCase;
    };
    if (!isSampleKey(body.sampleKey) || !body.practiceCase) {
      return NextResponse.json(
        { ok: false, error: "invalid_copy_payload" },
        { status: 400 }
      );
    }

    const store = await readReviewerStore(auth.session.ownerId);
    const savedCopy: PracticeCase = {
      ...body.practiceCase,
      owner: auth.session.ownerId,
      isDemoSample: true,
      sampleKey: body.sampleKey,
      updatedAt: new Date().toISOString(),
    };
    store[body.sampleKey] = savedCopy;
    await writeReviewerStore(auth.session.ownerId, store);

    return NextResponse.json({
      ok: true,
      ownerId: auth.session.ownerId,
      sampleKey: body.sampleKey,
      updatedAt: savedCopy.updatedAt,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "save_copy_failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = requireReviewer(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const sample = searchParams.get("sample");
  if (!isSampleKey(sample)) {
    return NextResponse.json(
      { ok: false, error: "invalid_sample_key" },
      { status: 400 }
    );
  }

  const store = await readReviewerStore(auth.session.ownerId);
  delete store[sample];
  await writeReviewerStore(auth.session.ownerId, store);

  const fresh = buildPristineTemplate(sample, auth.session.ownerId);
  return NextResponse.json({
    ok: true,
    reset: true,
    ownerId: auth.session.ownerId,
    sampleKey: sample,
    practiceCase: fresh,
  });
}
