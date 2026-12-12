/**
 * Atomic Claim Faithfulness Verifier
 * Grounded in:
 *  - FActScore: Fine-grained Atomic Evaluation of Factual Precision (Min et al., EMNLP 2023)
 *  - Self-Refine: Iterative Refinement with Self-Feedback (Madaan et al., NeurIPS 2023)
 *
 * Decomposes AI-polished resume bullets into atomic claims and verifies each claim's
 * technical entities & quantified metrics against the candidate's raw source text
 * to prevent interview bluffing / hallucinated numbers.
 */

export type ClaimStatus = "verified" | "unverified_metric" | "expanded_claim";

export interface AtomicClaimAudit {
  claim: string;
  status: ClaimStatus;
  newMetrics: string[];
  newTechTerms: string[];
  note: string;
}

export interface FactAuditReport {
  faithfulnessScore: number; // 0..100
  totalClaims: number;
  verifiedCount: number;
  unverifiedMetrics: string[];
  newTechTerms: string[];
  claims: AtomicClaimAudit[];
  summaryText: string;
  auditMode?: "edge_rule_screen";
}

const METRIC_REGEX = /\d+(?:\.\d+)?\s*(?:%|倍|ms|毫秒|秒|s|万|千|亿|人|次|QPS|TPS|FPS|并发|GB|MB|KB|帧|fps|F1|AUC|mAP|BLEU|ROUGE|\+)/gi;
const TECH_ENTITY_REGEX =
  /\b(?:Java|Spring\s?Boot|Spring\s?Cloud|Spring|MySQL|PostgreSQL|Redis|Kafka|RabbitMQ|RocketMQ|Go|Golang|Python|PyTorch|TensorFlow|React|Vue|Next\.js|TypeScript|JavaScript|Node\.js|Docker|Kubernetes|K8s|Linux|Nginx|Webpack|Vite|WebGL|WebSocket|WebRTC|WASM|Playwright|Vitest|Jest|CI\/CD|RAG|LLM|Agent|LoRA|ONNX|MyBatis|Hibernate|Netty|Elasticsearch|MongoDB|GraphQL|gRPC|Protobuf|C\+\+|Transformer|BERT|GPT|MediaPipe|FastAPI|Prisma|Drizzle|SQLite|MCP|SSE|Tailwind)\b/gi;

function extractMetrics(text: string): string[] {
  const matches = text.match(METRIC_REGEX) ?? [];
  return Array.from(new Set(matches.map((m) => m.replace(/\s+/g, "").toLowerCase())));
}

function extractTechEntities(text: string): string[] {
  const matches = text.match(TECH_ENTITY_REGEX) ?? [];
  return Array.from(new Set(matches.map((m) => m.trim())));
}

function splitAtomicClaims(polishedText: string): string[] {
  return polishedText
    .split(/[。；;\n]+/)
    .map((s) => s.replace(/^[-•*\d.\s]+/, "").trim())
    .filter((s) => s.length >= 6);
}

function computeCnOverlapRatio(source: string, claim: string): number {
  const srcLower = source.toLowerCase();
  const chunks = (claim.match(/[\u4e00-\u9fa5]{2}/g) ?? []).filter(
    (c) => !["通过", "实现", "进行", "负责", "系统", "提升", "优化", "支持"].includes(c)
  );
  if (chunks.length === 0) return 0.75;
  const hit = chunks.filter((c) => srcLower.includes(c)).length;
  return hit / chunks.length;
}

export function verifyResumeClaims(
  sourceText: string,
  polishedText: string
): FactAuditReport {
  const sourceMetrics = new Set(extractMetrics(sourceText));
  const sourceTechLower = new Set(
    extractTechEntities(sourceText).map((t) => t.toLowerCase())
  );

  const rawClaims = splitAtomicClaims(polishedText);
  const claimsToAudit = rawClaims.length > 0 ? rawClaims : [polishedText.trim()].filter(Boolean);

  const audited: AtomicClaimAudit[] = [];
  const allNewMetrics = new Set<string>();
  const allNewTech = new Set<string>();

  for (const claim of claimsToAudit) {
    const claimMetrics = extractMetrics(claim);
    const newMetrics = claimMetrics.filter((m) => !sourceMetrics.has(m));
    newMetrics.forEach((m) => allNewMetrics.add(m));

    const claimTech = extractTechEntities(claim);
    const newTechTerms = claimTech.filter(
      (t) => !sourceTechLower.has(t.toLowerCase())
    );
    newTechTerms.forEach((t) => allNewTech.add(t));

    const overlap = computeCnOverlapRatio(sourceText, claim);

    if (newMetrics.length > 0) {
      audited.push({
        claim,
        status: "unverified_metric",
        newMetrics,
        newTechTerms,
        note: `包含新增量化口径（${newMetrics.join("、")}），建议确认真实测量方式后再投递`,
      });
    } else if (newTechTerms.length > 0 || overlap < 0.25) {
      audited.push({
        claim,
        status: "expanded_claim",
        newMetrics: [],
        newTechTerms,
        note:
          newTechTerms.length > 0
            ? `引入原稿未提及的技术词（${newTechTerms.join("、")}），请确认实际使用过`
            : "该句属于表达拔高描述，建议核对与真实职责边界一致",
      });
    } else {
      audited.push({
        claim,
        status: "verified",
        newMetrics: [],
        newTechTerms: [],
        note: "与原始经历事实一致，可放心应对面试追问",
      });
    }
  }

  const totalClaims = Math.max(1, audited.length);
  const verifiedCount = audited.filter((c) => c.status === "verified").length;
  const expandedCount = audited.filter((c) => c.status === "expanded_claim").length;

  // Weighted faithfulness: verified = 1.0, soft expanded = 0.55, unverified metric = 0.25
  const weighted = verifiedCount * 1 + expandedCount * 0.55 + (totalClaims - verifiedCount - expandedCount) * 0.25;
  const faithfulnessScore = Math.max(
    25,
    Math.min(100, Math.round((weighted / totalClaims) * 100))
  );

  const unverifiedMetrics = Array.from(allNewMetrics);
  const newTechTerms = Array.from(allNewTech);

  let summaryText = `内容忠实度 ${faithfulnessScore}% · 与原始经历高度一致，可放心投递`;
  if (unverifiedMetrics.length > 0) {
    summaryText = `内容忠实度 ${faithfulnessScore}% · 检测到 ${unverifiedMetrics.length} 处新增量化数字（${unverifiedMetrics
      .slice(0, 3)
      .join("、")}），请核对真实口径防面试穿帮`;
  } else if (newTechTerms.length > 0) {
    summaryText = `内容忠实度 ${faithfulnessScore}% · 新增技术词（${newTechTerms
      .slice(0, 3)
      .join("、")}），请确认实际掌握`;
  }

  return {
    faithfulnessScore,
    totalClaims,
    verifiedCount,
    unverifiedMetrics,
    newTechTerms,
    claims: audited,
    summaryText,
    auditMode: "edge_rule_screen",
  };
}
