import { describe, expect, it } from "vitest";
import {
  createAbroadCaseFromStatement,
  createBaoyanCaseFromProfile,
  createCareerCaseFromResumeAndJd,
  createDefenseDemoCase,
  createInterviewDemoCase,
  createKaogongCaseFromPosition,
  createKaoyanCaseFromProgram,
} from "@/lib/practice-case/demo-cases";
import {
  auditSlidesAgainstDocuments,
  buildRetakeComparison,
  createUserPracticeCase,
  evaluateJudgeAnswerDeterministic,
} from "@/lib/practice-case/claim-auditor";
import { SCENARIO_UI_COPY } from "@/lib/practice-case/types";
import { runBoundedJudgeTurn } from "@/lib/agent/bounded-judge-runner";
import {
  buildRagDocument,
  indexDocumentEmbeddings,
  retrieveRagChunksDualMode,
  SAMPLE_RAG_DOCUMENTS,
} from "@/lib/algorithms/personal-rag-engine";
import { executeFlowStageMcpTool } from "@/lib/mcp/flowstage-tools";
import { getKaoyanCoverageStats } from "@/lib/kaoyan-coverage";
import { getKaoyanCutoffs } from "@/data/universities-985-211";
import { KAOGONG_POSITIONS } from "@/data/kaogong-data";
import { SAMPLE_RESUME } from "@/data/mocks/resume-mock";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/security/session-auth";
import { GET as stateSyncGet, POST as stateSyncPost } from "@/app/api/state-sync/route";
import { GET as demoCaseGet } from "@/app/api/demo-case/route";
import {
  DELETE as reviewerCopiesDelete,
  GET as reviewerCopiesGet,
  POST as reviewerCopiesPost,
} from "@/app/api/reviewer/copies/route";
import { POST as authLoginPost } from "@/app/api/auth/login/route";

