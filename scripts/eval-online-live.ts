/**
 * Live Online LLM Function-Calling & Branching Verification Script
 * Reads FLOWSTAGE_LLM_API_KEY / FLOWSTAGE_LLM_BASE_URL / FLOWSTAGE_LLM_MODEL from .env.local (or process.env)
 * Runs 6 real online judge turns across Competition Defense (3 branches) and Job Interview (3 branches).
 * Never prints API keys.
 */

import fs from "node:fs";
import path from "node:path";
import { runBoundedJudgeTurn } from "../src/lib/agent/bounded-judge-runner";
import {
  createDefenseDemoCase,
  createInterviewDemoCase,
} from "../src/lib/practice-case/demo-cases";

function loadDotEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

async function main() {
  loadDotEnvLocal();
  const key = (process.env.FLOWSTAGE_LLM_API_KEY || "").trim();
  const baseUrl = (process.env.FLOWSTAGE_LLM_BASE_URL || "").trim();
  const model = (process.env.FLOWSTAGE_LLM_MODEL || "gpt-6-luna").trim();

  if (!key) {
    console.log("SKIP: FLOWSTAGE_LLM_API_KEY not configured in .env.local");
    return;
  }

  console.log(`=== FlowStage Live Online LLM Verification (model=${model}, base=${baseUrl}) ===`);

  const defense = createDefenseDemoCase("live-eval");
  const interview = createInterviewDemoCase("live-eval");

  const cases = [
    {
      label: "Defense-B1 (only 30%)",
      pCase: defense,
      claim: defense.claims[0],
      answer: "我们快了 30%",
      expectedAction: "probe_condition",
    },
    {
      label: "Defense-B2 (70ms + condition + honest gap)",
      pCase: defense,
      claim: defense.claims[0],
      answer: "在报告第 3 页的测试条件下，新版平均耗时 70 ms，降幅还需要同条件对照",
      expectedAction: "switch_topic",
    },
    {
      label: "Defense-B3 (candid unverified)",
      pCase: defense,
      claim: defense.claims[0],
      answer: "还没做过对照",
      expectedAction: "record_gap_and_retake",
    },
    {
      label: "Interview-B1 (only 45%)",
      pCase: interview,
      claim: interview.claims[0],
      answer: "我负责前端重构，首屏加载速度提升了 45%",
      expectedAction: "probe_condition",
    },
    {
      label: "Interview-B2 (LCP 1.8s + ownership + honest gap)",
      pCase: interview,
      claim: interview.claims[0],
      answer:
        "我独立负责首屏按需加载重构，在项目原文第 1 页的生产构建冷缓存和 Fast 4G 条件下测得 LCP 1.8 秒、JS 420 KB；重构前仅在开发模式测过，45% 提速比例还需补测同口径基线",
      expectedAction: "switch_topic",
    },
    {
      label: "Interview-B3 (candid unverified)",
      pCase: interview,
      claim: interview.claims[0],
      answer: "坦诚说，重构前没在生产构建下测过同口径基线",
      expectedAction: "record_gap_and_retake",
    },
  ];

  let onlineCount = 0;
  let actionMatch = 0;
  let schemaValidCount = 0;
  let toolCalledCount = 0;
  let unverifiedDroppedTotal = 0;
  const latencies: number[] = [];

  for (let i = 0; i < cases.length; i++) {
    const item = cases[i];
    const out = await runBoundedJudgeTurn({
      turnId: `live-eval-${i + 1}`,
      practiceCase: item.pCase,
      claimId: item.claim.claimId,
      slidePage: item.claim.slidePage,
      question: item.claim.likelyJudgeQuestion,
      userAnswer: item.answer,
      allowServerFallback: true,
      timeoutMs: 25000,
    });
    latencies.push(out.totalLatencyMs);
    if (out.sourceMode === "online_llm") onlineCount++;
    if (out.nextAction === item.expectedAction) actionMatch++;
    if (out.schemaValid) schemaValidCount++;
    if (out.toolTrace.length > 0) toolCalledCount++;
    unverifiedDroppedTotal += out.unverifiedCitationsDropped;

    console.log(
      `[${item.label}] mode=${out.sourceMode} | action=${out.nextAction} (exp=${item.expectedAction}) | tools=${out.toolTrace.map((t) => t.tool).join(",")} | modelMs=${out.modelLatencyMs} | totalMs=${out.totalLatencyMs} | fallback=${out.fallbackReason || "none"}`
    );
    console.log(`   Q: ${out.question.slice(0, 120)}`);
  }

  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)];
  const p95 = latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95))];
  console.log("\n=== Live Online Summary ===");
  console.log(`Online LLM Reached: ${onlineCount}/${cases.length}`);
  console.log(`Action Branch Match: ${actionMatch}/${cases.length}`);
  console.log(`Schema Valid: ${schemaValidCount}/${cases.length}`);
  console.log(`Real Tools Called: ${toolCalledCount}/${cases.length}`);
  console.log(`Unverified Citations Dropped by Whitelist: ${unverifiedDroppedTotal}`);
  console.log(`End-to-End Latency: p50=${p50}ms, p95=${p95}ms`);
}

void main();
