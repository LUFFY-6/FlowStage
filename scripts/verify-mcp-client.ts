/**
 * Standalone MCP JSON-RPC 2.0 Client Verification Script (Section 5.5 / V4)
 * Connects to either a running FlowStage server (MCP_URL=http://127.0.0.1:3099/api/mcp)
 * or invokes the Next.js Route Handler directly in-process, verifying:
 *   1. initialize (protocolVersion 2024-11-05)
 *   2. tools/list (all read-only evidence & domain tools present)
 *   3. tools/call -> get_slide_context, retrieve_evidence, verify_claim, lookup_kaoyan_scores
 *   4. Openable SourceAnchor IDs returned from canonical demo case
 */

import { POST as mcpPost } from "../src/app/api/mcp/route";

async function rpc(method: string, params?: Record<string, unknown>, id = 1) {
  const liveUrl = process.env.MCP_URL;
  const payload = JSON.stringify({ jsonrpc: "2.0", id, method, params });

  if (liveUrl) {
    const res = await fetch(liveUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
    });
    return (await res.json()) as { result?: Record<string, unknown>; error?: unknown };
  }

  const req = new Request("http://localhost:3000/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
  });
  const res = await mcpPost(req);
  return (await res.json()) as { result?: Record<string, unknown>; error?: unknown };
}

async function main() {
  console.log(
    `=== Standalone MCP Client Verification (${process.env.MCP_URL || "in-process /api/mcp"}) ===`
  );

  const init = await rpc("initialize", {}, 1);
  console.log("1. initialize:", JSON.stringify(init.result));
  if (!init.result?.protocolVersion) throw new Error("initialize failed");

  const list = await rpc("tools/list", {}, 2);
  const tools = (list.result?.tools as { name: string }[]) ?? [];
  console.log(`2. tools/list: ${tools.length} tools -> ${tools.map((t) => t.name).join(", ")}`);
  for (const required of [
    "get_slide_context",
    "retrieve_evidence",
    "verify_claim",
    "get_rubric",
    "lookup_kaoyan_scores",
    "verify_github_project_claims",
    "search_academic_literature",
  ]) {
    if (!tools.some((t) => t.name === required)) {
      throw new Error(`Missing required MCP tool: ${required}`);
    }
  }

  const resList = await rpc("resources/list", {}, 21);
  const resources = (resList.result?.resources as { uri: string }[]) ?? [];
  console.log(`2b. resources/list: ${resources.length} resources -> ${resources.map((r) => r.uri).join(", ")}`);
  if (resources.length < 3) throw new Error("resources/list incomplete");

  const resRead = await rpc("resources/read", { uri: "flowstage://case/defense-demo/summary" }, 22);
  const contents = (resRead.result?.contents as { text?: string }[]) ?? [];
  if (!contents[0]?.text?.includes("CampusCache")) {
    throw new Error("resources/read failed to return CampusCache summary");
  }

  const promptList = await rpc("prompts/list", {}, 23);
  const prompts = (promptList.result?.prompts as { name: string }[]) ?? [];
  console.log(`2c. prompts/list: ${prompts.length} prompts -> ${prompts.map((p) => p.name).join(", ")}`);
  if (!prompts.some((p) => p.name === "defense_strict_judge")) {
    throw new Error("prompts/list missing defense_strict_judge");
  }

  const promptGet = await rpc(
    "prompts/get",
    {
      name: "defense_strict_judge",
      arguments: { projectTitle: "CampusCache", claimText: "平均耗时降低 30%" },
    },
    24
  );
  const pMessages = (promptGet.result?.messages as { content?: { text?: string } }[]) ?? [];
  if (!pMessages[0]?.content?.text?.includes("CampusCache")) {
    throw new Error("prompts/get failed");
  }

  const slideRes = await rpc(
    "tools/call",
    { name: "get_slide_context", arguments: { slidePage: 5 } },
    3
  );
  const slideStructured = slideRes.result?.structuredContent as { ok?: boolean; summary?: string };
  console.log("3. get_slide_context(P5):", slideStructured?.summary);
  if (!slideStructured?.ok) throw new Error("get_slide_context failed");

  const evRes = await rpc(
    "tools/call",
    {
      name: "retrieve_evidence",
      arguments: { query: "新版平均耗时 70 ms 改进前基线" },
    },
    4
  );
  const evStructured = evRes.result?.structuredContent as {
    ok?: boolean;
    summary?: string;
    data?: { whitelistIds?: string[]; anchors?: { anchorId: string; docTitle: string; pageOrSlide: number }[] };
  };
  console.log("4. retrieve_evidence:", evStructured?.summary);
  console.log("   Openable SourceAnchors:", JSON.stringify(evStructured?.data?.anchors?.map((a) => ({
    anchorId: a.anchorId,
    doc: a.docTitle,
    page: a.pageOrSlide,
  }))));
  if (!evStructured?.data?.whitelistIds?.includes("anc-demo-p3-latency")) {
    throw new Error("Expected anc-demo-p3-latency anchor not returned");
  }

  const verifyRes = await rpc(
    "tools/call",
    {
      name: "verify_claim",
      arguments: {
        claimId: "claim-p5-30pct",
        userAnswer: "在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照",
      },
    },
    5
  );
  const verifyStructured = verifyRes.result?.structuredContent as {
    ok?: boolean;
    summary?: string;
    data?: { nextAction?: string };
  };
  console.log("5. verify_claim:", verifyStructured?.summary);
  if (verifyStructured?.data?.nextAction !== "switch_topic") {
    throw new Error(`Unexpected verify_claim action: ${verifyStructured?.data?.nextAction}`);
  }

  const kaoyanRes = await rpc(
    "tools/call",
    {
      name: "lookup_kaoyan_scores",
      arguments: { query: "西南大学 计算机科学与技术 只看 2024" },
    },
    6
  );
  const kaoyanStructured = kaoyanRes.result?.structuredContent as {
    ok?: boolean;
    summary?: string;
    data?: { records?: { year: number }[] };
  };
  console.log("6. lookup_kaoyan_scores(2024):", kaoyanStructured?.summary);
  if (!kaoyanStructured?.data?.records?.every((r) => r.year === 2024)) {
    throw new Error("Kaoyan year filter failed");
  }

  console.log("ALL MCP CLIENT CHECKS PASSED.");
}

void main();