describe("PracticeCase Evidence Loop, 3-Branch Judge & Single-Gap Retake", () => {
  it("runs the 3 canonical judge branches on CampusCache Slide 5 claim", async () => {
    const demo = createDefenseDemoCase();
    const p5Claim = demo.claims.find((c) => c.claimId === "claim-p5-30pct")!;
    expect(p5Claim.slidePage).toBe(5);
    expect(p5Claim.supportStatus).toBe("partial");

    const b1 = await runBoundedJudgeTurn({
      turnId: "test-b1",
      practiceCase: demo,
      claimId: p5Claim.claimId,
      slidePage: 5,
      question: p5Claim.likelyJudgeQuestion,
      userAnswer: "我们快了 30%",
    });
    expect(b1.nextAction).toBe("probe_condition");
    expect(b1.schemaValid).toBe(true);
    expect(b1.evidenceIds).toContain("anc-demo-p3-latency");
    expect(b1.toolTrace.length).toBeGreaterThanOrEqual(3);
    expect(b1.sourceMode).toBe("local_bank");

    const b2 = await runBoundedJudgeTurn({
      turnId: "test-b2",
      practiceCase: demo,
      claimId: p5Claim.claimId,
      slidePage: 5,
      question: p5Claim.likelyJudgeQuestion,
      userAnswer: "在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照",
    });
    expect(b2.nextAction).toBe("switch_topic");
    expect(b2.scores.accuracy).toBeGreaterThan(b1.scores.accuracy);
    expect(b2.missingFields.length).toBeGreaterThan(0);

    const b3 = await runBoundedJudgeTurn({
      turnId: "test-b3",
      practiceCase: demo,
      claimId: p5Claim.claimId,
      slidePage: 5,
      question: p5Claim.likelyJudgeQuestion,
      userAnswer: "还没做过对照",
    });
    expect(b3.nextAction).toBe("record_gap_and_retake");
    expect(b3.scores.accuracy).toBeGreaterThanOrEqual(3);
  });

  it("runs native Job Interview ('首屏提速 45%') without defense copy leakage", async () => {
    const interviewCopy = SCENARIO_UI_COPY.interview;
    const serializedCopy = JSON.stringify(interviewCopy);
    expect(serializedCopy).not.toContain("70 ms");
    expect(serializedCopy).not.toContain("30%");
    expect(serializedCopy).not.toContain("上传课件");
    expect(interviewCopy.roleTitle).toBe("面试官");

    const interview = createInterviewDemoCase();
    const claim = interview.claims[0];

    const probe = await runBoundedJudgeTurn({
      turnId: "int-b1",
      practiceCase: interview,
      claimId: claim.claimId,
      slidePage: 1,
      question: claim.likelyJudgeQuestion,
      userAnswer: "我负责前端重构，首屏加载速度提升了 45%",
    });
    expect(probe.nextAction).toBe("probe_condition");
    expect(probe.evidenceIds).toContain("anc-interview-p1-perf");

    const qualified = await runBoundedJudgeTurn({
      turnId: "int-b2",
      practiceCase: interview,
      claimId: claim.claimId,
      slidePage: 1,
      question: claim.likelyJudgeQuestion,
      userAnswer:
        "我独立负责按需加载重构，在项目原文第 1 页生产构建冷缓存下测得 LCP 1.8 秒，重构前仅在开发模式测过，45% 提速还需同口径复测",
    });
    expect(qualified.nextAction).toBe("switch_topic");
    expect(qualified.scores.accuracy).toBeGreaterThan(probe.scores.accuracy);
  });

  it("marks expression accuracy improved while keeping baseline evidence insufficient on retake", () => {
    const demo = createDefenseDemoCase();
    const finding = demo.findings[0];
    const baseTurn = demo.turns[0];
    const claim = demo.claims[0];
    const anchors = demo.anchors.filter((a) => claim.evidenceIds.includes(a.anchorId));

    const retakeEval = evaluateJudgeAnswerDeterministic({
      claim,
      anchors,
      userAnswer: "在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照",
      scenario: "defense",
    });

    const retakeTurn = {
      ...baseTurn,
      turnId: "retake-turn-test",
      userAnswer: "在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照",
      scores: retakeEval.scores,
      missingFields: retakeEval.missingFields,
    };

    const diff = buildRetakeComparison({
      finding,
      baseTurn,
      retakeTurn,
    });
    expect(diff.sameMaterialVersion).toBe(true);
    expect(diff.sameRubricVersion).toBe(true);
    expect(diff.improvedDimensions.some((d) => d.includes("表达准确性"))).toBe(true);
    expect(diff.unchangedGapDimensions.some((g) => g.includes("降幅证据"))).toBe(true);
  });

  it("builds authentic cases for Career, Kaoyan, Baoyan, Kaogong, and Abroad English tracks", async () => {
    const career = createCareerCaseFromResumeAndJd({
      owner: "usr-test",
      resume: SAMPLE_RESUME,
      jdText: "熟悉 React/Next.js 首屏性能优化",
      targetJobTitle: "前端研发工程师",
      company: "测试科技",
    });
    expect(career.scenario).toBe("interview");
    expect(career.isDemoSample).toBe(false);

    const swuCutoffs = getKaoyanCutoffs("kaoyan-10635", "全部专业", false);
    expect(swuCutoffs.length).toBeGreaterThan(0);
    const kaoyan = createKaoyanCaseFromProgram({
      owner: "usr-test",
      universityName: "西南大学",
      program: swuCutoffs[0],
      userScore: 345,
    });
    expect(kaoyan.scenario).toBe("kaoyan");
    expect(kaoyan.anchors[0].externalUrl).toContain("http");

    const baoyan = createBaoyanCaseFromProfile({
      owner: "usr-test",
      targetSchool: "南京大学",
      targetMajor: "计算机科学与技术",
      researchText: "参与联邦学习隐私保护课题，负责实验框架搭建与基线复现。",
    });
    expect(baoyan.scenario).toBe("baoyan");
    expect(baoyan.claims[0].missingFields.some((m) => m.includes("本人独立完成"))).toBe(true);

    const kaogong = createKaogongCaseFromPosition({
      owner: "usr-test",
      position: KAOGONG_POSITIONS[0],
      eligibilityLabel: "基本符合（需人工核对专业细类）",
      eligibilityReasons: ["学历符合", "专业需核对当年目录"],
    });
    expect(kaogong.scenario).toBe("kaogong");
    expect(kaogong.anchors[0].excerpt).toContain("需人工核对项");

    const abroad = createAbroadCaseFromStatement({
      owner: "usr-test",
      universityName: "Imperial College London",
      programName: "MSc Computing",
      statementText:
        "Paragraph 1: I refactored the real-time web inference pipeline and improved responsiveness by 45% under browser testing.",
    });
    expect(abroad.scenario).toBe("abroad");
    const abroadTurn = await runBoundedJudgeTurn({
      turnId: "abroad-t1",
      practiceCase: abroad,
      claimId: abroad.claims[0].claimId,
      slidePage: 1,
      question: abroad.claims[0].likelyJudgeQuestion,
      userAnswer: "My project improved performance by 45% and got great results.",
    });
    expect(abroadTurn.nextAction).toBe("probe_condition");
    expect(abroadTurn.question).toMatch(/Personal Statement|personal/i);
  });

  it("strictly isolates user projects from demo sample documents", () => {
    const demo = createDefenseDemoCase();
    const userCase = createUserPracticeCase({
      owner: "usr-real-alice",
      title: "用户自建医学影像项目",
      scenario: "defense",
      slides: [
        {
          page: 1,
          title: "核心性能验证：平均耗时降低 30%",
          bullets: ["新版平台上线后核心查询平均耗时降低 30%，新版 70 ms"],
        },
      ],
      documents: demo.documents,
    });

    const claims = auditSlidesAgainstDocuments({
      slides: userCase.slides,
      documents: demo.documents,
      anchors: demo.anchors,
      isUserProject: true,
      scenario: "defense",
    });
    expect(claims[0].evidenceIds).toEqual([]);
    expect(claims[0].supportStatus).toBe("uncovered");
  });
});

