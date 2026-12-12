import { describe, expect, it } from "vitest";
import {
  FLOWSTAGE_MCP_TOOLS,
  executeFlowStageMcpTool,
} from "@/lib/mcp/flowstage-tools";
import { GET as mcpGet, POST as mcpPost } from "@/app/api/mcp/route";
import { KAOYAN_UNIVERSITIES } from "@/data/kaoyan-university-directory";
import { getKaoyanCutoffs } from "@/data/universities-985-211";
import { searchSchoolsByMajor } from "@/lib/kaoyan-major-search";
import { WEB_VERIFIED_2026_CUTOFFS } from "@/data/kaoyan-web-verified-2026";
import { SAMPLE_RESUME } from "@/data/mocks/resume-mock";
import { SAMPLE_RAG_DOCUMENTS } from "@/lib/algorithms/personal-rag-engine";

describe("MCP JSON-RPC 2.0 Endpoint & Tools", () => {
  it("exposes tool metadata on GET /api/mcp", async () => {
    const res = await mcpGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      protocol: string;
      toolCount: number;
      tools: { name: string }[];
    };
    expect(body.protocol).toBe("MCP");
    expect(body.toolCount).toBe(FLOWSTAGE_MCP_TOOLS.length);
    expect(body.tools.some((t) => t.name === "lookup_kaoyan_scores")).toBe(true);
  });

  it("handles initialize and tools/list via POST /api/mcp", async () => {
    const initReq = new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
    });
    const initRes = await mcpPost(initReq);
    const initData = (await initRes.json()) as {
      jsonrpc: string;
      result: { protocolVersion: string };
    };
    expect(initData.jsonrpc).toBe("2.0");
    expect(initData.result.protocolVersion).toBe("2024-11-05");

    const listReq = new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    });
    const listRes = await mcpPost(listReq);
    const listData = (await listRes.json()) as {
      result: { tools: { name: string }[] };
    };
    expect(listData.result.tools.length).toBe(FLOWSTAGE_MCP_TOOLS.length);
  });

  it("executes audit_resume_faithfulness and retrieve_personal_knowledge tools", () => {
    const audit = executeFlowStageMcpTool(
      "audit_resume_faithfulness",
      {
        sourceText: "负责前端页面开发。",
        polishedText: "主导前端重构，首屏加载速度提升 80%，并发支持 10000 QPS。",
      },
      { resume: SAMPLE_RESUME }
    );
    expect(audit.ok).toBe(true);
    expect(Array.isArray(audit.data.unverifiedMetrics)).toBe(true);
    expect((audit.data.unverifiedMetrics as string[]).length).toBeGreaterThan(0);

    const rag = executeFlowStageMcpTool(
      "retrieve_personal_knowledge",
      { query: "Redis Lua 高并发" },
      { ragDocs: SAMPLE_RAG_DOCUMENTS }
    );
    expect(rag.ok).toBe(true);
    expect((rag.citations ?? []).length).toBeGreaterThan(0);
  });
});

describe("Kaoyan 116-University 2024-2026 Cutoff Coverage & Exact Matching", () => {
  it("covers all 116 universities across 2024, 2025, and 2026", () => {
    expect(KAOYAN_UNIVERSITIES.length).toBe(116);
    for (const u of KAOYAN_UNIVERSITIES) {
      const records = getKaoyanCutoffs(u.id, "全部专业", false);
      const years = new Set(records.map((r) => r.year));
      expect(years.has(2024)).toBe(true);
      expect(years.has(2025)).toBe(true);
      expect(years.has(2026)).toBe(true);
    }
  });

  it("returns exact computer science cutoffs for 西南大学 without truncation", () => {
    const res = executeFlowStageMcpTool(
      "lookup_kaoyan_scores",
      {
        query: "西南大学 计算机科学与技术",
      },
      {}
    );
    expect(res.ok).toBe(true);
    const records = (res.data.records as { majorName: string; year: number }[]) || [];
    expect(records.length).toBeGreaterThanOrEqual(4);
    expect(records.every((r) => r.majorName.includes("计算机科学与技术"))).toBe(true);
  });

  it("does NOT mis-match 2-digit discipline code '02' inside year '2026' when querying 清华大学计算机2026年复试线多少", () => {
    const res = executeFlowStageMcpTool(
      "lookup_kaoyan_scores",
      {
        query: "清华大学计算机2026年复试线多少",
      },
      {}
    );
    expect(res.ok).toBe(true);
    const md = String(res.data.formattedMarkdown || "");
    expect(md).not.toContain("专业：02");
    expect(md).not.toContain("经济学");
    expect(md).toContain("计算机");
  });

  it("unifies university tiers strictly into 985 (39) and 211 (77) and ensures all web-verified records have https sourceUrl", () => {
    const u985 = KAOYAN_UNIVERSITIES.filter((u) => u.tier === "985");
    const u211 = KAOYAN_UNIVERSITIES.filter((u) => u.tier === "211");
    expect(u985.length).toBe(39);
    expect(u211.length).toBe(77);
    expect(WEB_VERIFIED_2026_CUTOFFS.length).toBeGreaterThanOrEqual(45);
    for (const rec of WEB_VERIFIED_2026_CUTOFFS) {
      expect(rec.sourceUrl.startsWith("https://")).toBe(true);
      expect(rec.sourceTitle.trim().length).toBeGreaterThan(4);
    }
  });

  it("supports USTC multiple departments & academic/professional degree separation", () => {
    const ustc = getKaoyanCutoffs("ustc", "全部专业", false);
    expect(ustc.some((c) => c.department.includes("软件学院") && c.degreeType === "专业硕士")).toBe(true);
    expect(ustc.some((c) => c.department.includes("计算机科学与技术学院") && c.degreeType === "学术硕士")).toBe(true);
    expect(ustc.some((c) => c.department.includes("网络空间安全学院"))).toBe(true);
    expect(ustc.some((c) => c.department.includes("人工智能与数据科学学院"))).toBe(true);
  });

  it("supports reverse major-to-schools search across 985/211 with synonym & code expansion", () => {
    const res = searchSchoolsByMajor({
      query: "软件工程",
      tier: "985",
      degreeType: "专业硕士",
      deptLineOnly: true,
    });
    expect(res.totalMatchedCount).toBeGreaterThanOrEqual(5);
    const uniIds = new Set(res.rows.map((r) => r.universityId));
    expect(uniIds.has("ustc")).toBe(true);
    expect(uniIds.has("tsinghua")).toBe(true);
    expect(res.rows.every((r) => r.tier === "985" && r.degreeType === "专业硕士")).toBe(true);

    // Also test MCP reverse major query
    const mcpReverse = executeFlowStageMcpTool(
      "lookup_kaoyan_scores",
      { query: "985 软件工程专硕复试线" },
      {}
    );
    expect(mcpReverse.ok).toBe(true);
    expect(String(mcpReverse.data.formattedMarkdown || "")).toContain("按专业查学校");
  });
});
