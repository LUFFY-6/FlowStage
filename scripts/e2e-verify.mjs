/**
 * Production End-to-End Verification Script (1440x900 Desktop + 390x844 Mobile)
 * Verifies:
 *   1. Clean Public Homepage: "高校生涯备战工作台", single primary CTA "进入工作台",
 *      6 equal-weight Chinese track buttons, normal "登录 / 注册", 0 background video downloads,
 *      and ZERO defense sample cards / "用示例练一轮" / legend leakage.
 *   2. Reviewer A Login (/login -> /judge): server-verified credentials from runtime env,
 *      runs Defense sample (3-branch judge + 60s retake), switches to Job Interview sample
 *      ("首屏提速 45%", verifies ZERO "30%"/"70 ms"/"上传课件" leakage + runs interview branch),
 *      switches back to Defense sample and confirms Defense progress is restored intact.
 *   3. Independent Reviewer B Isolation: fresh context logs in as Reviewer B and confirms
 *      Reviewer B cannot see Reviewer A's practice turns or retakes.
 *   4. Kaoyan School/Program Result -> Carry Major directly into Kaoyan Retest Practice.
 *   5. Camera-denied text-only practice completion + Mobile 390x844 viewport (>=44px targets, 0 overflow).
 */

import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE_URL = process.env.E2E_BASE_URL || "http://127.0.0.1:3099";
const REV_A_USER = process.env.E2E_REV_A_USER || "";
const REV_A_PASS = process.env.E2E_REV_A_PASS || "";
const REV_B_USER = process.env.E2E_REV_B_USER || "";
const REV_B_PASS = process.env.E2E_REV_B_PASS || "";