describe("Dual-Mode Hybrid RAG Caching, Whitelist & Isolation", () => {
  it("caches import-time embeddings by contentHash and isolates demo documents", async () => {
    const userDoc = buildRagDocument({
      id: "user-doc-rag-test",
      title: "用户实验报告.md",
      sourceFormat: "MD",
      sourceOrigin: "user_upload",
      rawText: "在 4C8G 容器 200 并发条件下，缓存平台新版平均耗时 70 ms，P95 为 112 ms。",
    });
    let embedCalls = 0;
    const fakeEmbed = async (texts: string[]) => {
      embedCalls++;
      return texts.map((t) => [
        t.includes("70") || t.includes("耗时") || t.includes("延迟") ? 0.95 : 0.1,
        t.includes("并发") ? 0.85 : 0.2,
        0.3,
      ]);
    };

    const indexed = await indexDocumentEmbeddings(userDoc, {
      embeddingModel: "test-emb-v1",
      embedFn: fakeEmbed,
    });
    expect(indexed.indexedCount).toBe(userDoc.chunks.length);
    expect(embedCalls).toBe(1);

    const reindexed = await indexDocumentEmbeddings(indexed.doc, {
      embeddingModel: "test-emb-v1",
      embedFn: fakeEmbed,
    });
    expect(reindexed.reusedCount).toBe(userDoc.chunks.length);
    expect(embedCalls).toBe(1);

    const dual = await retrieveRagChunksDualMode(
      [...SAMPLE_RAG_DOCUMENTS, indexed.doc],
      "接口响应延迟 70ms",
      {
        topK: 3,
        embeddingModel: "test-emb-v1",
        excludeDemo: true,
        embedFn: fakeEmbed,
      }
    );
    expect(dual.mode).toBe("hybrid_dense_bm25");
    expect(dual.results.length).toBeGreaterThan(0);
    expect(dual.results.every((r) => r.sourceOrigin === "user_upload")).toBe(true);
    expect(dual.whitelistIds).toEqual(dual.results.map((r) => r.chunkId));
  });
});

