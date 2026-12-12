import { NextResponse } from "next/server";
import {
  registerRegularUser,
  verifyRegularUserCredentials,
  verifyReviewerCredentials,
} from "@/lib/security/reviewer-auth";
import {
  buildSessionSetCookieHeader,
  createSessionToken,
} from "@/lib/security/session-auth";

/**
 * Server-Verified Authentication Endpoint
 * - Verifies independent reviewer accounts or invite codes strictly from server env config.
 * - Verifies/registers ordinary users with scrypt password hashing in server-side .data/users.json.
 * - Issues HMAC-SHA256 signed HttpOnly cookie carrying verified { ownerId, name, role }.
 * - Never logs raw credentials or leaks account existence.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "login" | "register";
      identifier?: string;
      password?: string;
      name?: string;
      inviteCode?: string;
    };

    const action = body.action === "register" ? "register" : "login";
    const identifier = String(body.identifier || "").trim();
    const password = String(body.password || "");
    const inviteCode = String(body.inviteCode || "").trim();

    if (action === "register") {
      const reg = await registerRegularUser({
        identifier,
        password,
        name: String(body.name || ""),
      });
      if (!reg.ok) {
        return NextResponse.json({ ok: false, error: reg.error }, { status: 400 });
      }
      const token = createSessionToken({
        ownerId: reg.ownerId,
        name: reg.name,
        role: "user",
      });
      const res = NextResponse.json({
        ok: true,
        user: {
          id: reg.ownerId,
          ownerId: reg.ownerId,
          name: reg.name,
          identifier: reg.identifier,
          role: "user" as const,
        },
      });
      res.headers.set(
        "Set-Cookie",
        buildSessionSetCookieHeader(token, undefined, request)
      );
      return res;
    }

    // 1. Check server-configured independent reviewer credentials / invite code first
    const reviewerCheck = verifyReviewerCredentials({
      identifier,
      password,
      inviteCode,
    });
    if (reviewerCheck.ok) {
      const token = createSessionToken({
        ownerId: reviewerCheck.ownerId,
        name: reviewerCheck.name,
        role: "reviewer",
      });
      const res = NextResponse.json({
        ok: true,
        user: {
          id: reviewerCheck.ownerId,
          ownerId: reviewerCheck.ownerId,
          name: reviewerCheck.name,
          identifier,
          role: "reviewer" as const,
        },
      });
      res.headers.set(
        "Set-Cookie",
        buildSessionSetCookieHeader(token, undefined, request)
      );
      return res;
    }

    // 2. Otherwise verify regular user account
    const userCheck = await verifyRegularUserCredentials({
      identifier,
      password,
    });
    if (!userCheck.ok) {
      return NextResponse.json(
        { ok: false, error: "账号或密码不正确（评审专家请使用分配的独立评审账号登录）" },
        { status: 401 }
      );
    }

    const token = createSessionToken({
      ownerId: userCheck.ownerId,
      name: userCheck.name,
      role: "user",
    });
    const res = NextResponse.json({
      ok: true,
      user: {
        id: userCheck.ownerId,
        ownerId: userCheck.ownerId,
        name: userCheck.name,
        identifier: userCheck.identifier,
        role: "user" as const,
      },
    });
    res.headers.set(
      "Set-Cookie",
      buildSessionSetCookieHeader(token, undefined, request)
    );
    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: "登录请求格式无效" },
      { status: 400 }
    );
  }
}