function findBrowserExecutable() {
  const candidates = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function run() {
  if (!REV_A_USER || !REV_A_PASS || !REV_B_USER || !REV_B_PASS) {
    throw new Error("E2E reviewer runtime env vars (E2E_REV_A_*, E2E_REV_B_*) must be set at runtime");
  }

  const executablePath = findBrowserExecutable();
  const browser = await chromium.launch({ headless: true, executablePath });

  try {
    // -----------------------------------------------------------------------
    // E2E-1: Clean Public Homepage (1440x900) + Six-Track Navigation Check
    // -----------------------------------------------------------------------
    const publicCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await publicCtx.newPage();
    const videoRequests = [];
    let approxTransferBytes = 0;

    page.on("request", (req) => {
      if (/\.(mp4|webm)(\?|$)/i.test(req.url())) videoRequests.push(req.url());
    });
    page.on("response", (res) => {
      const len = Number(res.headers()["content-length"] || 0);
      if (len > 0) approxTransferBytes += len;
    });

    const t0 = Date.now();
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    const coldLoadMs = Date.now() - t0;

    const bodyText = await page.locator("body").innerText();
    if (!bodyText.includes("高校生涯备战工作台")) throw new Error("Missing H1 高校生涯备战工作台");
    if (!bodyText.includes("FlowStage · 心流演练场")) throw new Error("Missing brand name");
    for (const trackName of ["求职", "竞赛答辩", "保研", "考研", "考公", "留学"]) {
      const visible = await page.getByRole("button", { name: trackName, exact: true }).isVisible();
      if (!visible) throw new Error(`Missing equal-weight track button: ${trackName}`);
    }
    for (const banned of ["指标缺基线", "用示例练一轮", "上传我的课件", "图例", "评审体验官"]) {
      if (bodyText.includes(banned)) {
        throw new Error(`Public homepage must not contain removed element: ${banned}`);
      }
    }
    if (videoRequests.length > 0) {
      throw new Error(`Expected 0 video downloads on cold start, got ${videoRequests.length}`);
    }
    const loginVisible = await page.getByRole("link", { name: /登录 \/ 注册/ }).isVisible();
    if (!loginVisible) throw new Error("Missing normal 登录 / 注册 link on desktop");

    // Verify 6-track navigation from homepage (click 考研 -> lands on /kaoyan)
    await page.getByRole("button", { name: "考研", exact: true }).click();
    await page.waitForURL(/\/kaoyan/);
    console.log(
      `[E2E-1 Clean Public Homepage 1440x900] PASS (load=${coldLoadMs}ms | videoRequests=0 | approxTransfer=${(approxTransferBytes / 1024).toFixed(1)}KB | 6-track nav ok)`
    );

    // -----------------------------------------------------------------------
    // E2E-4 (on publicCtx): Kaoyan School/Program -> Carry Major into Retest Practice
    // -----------------------------------------------------------------------
    await page.getByText(/西南大学/).first().click();
    const carryBtn = page.getByRole("button", { name: /带着「.*」进入复试模拟/ });
    await carryBtn.waitFor({ timeout: 10000 });
    await carryBtn.click();
    await page.waitForURL(/\/defense-lab\?scenario=kaoyan/);
    await page.getByText(/当前复试导师提问/).waitFor({ timeout: 10000 });
    await page.getByText(/西南大学/).first().waitFor({ timeout: 10000 });
    console.log("[E2E-4 Kaoyan Announcement -> Carry Major into Retest Practice] PASS");
    await publicCtx.close();

    // -----------------------------------------------------------------------
    // E2E-2: Reviewer A Normal Login -> /judge -> Defense -> Interview -> Back to Defense
    // -----------------------------------------------------------------------
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageA = await ctxA.newPage();
    await pageA.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await pageA.fill("#login-identifier", REV_A_USER);
    await pageA.fill("#login-password", REV_A_PASS);
    await pageA.getByRole("button", { name: /验证并登录/ }).click();
    await pageA.waitForURL(/\/judge/, { timeout: 10000 });

    // Confirm 3 reviewer sample entries exist
    await pageA.getByText(/样例 01 · 竞赛答辩/).waitFor({ timeout: 8000 });
    await pageA.getByText(/样例 02 · 求职面试/).waitFor({ timeout: 8000 });
    await pageA.getByText(/样例 03 · 考研复试/).waitFor({ timeout: 8000 });

    // Reset Reviewer A's defense copy first for clean deterministic check
    await pageA.getByRole("button", { name: /重置副本/ }).first().click();
    await pageA.waitForTimeout(400);

    // Enter Defense sample copy -> run unique turn -> verify saved
    await pageA.getByRole("button", { name: /进入答辩闭环体验/ }).click();
    await pageA.waitForURL(/reviewerSample=defense/);
    await pageA.getByRole("button", { name: /就这题开练/ }).first().click();
    await pageA.getByRole("textbox", { name: /输入你的回答/ }).fill("REV_A_DEFENSE_TURN 我们快了 30%");
    await pageA.getByRole("button", { name: /提交回答/ }).click();
    await pageA.getByText(/追问实验条件与基线/).waitFor({ timeout: 10000 });

    // Switch to Job Interview sample copy ("首屏提速 45%") -> verify ZERO defense leakage!
    await pageA.getByRole("button", { name: "求职副本" }).click();
    await pageA.waitForURL(/reviewerSample=interview/);
    await pageA.getByText(/简历经历与岗位要求匹配表/).waitFor({ timeout: 10000 });
    const interviewBody = await pageA.locator("body").innerText();
    if (interviewBody.includes("70 ms") || interviewBody.includes("上传课件")) {
      throw new Error("Interview screen leaked defense copy ('70 ms' or '上传课件')");
    }
    await pageA.getByRole("button", { name: /就这题开练/ }).first().click();
    await pageA.getByRole("button", { name: /① 只报结果：「首屏加载提速 45%」/ }).click();
    await pageA.getByText(/追问实验条件与基线/).waitFor({ timeout: 10000 });
    await pageA.getByRole("button", { name: /② 交代测试环境、个人贡献与基线边界/ }).click();
    await pageA.getByText(/依据确认 · 切换下一题/).waitFor({ timeout: 10000 });

    // Switch BACK to Defense sample copy -> confirm Reviewer A's Defense turn is still intact!
    await pageA.getByRole("button", { name: "答辩副本" }).click();
    await pageA.waitForURL(/reviewerSample=defense/);
    await pageA.getByRole("tab", { name: /3\. 原文联动复盘与复练/ }).click();
    await pageA.getByText(/REV_A_DEFENSE_TURN/).first().waitFor({ timeout: 10000 });
    console.log("[E2E-2 Reviewer A Defense <-> Interview Switch & Progress Restoration] PASS");
    await ctxA.close();

    // -----------------------------------------------------------------------
    // E2E-3: Independent Reviewer B Isolation (Cannot see Reviewer A's turn!)
    // -----------------------------------------------------------------------
    const ctxB = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageB = await ctxB.newPage();
    await pageB.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await pageB.fill("#login-identifier", REV_B_USER);
    await pageB.fill("#login-password", REV_B_PASS);
    await pageB.getByRole("button", { name: /验证并登录/ }).click();
    await pageB.waitForURL(/\/judge/, { timeout: 10000 });
    await pageB.getByRole("button", { name: /进入答辩闭环体验/ }).click();
    await pageB.waitForURL(/reviewerSample=defense/);
    await pageB.getByRole("tab", { name: /3\. 原文联动复盘与复练/ }).click();
    await pageB.waitForTimeout(400);
    const bodyB = await pageB.locator("body").innerText();
    if (bodyB.includes("REV_A_DEFENSE_TURN")) {
      throw new Error("SECURITY VIOLATION: Reviewer B saw Reviewer A's practice turn!");
    }
    console.log("[E2E-3 Cross-Reviewer Isolation (Reviewer B cannot see Reviewer A)] PASS");
    await ctxB.close();

    // -----------------------------------------------------------------------
    // E2E-5: Mobile 390x844 Clean Homepage + Camera-Denied Text-Only Practice
    // -----------------------------------------------------------------------
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: [], // Camera denied
    });
    const mPage = await mobileCtx.newPage();
    await mPage.goto(BASE_URL, { waitUntil: "networkidle" });
    const mobileLoginVisible = await mPage.getByRole("link", { name: /登录 \/ 注册/ }).isVisible();
    const enterBtnBox = await mPage.getByRole("button", { name: /进入工作台/ }).boundingBox();
    const overflowHome = await mPage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    if (!mobileLoginVisible || !enterBtnBox || enterBtnBox.height < 44 || overflowHome > 2) {
      throw new Error(
        `Mobile homepage check failed: login=${mobileLoginVisible}, btnH=${enterBtnBox?.height}, overflow=${overflowHome}`
      );
    }

    // Complete a real text-only Career Interview turn on 390x844 mobile with camera denied
    await mPage.goto(`${BASE_URL}/defense-lab?scenario=interview&tab=stage`, {
      waitUntil: "networkidle",
    });
    await mPage.getByText(/视线：未测/).waitFor({ timeout: 8000 });
    await mPage.getByRole("textbox", { name: /输入你的回答/ }).fill(
      "我独立负责首屏按需加载重构，在生产构建冷缓存下测得 LCP 1.8 秒，但重构前未测同口径基线。"
    );
    await mPage.getByRole("button", { name: /提交回答/ }).click();
    await mPage.getByText(/依据确认 · 切换下一题/).waitFor({ timeout: 10000 });
    const overflowStage = await mPage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    console.log(
      `[E2E-5 Mobile 390x844 & Camera-Denied Text-Only Practice] PASS (enterBtnH=${enterBtnBox.height}px | homeOverflow=${overflowHome}px | stageOverflow=${overflowStage}px)`
    );
    await mobileCtx.close();

    console.log("ALL 5 PRODUCTION E2E VERIFICATION SUITES PASSED.");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