describe("Server-Verified Reviewer Auth, Role Guards & Cross-Reviewer Isolation", () => {
  it("verifies env-configured reviewer credentials and enforces 401/403 on sample endpoints", async () => {
    const prevEnv = process.env.FLOWSTAGE_REVIEWER_ACCOUNTS_JSON;
    process.env.FLOWSTAGE_REVIEWER_ACCOUNTS_JSON = JSON.stringify([
      { id: "rev-unit-a", username: "rev-a@test.local", password: "UnitTestPassA!1", name: "评审A" },
      { id: "rev-unit-b", username: "rev-b@test.local", password: "UnitTestPassB!2", name: "评审B" },
    ]);

    try {
      // Unauthenticated cannot access /api/demo-case or /api/reviewer/copies
      const unauthDemo = await demoCaseGet(new Request("http://localhost:3000/api/demo-case"));
      expect(unauthDemo.status).toBe(401);
      const unauthCopies = await reviewerCopiesGet(new Request("http://localhost:3000/api/reviewer/copies"));
      expect(unauthCopies.status).toBe(401);

      // Regular user gets 403 Forbidden on reviewer sample endpoints
      const userCookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(
        createSessionToken({ ownerId: "usr-regular-1", name: "普通学生", role: "user" })
      )}`;
      const userDemo = await demoCaseGet(
        new Request("http://localhost:3000/api/demo-case", { headers: { cookie: userCookie } })
      );
      expect(userDemo.status).toBe(403);
      const userCopies = await reviewerCopiesGet(
        new Request("http://localhost:3000/api/reviewer/copies", { headers: { cookie: userCookie } })
      );
      expect(userCopies.status).toBe(403);

      // Wrong password rejected with 401
      const badLogin = await authLoginPost(
        new Request("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: "rev-a@test.local", password: "wrong-password" }),
        })
      );
      expect(badLogin.status).toBe(401);

      // Valid reviewer A login returns signed reviewer session cookie
      const okLoginA = await authLoginPost(
        new Request("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: "rev-a@test.local", password: "UnitTestPassA!1" }),
        })
      );
      expect(okLoginA.status).toBe(200);
      const loginAJson = (await okLoginA.json()) as { user: { role: string; ownerId: string } };
      expect(loginAJson.user.role).toBe("reviewer");
      expect(loginAJson.user.ownerId).toBe("rev-unit-a");
      const cookieA = okLoginA.headers.get("set-cookie")?.split(";")[0] || "";

      const okLoginB = await authLoginPost(
        new Request("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: "rev-b@test.local", password: "UnitTestPassB!2" }),
        })
      );
      const cookieB = okLoginB.headers.get("set-cookie")?.split(";")[0] || "";

      // Reviewer A mutates their defense copy; Reviewer B must NOT see Reviewer A's turn
      const copyA = createDefenseDemoCase("rev-unit-a");
      copyA.turns = [
        ...copyA.turns,
        { ...copyA.turns[0], turnId: "rev-a-private-turn", userAnswer: "REV_A_UNIQUE_ANSWER" },
      ];
      const saveA = await reviewerCopiesPost(
        new Request("http://localhost:3000/api/reviewer/copies", {
          method: "POST",
          headers: { "Content-Type": "application/json", cookie: cookieA },
          body: JSON.stringify({ sampleKey: "defense", practiceCase: copyA }),
        })
      );
      expect(saveA.status).toBe(200);

      const readB = await reviewerCopiesGet(
        new Request("http://localhost:3000/api/reviewer/copies?sample=defense", {
          headers: { cookie: cookieB },
        })
      );
      const readBJson = (await readB.json()) as {
        practiceCase: { turns: { userAnswer: string }[] };
      };
      expect(
        readBJson.practiceCase.turns.some((t) => t.userAnswer === "REV_A_UNIQUE_ANSWER")
      ).toBe(false);

      // Resetting Reviewer A's copy restores pristine template
      const resetA = await reviewerCopiesDelete(
        new Request("http://localhost:3000/api/reviewer/copies?sample=defense", {
          method: "DELETE",
          headers: { cookie: cookieA },
        })
      );
      expect(resetA.status).toBe(200);
      const resetAJson = (await resetA.json()) as {
        practiceCase: { turns: { userAnswer: string }[] };
      };
      expect(
        resetAJson.practiceCase.turns.some((t) => t.userAnswer === "REV_A_UNIQUE_ANSWER")
      ).toBe(false);
    } finally {
      if (prevEnv === undefined) delete process.env.FLOWSTAGE_REVIEWER_ACCOUNTS_JSON;
      else process.env.FLOWSTAGE_REVIEWER_ACCOUNTS_JSON = prevEnv;
    }
  });

  it("rejects unauthenticated state-sync and enforces dual-session isolation + version conflict 409", async () => {
    const unauthGet = await stateSyncGet(
      new Request("http://localhost:3000/api/state-sync?scope=usr-alice")
    );
    expect(unauthGet.status).toBe(401);

    const idA = `test-alice-${Date.now()}`;
    const idB = `test-bob-${Date.now()}`;
    const cookieA = `${SESSION_COOKIE_NAME}=${encodeURIComponent(
      createSessionToken({ ownerId: idA, name: "Alice", role: "user" })
    )}`;
    const cookieB = `${SESSION_COOKIE_NAME}=${encodeURIComponent(
      createSessionToken({ ownerId: idB, name: "Bob", role: "user" })
    )}`;

    const writeA1 = await stateSyncPost(
      new Request("http://localhost:3000/api/state-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          expectedVersion: 0,
          requestId: `req-${idA}-1`,
          state: { workflowTrack: "defense", jdText: "ALICE_PRIVATE_NOTE" },
        }),
      })
    );
    expect(writeA1.status).toBe(200);

    const staleWrite = await stateSyncPost(
      new Request("http://localhost:3000/api/state-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          expectedVersion: 0,
          requestId: `req-${idA}-stale`,
          state: { jdText: "STALE_OVERWRITE" },
        }),
      })
    );
    expect(staleWrite.status).toBe(409);

    const readB = await stateSyncGet(
      new Request(`http://localhost:3000/api/state-sync?scope=${idA}`, {
        headers: { cookie: cookieB },
      })
    );
    const readBJson = (await readB.json()) as { ownerId: string; state: unknown };
    expect(readBJson.ownerId).toBe(idB);
    expect(readBJson.state).toBeNull();
  });
});

