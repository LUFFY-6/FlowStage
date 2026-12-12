import { NextResponse } from "next/server";
import { readVerifiedSessionFromRequest } from "@/lib/security/session-auth";
import {
  DEMO_DEFENSE_CASE_ID,
  DEMO_INTERVIEW_CASE_ID,
  DEMO_KAOYAN_CASE_ID,
  createDefenseDemoCase,
  createInterviewDemoCase,
  createKaoyanDemoCase,
  getDemoCaseById,
} from "@/lib/practice-case/demo-cases";

/**
 * Reviewer-Only Read-Only Sample Template Endpoint
 * Strictly requires a verified server session with role === "reviewer" (401/403 otherwise).
 * Ordinary users upload their own materials; reviewers get isolated per-reviewer copies via /api/reviewer/copies.
 */
export async function GET(request: Request) {
  const session = readVerifiedSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      {
        ok: false,
        error: "unauthorized",
        message: "评审样例仅限登录后的评审账号访问。",
      },
      { status: 401 }
    );
  }
  if (session.role !== "reviewer") {
    return NextResponse.json(
      {
        ok: false,
        error: "forbidden_reviewer_only",
        message: "当前为普通用户账号，请上传本人材料进行演练；评审样例仅对评审账号开放。",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const list = searchParams.get("list");

  if (list === "1") {
    const defense = createDefenseDemoCase(session.ownerId);
    const interview = createInterviewDemoCase(session.ownerId);
    const kaoyan = createKaoyanDemoCase(session.ownerId);
    return NextResponse.json({
      ok: true,
      readOnly: true,
      reviewerId: session.ownerId,
      items: [
        {
          id: DEMO_DEFENSE_CASE_ID,
          sampleKey: "defense",
          scenario: defense.scenario,
          title: defense.title,
          subtitle: defense.subtitle,
          isDemoSample: true,
        },
        {
          id: DEMO_INTERVIEW_CASE_ID,
          sampleKey: "interview",
          scenario: interview.scenario,
          title: interview.title,
          subtitle: interview.subtitle,
          isDemoSample: true,
        },
        {
          id: DEMO_KAOYAN_CASE_ID,
          sampleKey: "kaoyan",
          scenario: kaoyan.scenario,
          title: kaoyan.title,
          subtitle: kaoyan.subtitle,
          isDemoSample: true,
        },
      ],
    });
  }

  const demoCase = getDemoCaseById(id, session.ownerId);
  return NextResponse.json({
    ok: true,
    readOnly: true,
    reviewerId: session.ownerId,
    demoCase,
  });
}
