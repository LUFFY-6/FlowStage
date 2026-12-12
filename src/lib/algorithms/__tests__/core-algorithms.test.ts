import { describe, expect, it } from "vitest";
import { verifyResumeClaims } from "@/lib/algorithms/fact-verifier";
import {
  SAMPLE_RAG_DOCUMENTS,
  buildRagDocument,
  cosineSimilarity,
  retrieveRagChunks,
  retrieveRagChunksDualMode,
} from "@/lib/algorithms/personal-rag-engine";
import { rankJobsWithHybridRRF } from "@/lib/algorithms/hybrid-job-ranker";
import { redactPii } from "@/lib/security/pii-redactor";
import { SAMPLE_RESUME } from "@/data/mocks/resume-mock";

describe("fact-verifier (Phase 1 Edge Atomic Screening)", () => {
  it("passes faithful polished claims without fabricated metrics", () => {
    const src = "使用 Spring Boot 和 Redis 优化订单查询，接口响应速度提升明显，支持高并发访问。";
    const polished = "基于 Spring Boot 与 Redis 重构订单查询链路，显著降低接口响应耗时。";
    const report = verifyResumeClaims(src, polished);
    expect(report.unverifiedMetrics).toEqual([]);
    expect(report.faithfulnessScore).toBeGreaterThanOrEqual(80);
    expect(report.auditMode).toBe("edge_rule_screen");
  });

  it("flags fabricated quantitative metrics not present in source", () => {
    const src = "负责校园二手交易平台后端开发，使用 MySQL 和 Redis 存储商品数据。";
    const polished = "主导平台后端重构，峰值吞吐提升至 5000 QPS，P99 延迟降低 65%。";
    const report = verifyResumeClaims(src, polished);
    expect(report.unverifiedMetrics.length).toBeGreaterThanOrEqual(2);
    expect(report.claims.some((c) => c.status === "unverified_metric")).toBe(true);
    expect(report.faithfulnessScore).toBeLessThan(70);
  });

  it("detects unmentioned technical terms introduced by LLM", () => {
    const src = "使用 React 与 TypeScript 开发学生备考工作台页面。";
    const polished = "基于 React、TypeScript 与 Kubernetes 微服务集群构建高可用前端。";
    const report = verifyResumeClaims(src, polished);
    expect(report.newTechTerms).toContain("Kubernetes");
  });
});

describe("personal-rag-engine (Chunking, Sparse BM25 & Dual-Mode Fallback)", () => {
  it("chunks documents with page provenance and retrieves relevant hits", () => {
    const doc = buildRagDocument({
      id: "test-doc-1",
      title: "分布式实验报告.pdf",
      sourceFormat: "PDF",
      rawText:
        "第1页：采用 Redis Lua 脚本实现原子库存预扣减，避免超卖。\n\n第2页：通过 Kafka 异步削峰，在 4800 QPS 压测下 P99 延迟降至 86ms。",
    });
    expect(doc.chunks.length).toBeGreaterThan(0);

    const hits = retrieveRagChunks([doc, ...SAMPLE_RAG_DOCUMENTS], "Redis Lua 库存 4800 QPS", 3);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].citation).toContain("片段");
    expect(hits[0].retrievalMode).toBe("offline_sparse_bm25");
  });

  it("computes cosine similarity accurately", () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosineSimilarity([], [])).toBe(0);
  });

  it("degrades cleanly to offline sparse mode when no API key is configured", async () => {
    const res = await retrieveRagChunksDualMode(
      SAMPLE_RAG_DOCUMENTS,
      "MediaPipe 478 点人脸网格",
      { topK: 2 }
    );
    expect(res.mode).toBe("offline_sparse_bm25");
    expect(res.results.length).toBeGreaterThan(0);
  });
});

describe("hybrid-job-ranker (BM25 + 12D Semantic + RRF)", () => {
  it("ranks matching engineering roles higher than unrelated roles", () => {
    const jobs = [
      {
        id: "j-backend",
        title: "Java / Go 后端开发工程师",
        company: "示例科技",
        jd: "负责 Spring Boot、Redis、MySQL 高并发后端服务开发，熟悉微服务与性能优化。",
      },
      {
        id: "j-sales",
        title: "线下市场推广专员",
        company: "示例传媒",
        jd: "负责校园地推活动执行、传单派发、线下商户谈判与客户回访。",
      },
    ];
    const ranked = rankJobsWithHybridRRF(SAMPLE_RESUME, jobs);
    expect(Object.keys(ranked).length).toBe(2);
    expect(ranked["j-backend"].finalMatchPercent).toBeGreaterThan(
      ranked["j-sales"].finalMatchPercent
    );
  });
});

describe("pii-redactor (Cloud-bound Privacy Guard)", () => {
  it("masks phone numbers, emails, and Chinese ID cards", () => {
    const raw =
      "联系张三：13812345678，邮箱 zhangsan@example.com，身份证 11010120000101123X。";
    const res = redactPii(raw);
    expect(res.redactedCount).toBe(3);
    expect(res.sanitized).not.toContain("13812345678");
    expect(res.sanitized).not.toContain("zhangsan@example.com");
    expect(res.sanitized).not.toContain("11010120000101123X");
    expect(res.sanitized).toContain("[PHONE_1]");
    expect(res.sanitized).toContain("[EMAIL_1]");
    expect(res.sanitized).toContain("[ID_1]");
  });
});