describe("Kaoyan Explicit Year Filtering & Honest Coverage Provenance", () => {
  it("filters strictly by explicit year ('只看 2024') and echoes applied filters", () => {
    const res = executeFlowStageMcpTool(
      "lookup_kaoyan_scores",
      { query: "西南大学 计算机科学与技术 只看 2024" },
      {}
    );
    expect(res.ok).toBe(true);
    const records = (res.data.records as { year: number; majorName: string }[]) ?? [];
    expect(records.length).toBeGreaterThan(0);
    expect(records.every((r) => r.year === 2024)).toBe(true);
    expect(String(res.data.formattedMarkdown)).toContain("仅 2024 年");
  });

  it("reports missing year explicitly and lists available alternative years", () => {
    const res = executeFlowStageMcpTool(
      "lookup_kaoyan_scores",
      { query: "西南大学 计算机科学与技术 只看 2022" },
      {}
    );
    expect(res.ok).toBe(true);
    const notices = (res.data.missingYearNotices as string[]) ?? [];
    expect(notices.length).toBeGreaterThan(0);
    expect(notices[0]).toContain("2022");
    expect(String(res.data.formattedMarkdown)).toContain("可查看的其他年份");
  });

  it("separates 116 directory schools from 3-year non-national official school count", () => {
    const stats = getKaoyanCoverageStats();
    expect(stats.directorySchoolCount).toBe(116);
    expect(stats.threeYearNonNationalOfficialCount).toBeLessThan(116);
    expect(stats.threeYearNonNationalOfficialCount).toBeGreaterThan(20);
    expect(stats.lastVerifiedDate).toBe("2026-04-01");
  });
});
