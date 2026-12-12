import { NextResponse } from "next/server";
import {
  buildClearSessionCookieHeader,
  buildSessionSetCookieHeader,
  createSessionToken,
  readVerifiedSessionFromRequest,
  sanitizeOwnerId,
} from "@/lib/security/session-auth";

export async function GET(request: Request) {
  const session = readVerifiedSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({
      authenticated: false,
      ownerId: null,
      name: null,
      role: null,
      storageMode: "guest_local_only",
    });
  }
  return NextResponse.json({
    authenticated: true,
    ownerId: session.ownerId,
    name: session.name,
    role: session.role,
    storageMode: "signed_session_cloud_sync",
  });
}

/**
 * Regular user local-account session sync.
 * SECURITY INVARIANT: This endpoint NEVER issues role === "reviewer".
 * Reviewer sessions can ONLY be issued by POST /api/auth/login after server-side credential verification.
 */
export async function POST(request: Request) {
  try {
    // If already holding a verified reviewer session, preserve it without downgrading
    const existing = readVerifiedSessionFromRequest(request);
    if (existing?.role === "reviewer") {
      return NextResponse.json({
        ok: true,
        ownerId: existing.ownerId,
        name: existing.name,
        role: existing.role,
        storageMode: "signed_session_cloud_sync",
      });
    }

    const body = (await request.json()) as {
      ownerId?: string;
      name?: string;
    };
    const rawOwner = String(body.ownerId || "").trim();
    if (!rawOwner || rawOwner === "guest" || rawOwner === "demo") {
      return NextResponse.json(
        { ok: false, error: "guest_uses_local_storage_only" },
        { status: 400 }
      );
    }
    const ownerId = sanitizeOwnerId(rawOwner);
    const name = String(body.name || "学员").trim().slice(0, 48);
    const token = createSessionToken({ ownerId, name, role: "user" });

    const res = NextResponse.json({
      ok: true,
      ownerId,
      name,
      role: "user" as const,
      storageMode: "signed_session_cloud_sync",
    });
    res.headers.set(
      "Set-Cookie",
      buildSessionSetCookieHeader(token, undefined, request)
    );
    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid_session_request" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authenticated: false });
  res.headers.set("Set-Cookie", buildClearSessionCookieHeader());
  return res;
}
