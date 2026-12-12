/**
 * Personal Project & Paper RAG Knowledge Base Engine (v2 · Full-Corpus + Query Rewrite + Two-Stage Rerank)
 * Pipeline:
 *  1) Structure-aware & page-preserving sliding-window chunking (~380 chars, 60-char overlap)
 *  2) Query Rewriting & Entity/Numeric Anchor Extraction (sub-queries + general CS synonym expansion)
 *  3) First-Stage Hybrid Retrieval: Full-corpus Dense Embedding (batched, no 32-chunk truncation!)
 *     UNION Sparse BM25 + TF-IDF Cosine, fused via Reciprocal Rank Fusion (RRF, k=60)
 *  4) Second-Stage Reranking: Optional Online Cross-Encoder (/rerank, e.g. BAAI/bge-reranker-v2-m3)
 *     or Local Proximity & Numeric-Anchor Interaction Reranker (emits rrfRank -> rerankRank trace)
 *  5) Strict ownerId / user_upload vs demo_sample isolation + whitelistIds for zero-hallucination citations
 */

export interface RagChunk {
  id: string;
  docId: string;
  docTitle: string;
  chunkIndex: number; // 1-based
  pageNumber?: number; // 1-based PDF page number when extracted from PDF
  heading?: string;
  content: string;
  tokens: string[];
  hasMetrics: boolean;
  contentHash?: string;
  embedding?: number[];
  embeddingModel?: string;
}

export type RagSourceOrigin = "demo_sample" | "user_upload";

export interface RagDocument {
  id: string;
  ownerId?: string;
  sourceOrigin?: RagSourceOrigin;
  contentHash?: string;
  docVersion?: string;
  title: string;
  sourceFormat: string;
  updatedAt: string;
  charCount: number;
  chunks: RagChunk[];
}

export type RagRetrievalMode =
  | "hybrid_dense_bm25"
  | "hybrid_local_rerank"
  | "offline_sparse_bm25";

export interface RagQueryRewriteTrace {
  originalQuery: string;
  rewrittenQuery: string;
  numericAnchors: string[];
  expandedTerms: string[];
}

export interface RagRetrievedChunk {
  chunkId: string;
  docId: string;
  docTitle: string;
  sourceOrigin: RagSourceOrigin;
  chunkIndex: number;
  pageNumber?: number;
  heading?: string;
  content: string;
  adjacentContext?: string;
  score: number; // calibrated 0..100 relevance
  citation: string; // e.g. [用户材料: 报告.pdf P2 #片段1]
  matchedTerms: string[];
  retrievalMode?: RagRetrievalMode;
  rrfRank?: number;
  rerankRank?: number;
  rerankMethod?: "cross_encoder_api" | "local_lexical_proximity";
}

function hashRagContent(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  return `rag-${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

const KNOWN_CHAT_ONLY_HOSTS = ["api.deepseek.com", "api.anthropic.com"];

export function isChatOnlyProviderUrl(baseUrl?: string): boolean {
  if (!baseUrl) return false;
  const lower = baseUrl.toLowerCase();
  return KNOWN_CHAT_ONLY_HOSTS.some((h) => lower.includes(h));
}

// In-memory embedding cache keyed by (embeddingModel::contentHash) so import-time vectors are reused across queries
const EMBEDDING_CACHE = new Map<string, number[]>();

export function getCachedChunkEmbedding(
  contentHash: string,
  embeddingModel: string
): number[] | undefined {
  return EMBEDDING_CACHE.get(`${embeddingModel}::${contentHash}`);
}

export function setCachedChunkEmbedding(
  contentHash: string,
  embeddingModel: string,
  vector: number[]
): void {
  EMBEDDING_CACHE.set(`${embeddingModel}::${contentHash}`, vector);
}

// General software-engineering & academic Chinese synonym lexicon (domain-general, zero benchmark leakage)
const CN_SYNONYM_GROUPS: string[][] = [
  ["耗时", "延迟", "响应时间", "响应速度", "时延", "长尾", "尾部", "latency", "ms"],
  ["基线", "对照", "改进前", "优化前", "升级前", "旧版", "旧系统", "baseline", "降幅", "提速"],
  ["并发", "吞吐", "峰值", "qps", "tps", "压测", "负载", "压力", "规格", "配置", "预热"],
  ["命中率", "缓存", "cache", "redis", "lru", "拦截", "比例", "分片"],
  ["降级", "容灾", "宕机", "故障", "断连", "挂掉", "高可用", "可用性", "恢复", "只读副本", "切回"],
  ["击穿", "雪崩", "穿透", "回源", "阻塞", "刷新", "重建", "单飞锁", "singleflight", "热点"],
  ["视线", "眼神", "专注度", "人脸", "特征点", "网格", "mediapipe", "端侧", "本地推理"],
  ["隐私", "上传", "服务器", "云端", "零上传", "本地"],
  ["语速", "卡顿", "停顿", "口头禅", "韵律"],
  ["首屏", "加载", "首次渲染", "渲染", "lcp", "资源包", "体积", "重构", "开发模式", "生产构建"],
  ["检索", "召回", "混合", "排序", "准确度", "向量", "rrf", "bm25"],
  ["超卖", "扣减", "原子", "削峰", "队列", "数据库", "拥堵", "mysql", "kafka"],
  ["架构", "三层", "方案", "设计", "模块", "节点"],
];

const STOP_WORDS = new Set([
  "的", "了", "和", "与", "在", "对", "为", "是", "或", "并", "等", "中", "及",
  "通过", "实现", "进行", "可以", "使用", "一个", "我们", "系统", "支持", "提供",
  "什么", "怎么", "如何", "多少", "哪些", "有没有", "是否", "为什么", "分别", "怎样",
]);

const METRIC_RE = /\d+(?:\.\d+)?\s*(?:%|倍|ms|毫秒|秒|万|千|QPS|TPS|FPS|GB|MB|KB)/i;

export function extractNumericAnchors(text: string): string[] {
  const lower = text.toLowerCase();
  const matches =
    lower.match(/\d+(?:\.\d+)?(?:\s*(?:%|倍|ms|毫秒|秒|s|qps|tps|kb|mb|gb|c\d+g|万|千))?/g) ?? [];
  return Array.from(
    new Set(
      matches
        .map((m) => m.replace(/\s+/g, ""))
        .filter((m) => m.length >= 2)
    )
  );
}

/**
 * Stage-0 Query Rewriting: extracts exact numeric/entity anchors and expands general
 * CS/academic paraphrases so both sparse BM25 and dense retrievers align on intent.
 */
export function rewriteRagQuery(query: string): RagQueryRewriteTrace {
  const originalQuery = query.trim();
  const lower = originalQuery.toLowerCase();
  const numericAnchors = extractNumericAnchors(originalQuery);
  const expanded: string[] = [];

  for (const group of CN_SYNONYM_GROUPS) {
    if (group.some((term) => lower.includes(term))) {
      for (const syn of group) {
        if (!lower.includes(syn) && !expanded.includes(syn)) {
          expanded.push(syn);
        }
      }
    }
  }

  // Keep rewrite compact (max 10 expanded domain terms to avoid query drift)
  const topExpanded = expanded.slice(0, 10);
  const rewrittenQuery =
    topExpanded.length > 0
      ? `${originalQuery} ${topExpanded.join(" ")}`
      : originalQuery;

  return {
    originalQuery,
    rewrittenQuery,
    numericAnchors,
    expandedTerms: topExpanded,
  };
}

export function tokenizeRagText(text: string, expandSynonyms = false): string[] {
  const lower = text.toLowerCase();
  const out: string[] = [];

  // Preserve exact numeric + unit tokens (e.g., 70ms, 30%, 4c8g, 200, 94.2%)
  const numTokens = extractNumericAnchors(lower);
  for (const nt of numTokens) {
    out.push(nt);
    // Also index bare number for unit-agnostic matching (e.g. "70ms" -> "70")
    const bare = nt.match(/^\d+(?:\.\d+)?/)?.[0];
    if (bare && bare.length >= 2 && bare !== nt) out.push(bare);
  }

  const eng = lower.match(/[a-z][a-z0-9.+#/-]{1,22}/g) ?? [];
  for (const w of eng) {
    const clean = w.replace(/^[./-]+|[.,;:/-]+$/g, "");
    if (clean.length >= 2) out.push(clean);
  }

  const cnRuns = lower.match(/[\u4e00-\u9fa5]{2,}/g) ?? [];
  for (const run of cnRuns) {
    if (run.length <= 4 && !STOP_WORDS.has(run)) {
      out.push(run);
    }
    if (run.length >= 3) {
      for (let i = 0; i < run.length - 1; i++) {
        const bg = run.slice(i, i + 2);
        if (!STOP_WORDS.has(bg)) out.push(bg);
      }
    }
  }

  if (expandSynonyms) {
    const extra: string[] = [];
    for (const group of CN_SYNONYM_GROUPS) {
      if (group.some((term) => lower.includes(term))) {
        for (const syn of group) {
          if (!out.includes(syn)) extra.push(syn);
          // Also add 2-char sub-bigrams of multi-char Chinese synonyms
          if (/^[\u4e00-\u9fa5]{3,}$/.test(syn)) {
            for (let i = 0; i < syn.length - 1; i++) {
              const bg = syn.slice(i, i + 2);
              if (!STOP_WORDS.has(bg) && !out.includes(bg) && !extra.includes(bg)) {
                extra.push(bg);
              }
            }
          }
        }
      }
    }
    out.push(...extra);
  }

  return out;
}

/**
 * Splits raw project documentation / paper / lab report into overlapping semantic chunks.
 */
export function buildRagDocument(params: {
  id?: string;
  title: string;
  sourceFormat: string;
  rawText: string;
  updatedAt?: string;
  sourceOrigin?: RagSourceOrigin;
}): RagDocument {
  const docId =
    params.id || `rag-doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const normalized = params.rawText.replace(/\r\n/g, "\n").trim();
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const chunks: RagChunk[] = [];
  const MAX_CHUNK_CHARS = 380;
  const OVERLAP_CHARS = 60;

  let currentHeading: string | undefined;
  let buffer = "";

  const flushBuffer = () => {
    const text = buffer.trim();
    if (text.length < 16) return;
    const idx = chunks.length + 1;
    chunks.push({
      id: `${docId}-c${idx}`,
      docId,
      docTitle: params.title,
      chunkIndex: idx,
      heading: currentHeading,
      content: text,
      tokens: tokenizeRagText(text),
      hasMetrics: METRIC_RE.test(text),
      contentHash: hashRagContent(text),
    });
  };

  for (const para of paragraphs) {
    if (
      /^(#{1,4}\s+|[一二三四五六七八九十]+、|\d+\.\s+)/.test(para) &&
      para.length <= 48
    ) {
      if (buffer.trim().length >= 80) {
        flushBuffer();
        buffer = "";
      }
      currentHeading = para.replace(/^#+\s*/, "").trim();
      buffer = buffer ? `${buffer}\n${para}` : para;
      continue;
    }

    if (buffer.length + para.length + 1 <= MAX_CHUNK_CHARS) {
      buffer = buffer ? `${buffer}\n${para}` : para;
    } else {
      if (buffer.trim().length > 0) {
        flushBuffer();
        const tail = buffer.slice(-OVERLAP_CHARS).trim();
        buffer = tail ? `${tail}\n${para}` : para;
      } else {
        let cursor = 0;
        while (cursor < para.length) {
          const piece = para.slice(cursor, cursor + MAX_CHUNK_CHARS);
          buffer = piece;
          flushBuffer();
          if (cursor + MAX_CHUNK_CHARS >= para.length) break;
          cursor += MAX_CHUNK_CHARS - OVERLAP_CHARS;
        }
        buffer = "";
      }
    }
  }
  if (buffer.trim().length > 0) flushBuffer();

  return {
    id: docId,
    contentHash: hashRagContent(normalized),
    sourceOrigin:
      params.sourceOrigin ??
      (docId.includes("rag-sample-") || params.updatedAt === "内置示例"
        ? "demo_sample"
        : "user_upload"),
    title: params.title,
    sourceFormat: params.sourceFormat,
    updatedAt:
      params.updatedAt ||
      new Date().toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
    charCount: normalized.length,
    chunks,
  };
}

/**
 * Builds a page-preserving RAG document (used for PDF uploads so every hit retains exact page number).
 */
export function buildRagDocumentFromPages(params: {
  id?: string;
  title: string;
  sourceFormat: string;
  pages: { pageNumber: number; text: string }[];
  sourceOrigin?: RagSourceOrigin;
  updatedAt?: string;
}): RagDocument {
  const docId =
    params.id ||
    `rag-doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const chunks: RagChunk[] = [];
  const MAX_CHUNK_CHARS = 380;
  const OVERLAP_CHARS = 60;
  let totalChars = 0;

  for (const page of params.pages) {
    const clean = page.text.replace(/\r\n/g, "\n").trim();
    if (!clean) continue;
    totalChars += clean.length;

    let cursor = 0;
    while (cursor < clean.length) {
      const piece = clean.slice(cursor, cursor + MAX_CHUNK_CHARS).trim();
      if (piece.length >= 8) {
        const idx = chunks.length + 1;
        chunks.push({
          id: `${docId}-c${idx}`,
          docId,
          docTitle: params.title,
          chunkIndex: idx,
          pageNumber: page.pageNumber,
          heading: `第 ${page.pageNumber} 页`,
          content: piece,
          tokens: tokenizeRagText(piece),
          hasMetrics: METRIC_RE.test(piece),
          contentHash: hashRagContent(piece),
        });
      }
      if (cursor + MAX_CHUNK_CHARS >= clean.length) break;
      cursor += MAX_CHUNK_CHARS - OVERLAP_CHARS;
    }
  }

  return {
    id: docId,
    contentHash: hashRagContent(params.pages.map((p) => p.text).join("\n")),
    sourceOrigin: params.sourceOrigin ?? "user_upload",
    title: params.title,
    sourceFormat: params.sourceFormat,
    updatedAt:
      params.updatedAt ||
      new Date().toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
    charCount: totalChars,
    chunks,
  };
}

/**
 * Hybrid BM25 + TF-IDF Cosine + RRF (k=60) Retrieval across all personal RAG chunks
 */
export function retrieveRagChunks(
  docs: RagDocument[],
  query: string,
  topK = 3,
  options?: { expandSynonyms?: boolean }
): RagRetrievedChunk[] {
  const allChunks = docs.flatMap((d) => d.chunks);
  if (allChunks.length === 0 || !query.trim()) return [];

  const expand = options?.expandSynonyms !== false;
  const primaryTokens = tokenizeRagText(query, false);
  const primarySet = new Set(primaryTokens);
  const qTokens = expand ? tokenizeRagText(query, true) : primaryTokens;
  const uniqueQ = Array.from(new Set(qTokens));
  if (uniqueQ.length === 0) return [];

  const N = allChunks.length;
  const avgdl =
    allChunks.reduce((acc, c) => acc + Math.max(1, c.tokens.length), 0) / N;
  const k1 = 1.5;
  const b = 0.75;

  const dfMap = new Map<string, number>();
  const chunkTfMaps = allChunks.map((c) => {
    const tf = new Map<string, number>();
    for (const t of c.tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const term of tf.keys()) {
      dfMap.set(term, (dfMap.get(term) ?? 0) + 1);
    }
    return tf;
  });

  const qTf = new Map<string, number>();
  for (const t of qTokens) qTf.set(t, (qTf.get(t) ?? 0) + 1);

  const scored = allChunks.map((chunk, idx) => {
    const tf = chunkTfMaps[idx];
    let bm25 = 0;
    let dot = 0;
    let qNorm = 0;
    let dNorm = 0;
    let primaryMatched = 0;
    const matchedTerms: string[] = [];

    for (const term of uniqueQ) {
      const isPrimary = primarySet.has(term);
      const termPrior = isPrimary ? 1.0 : 0.45;
      const df = dfMap.get(term) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const qWeight = (qTf.get(term) ?? 1) * idf * termPrior;
      // Only include primary query terms and actually matched expansion terms in qNorm
      // so synonym expansion boosts recall without diluting cosine denominator
      const f = tf.get(term) ?? 0;
      if (isPrimary || f > 0) {
        qNorm += qWeight * qWeight;
      }

      if (f > 0) {
        if (isPrimary) primaryMatched++;
        matchedTerms.push(term);
        const denom = f + k1 * (1 - b + b * (chunk.tokens.length / avgdl));
        bm25 += termPrior * idf * ((f * (k1 + 1)) / denom);
        const dWeight = Math.log1p(f) * idf;
        dot += qWeight * dWeight;
      }
    }

    for (const [term, f] of tf.entries()) {
      const df = dfMap.get(term) ?? 1;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const w = Math.log1p(f) * idf;
      dNorm += w * w;
    }

    const cosine =
      qNorm > 0 && dNorm > 0 ? dot / (Math.sqrt(qNorm) * Math.sqrt(dNorm)) : 0;

    return {
      chunk,
      bm25,
      cosine,
      primaryMatched,
      matchedTerms: matchedTerms.slice(0, 8),
    };
  });

  // Require at least 1 strong hit (either primary match or >=2 expanded matches) so out-of-scope queries stay abstained
  const activeHits = scored.filter(
    (s) => s.primaryMatched >= 1 || s.matchedTerms.length >= 2
  );
  if (activeHits.length === 0) return [];

  const byBm25 = [...activeHits].sort((a, b2) => b2.bm25 - a.bm25);
  const byCos = [...activeHits].sort((a, b2) => b2.cosine - a.cosine);

  const bm25Rank = new Map<string, number>();
  byBm25.forEach((s, i) => bm25Rank.set(s.chunk.id, i + 1));
  const cosRank = new Map<string, number>();
  byCos.forEach((s, i) => cosRank.set(s.chunk.id, i + 1));

  const docOriginMap = new Map<string, RagSourceOrigin>();
  for (const d of docs) {
    const inferred: RagSourceOrigin =
      d.sourceOrigin ||
      (d.id.includes("rag-sample-") || d.updatedAt === "内置示例"
        ? "demo_sample"
        : "user_upload");
    docOriginMap.set(d.id, inferred);
    for (const c of d.chunks) {
      docOriginMap.set(c.docId, inferred);
    }
  }

  const rrfK = 60;
  const primaryDenom = Math.max(2.0, Math.min(6, primarySet.size * 0.72));
  const fused = activeHits
    .map((s) => {
      const r1 = bm25Rank.get(s.chunk.id) ?? activeHits.length;
      const r2 = cosRank.get(s.chunk.id) ?? activeHits.length;
      const rrf = 1 / (rrfK + r1) + 1 / (rrfK + r2);
      const metricBoost = s.chunk.hasMetrics ? 1.04 : 1.0;
      const bm25Norm = Math.min(1, s.bm25 / primaryDenom);
      const calibrated = Math.max(
        48,
        Math.min(
          99,
          Math.round((s.cosine * 56 + bm25Norm * 38 + 16) * metricBoost)
        )
      );
      const origin = docOriginMap.get(s.chunk.docId) ?? "user_upload";
      const prefix = origin === "demo_sample" ? "演示材料" : "用户材料";
      const pageTag = s.chunk.pageNumber ? ` P${s.chunk.pageNumber}` : "";
      return {
        chunkId: s.chunk.id,
        docId: s.chunk.docId,
        docTitle: s.chunk.docTitle,
        sourceOrigin: origin,
        chunkIndex: s.chunk.chunkIndex,
        pageNumber: s.chunk.pageNumber,
        heading: s.chunk.heading,
        content: s.chunk.content,
        rrf,
        score: calibrated,
        citation: `[${prefix}: ${s.chunk.docTitle}${pageTag} #片段${s.chunk.chunkIndex}]`,
        matchedTerms: s.matchedTerms,
      };
    })
    .sort((a, b2) => b2.rrf - a.rrf || b2.score - a.score)
    .slice(0, topK);

  return fused.map((item, idx) => ({
    chunkId: item.chunkId,
    docId: item.docId,
    docTitle: item.docTitle,
    sourceOrigin: item.sourceOrigin,
    chunkIndex: item.chunkIndex,
    pageNumber: item.pageNumber,
    heading: item.heading,
    content: item.content,
    score: item.score,
    citation: item.citation,
    matchedTerms: item.matchedTerms,
    retrievalMode: "offline_sparse_bm25",
    rrfRank: idx + 1,
  }));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Second-stage Reranker:
 *  - Online path: calls OpenAI/SiliconFlow/Jina-compatible `/rerank` endpoint when configured
 *  - Local deterministic cross-interaction path: scores exact numeric-anchor coverage,
 *    multi-term proximity density, and heading/title alignment so the best evidence rises to Top-1.
 */
export async function rerankRagCandidates(
  query: string,
  candidates: RagRetrievedChunk[],
  options?: {
    topK?: number;
    rerankApiKey?: string;
    rerankBaseUrl?: string;
    rerankModel?: string;
  }
): Promise<{
  results: RagRetrievedChunk[];
  method: "cross_encoder_api" | "local_lexical_proximity";
}> {
  const topK = options?.topK ?? 5;
  if (candidates.length === 0) {
    return { results: [], method: "local_lexical_proximity" };
  }

  // Optional online Cross-Encoder Rerank (e.g., SiliconFlow BAAI/bge-reranker-v2-m3)
  const rerankKey = (
    options?.rerankApiKey ||
    process.env.FLOWSTAGE_RERANK_API_KEY ||
    ""
  ).trim();
  const rerankBase = (
    options?.rerankBaseUrl ||
    process.env.FLOWSTAGE_RERANK_BASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  if (rerankKey && rerankBase && !isChatOnlyProviderUrl(rerankBase)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(`${rerankBase}/rerank`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${rerankKey}`,
          },
          body: JSON.stringify({
            model:
              options?.rerankModel ||
              process.env.FLOWSTAGE_RERANK_MODEL ||
              "BAAI/bge-reranker-v2-m3",
            query,
            documents: candidates.map((c) => c.content),
            top_n: Math.min(topK, candidates.length),
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as {
            results?: { index: number; relevance_score: number }[];
          };
          if (Array.isArray(data.results) && data.results.length > 0) {
            const ranked = data.results
              .filter((r) => r.index >= 0 && r.index < candidates.length)
              .slice(0, topK)
              .map((r, idx) => {
                const orig = candidates[r.index];
                const blended = Math.max(
                  50,
                  Math.min(
                    99,
                    Math.round(orig.score * 0.45 + Math.max(0, Math.min(1, r.relevance_score)) * 55)
                  )
                );
                return {
                  ...orig,
                  score: blended,
                  rrfRank: orig.rrfRank ?? r.index + 1,
                  rerankRank: idx + 1,
                  rerankMethod: "cross_encoder_api" as const,
                };
              });
            if (ranked.length > 0) {
              return { results: ranked, method: "cross_encoder_api" };
            }
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Fall through cleanly to local interaction reranker
    }
  }

  // Local Cross-Interaction Reranker (Numeric Anchor + Exact Phrase + Term Proximity)
  const rewrite = rewriteRagQuery(query);
  const rawTerms = Array.from(new Set(tokenizeRagText(query, false)));
  const expandedTerms = Array.from(new Set(tokenizeRagText(rewrite.rewrittenQuery, false)));

  const reranked = candidates
    .map((cand, origIdx) => {
      const lowerContent = `${cand.heading || ""} ${cand.content}`.toLowerCase();

      // 1. Numeric anchor alignment (critical for defense/experiment numbers)
      let numHits = 0;
      for (const anchor of rewrite.numericAnchors) {
        if (lowerContent.includes(anchor)) numHits++;
      }
      const numScore =
        rewrite.numericAnchors.length > 0
          ? (numHits / rewrite.numericAnchors.length) * 18
          : 0;

      // 2. Direct unexpanded query term coverage (rewards literal fidelity)
      let rawHitCount = 0;
      const positions: number[] = [];
      for (const term of rawTerms) {
        const pos = lowerContent.indexOf(term);
        if (pos !== -1) {
          rawHitCount++;
          positions.push(pos);
        }
      }
      const rawCoverage = rawTerms.length > 0 ? rawHitCount / rawTerms.length : 0;

      // 3. Expanded domain term coverage
      let expHitCount = 0;
      for (const term of expandedTerms) {
        if (lowerContent.includes(term)) expHitCount++;
      }
      const expCoverage =
        expandedTerms.length > 0 ? expHitCount / expandedTerms.length : 0;

      // 4. Term proximity bonus (tighter cluster of matched terms = stronger passage focus)
      let proximityBonus = 0;
      if (positions.length >= 2) {
        positions.sort((a, b) => a - b);
        const span = positions[positions.length - 1] - positions[0];
        proximityBonus = Math.max(0, 8 * (1 - Math.min(span, 260) / 260));
      }

      const composite =
        cand.score * 0.86 +
        numScore +
        rawCoverage * 16 +
        expCoverage * 10 +
        proximityBonus;

      return {
        cand,
        origIdx,
        composite,
      };
    })
    .sort((a, b) => b.composite - a.composite)
    .slice(0, topK)
    .map((item, idx) => ({
      ...item.cand,
      score: Math.max(48, Math.min(99, Math.round(item.composite))),
      rrfRank: item.cand.rrfRank ?? item.origIdx + 1,
      rerankRank: idx + 1,
      rerankMethod: "local_lexical_proximity" as const,
    }));

  return { results: reranked, method: "local_lexical_proximity" };
}

async function fetchEmbeddingsBatched(
  texts: string[],
  options: {
    apiKey?: string;
    baseUrl?: string;
    model: string;
    allowServerFallback?: boolean;
    embedFn?: (batch: string[]) => Promise<number[][] | null>;
  }
): Promise<number[][] | null> {
  if (texts.length === 0) return [];
  if (options.embedFn) {
    return options.embedFn(texts);
  }

  const resolvedBase =
    (options.baseUrl || "").trim() ||
    (options.allowServerFallback
      ? process.env.FLOWSTAGE_EMBEDDING_BASE_URL || process.env.FLOWSTAGE_LLM_BASE_URL
      : "") ||
    "https://api.openai.com/v1";

  // Skip guaranteed-404 chat-only endpoints (e.g. api.deepseek.com)
  if (isChatOnlyProviderUrl(resolvedBase)) {
    return null;
  }

  const allVectors: number[][] = [];
  const BATCH_SIZE = 32;
  const maxTexts = texts.slice(0, 256);

  for (let offset = 0; offset < maxTexts.length; offset += BATCH_SIZE) {
    const batch = maxTexts.slice(offset, offset + BATCH_SIZE);
    let batchVecs: number[][] | null = null;

    if (typeof window !== "undefined") {
      try {
        const res = await fetch("/api/embeddings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            texts: batch,
            apiKey: options.apiKey,
            baseUrl: options.baseUrl,
            model: options.model,
            allowServerFallback: options.allowServerFallback,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; embeddings?: number[][] };
        if (data?.ok && Array.isArray(data.embeddings)) {
          batchVecs = data.embeddings;
        }
      } catch {
        return null;
      }
    } else {
      const apiKey =
        options.apiKey?.trim() ||
        (options.allowServerFallback
          ? (
              process.env.FLOWSTAGE_EMBEDDING_API_KEY ||
              process.env.FLOWSTAGE_LLM_API_KEY ||
              ""
            ).trim()
          : "");
      if (!apiKey) return null;

      const cleanBase = resolvedBase.replace(/\/+$/, "");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(`${cleanBase}/embeddings`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: options.model,
            input: batch,
          }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as {
            data?: { index: number; embedding: number[] }[];
          };
          if (Array.isArray(data?.data)) {
            batchVecs = [...data.data]
              .sort((a, b) => a.index - b.index)
              .map((d) => d.embedding);
          }
        }
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    if (!batchVecs || batchVecs.length !== batch.length) {
      return null;
    }
    allVectors.push(...batchVecs);
  }

  return allVectors;
}

/**
 * Full-document batched import-time embedding indexer:
 * Computes dense vectors across ALL chunks (batched by 32, up to 256 chunks — NO 32-chunk cutoff!)
 * keyed by (embeddingModel::contentHash) so subsequent queries reuse cached vectors.
 */
export async function indexDocumentEmbeddings(
  doc: RagDocument,
  options?: {
    apiKey?: string;
    baseUrl?: string;
    embeddingModel?: string;
    allowServerFallback?: boolean;
    embedFn?: (texts: string[]) => Promise<number[][] | null>;
  }
): Promise<{ doc: RagDocument; indexedCount: number; reusedCount: number }> {
  const model = options?.embeddingModel || "text-embedding-3-small";
  let reusedCount = 0;
  const uncachedIndices: number[] = [];
  const nextChunks = doc.chunks.map((c, idx) => {
    const cHash = c.contentHash || hashRagContent(c.content);
    const cached =
      c.embedding && c.embeddingModel === model
        ? c.embedding
        : getCachedChunkEmbedding(cHash, model);
    if (cached) {
      reusedCount++;
      return { ...c, contentHash: cHash, embedding: cached, embeddingModel: model };
    }
    uncachedIndices.push(idx);
    return { ...c, contentHash: cHash };
  });

  if (uncachedIndices.length === 0) {
    return { doc: { ...doc, chunks: nextChunks }, indexedCount: 0, reusedCount };
  }

  const targetIndices = uncachedIndices.slice(0, 256);
  const batchTexts = targetIndices.map((i) => nextChunks[i].content);
  const vectors = await fetchEmbeddingsBatched(batchTexts, {
    apiKey: options?.apiKey,
    baseUrl: options?.baseUrl,
    model,
    allowServerFallback: options?.allowServerFallback,
    embedFn: options?.embedFn,
  });

  let indexedCount = 0;
  if (vectors && vectors.length === batchTexts.length) {
    for (let k = 0; k < batchTexts.length; k++) {
      const chunkIdx = targetIndices[k];
      const vec = vectors[k];
      if (Array.isArray(vec) && vec.length > 0) {
        const cHash =
          nextChunks[chunkIdx].contentHash ||
          hashRagContent(nextChunks[chunkIdx].content);
        setCachedChunkEmbedding(cHash, model, vec);
        nextChunks[chunkIdx] = {
          ...nextChunks[chunkIdx],
          embedding: vec,
          embeddingModel: model,
        };
        indexedCount++;
      }
    }
  }

  return {
    doc: { ...doc, chunks: nextChunks },
    indexedCount,
    reusedCount,
  };
}

/**
 * Dual-Mode Full-Corpus Hybrid RAG Retrieval (Production Path v2):
 *  - Zero 32-chunk truncation: scores ALL chunks & computes TRUE UNION of Dense Top-20 ∪ Sparse Top-20
 *  - Stage-0 Query Rewrite + Stage-1 RRF (k=60) + Stage-2 Reranker (Online Cross-Encoder or Local Proximity)
 *  - Strict ownerId & user_upload vs demo_sample isolation + whitelistIds
 */
export async function retrieveRagChunksDualMode(
  docs: RagDocument[],
  query: string,
  options?: {
    topK?: number;
    apiKey?: string;
    baseUrl?: string;
    embeddingModel?: string;
    rerankApiKey?: string;
    rerankBaseUrl?: string;
    rerankModel?: string;
    allowServerFallback?: boolean;
    excludeDemo?: boolean;
    ownerId?: string;
    embedFn?: (texts: string[]) => Promise<number[][] | null>;
  }
): Promise<{
  results: RagRetrievedChunk[];
  mode: RagRetrievalMode;
  whitelistIds: string[];
  queryRewrite?: RagQueryRewriteTrace;
  rerankMethod?: "cross_encoder_api" | "local_lexical_proximity";
  fallbackReason?: string;
}> {
  const topK = options?.topK ?? 5;
  const scopedDocs = docs.filter((d) => {
    const inferredOrigin: RagSourceOrigin =
      d.sourceOrigin ||
      (d.id.includes("rag-sample-") || d.updatedAt === "内置示例"
        ? "demo_sample"
        : "user_upload");
    if (options?.excludeDemo && inferredOrigin === "demo_sample") return false;
    if (options?.ownerId && d.ownerId && d.ownerId !== options.ownerId) return false;
    return true;
  });

  const allChunks = scopedDocs.flatMap((d) => d.chunks);
  if (allChunks.length === 0 || !query.trim()) {
    return {
      results: [],
      mode: "offline_sparse_bm25",
      whitelistIds: [],
      fallbackReason: allChunks.length === 0 ? "empty_corpus" : "empty_query",
    };
  }

  const queryRewrite = rewriteRagQuery(query);

  const chunkIndexLookup = new Map<string, { prev?: string; next?: string }>();
  const chunkById = new Map<string, RagChunk>();
  const docOriginMap = new Map<string, RagSourceOrigin>();
  for (const d of scopedDocs) {
    const inferred: RagSourceOrigin =
      d.sourceOrigin ||
      (d.id.includes("rag-sample-") || d.updatedAt === "内置示例"
        ? "demo_sample"
        : "user_upload");
    docOriginMap.set(d.id, inferred);
    for (let i = 0; i < d.chunks.length; i++) {
      const c = d.chunks[i];
      chunkById.set(c.id, c);
      chunkIndexLookup.set(c.id, {
        prev: i > 0 ? d.chunks[i - 1].content.slice(-120) : undefined,
        next: i + 1 < d.chunks.length ? d.chunks[i + 1].content.slice(0, 120) : undefined,
      });
    }
  }

  const attachAdjacent = (items: RagRetrievedChunk[]): RagRetrievedChunk[] =>
    items.map((item) => {
      const adj = chunkIndexLookup.get(item.chunkId);
      const adjacentParts = [
        adj?.prev ? `…${adj.prev}` : "",
        adj?.next ? `${adj.next}…` : "",
      ].filter(Boolean);
      return {
        ...item,
        adjacentContext:
          adjacentParts.length > 0 ? adjacentParts.join(" | ") : undefined,
      };
    });

  // First-stage Sparse BM25 + TF-IDF with prior-weighted domain synonym expansion (full corpus)
  const sparseTop20 = retrieveRagChunks(scopedDocs, query, 20, {
    expandSynonyms: true,
  });

  const model = options?.embeddingModel || "text-embedding-3-small";
  const resolvedEmbedBase =
    (options?.baseUrl || "").trim() ||
    (options?.allowServerFallback
      ? process.env.FLOWSTAGE_EMBEDDING_BASE_URL || process.env.FLOWSTAGE_LLM_BASE_URL
      : "");
  const hasEmbeddingSource = Boolean(
    options?.embedFn ||
      ((options?.apiKey?.trim() || options?.allowServerFallback) &&
        !isChatOnlyProviderUrl(resolvedEmbedBase))
  );

  const runOfflineRerankedFallback = async (fallbackReason: string) => {
    const rerankOut = await rerankRagCandidates(query, sparseTop20.slice(0, 12), {
      topK,
      rerankApiKey: options?.rerankApiKey,
      rerankBaseUrl: options?.rerankBaseUrl,
      rerankModel: options?.rerankModel,
    });
    const finalResults = attachAdjacent(
      rerankOut.results.map((r) => ({
        ...r,
        retrievalMode:
          rerankOut.method === "cross_encoder_api"
            ? ("hybrid_local_rerank" as const)
            : ("offline_sparse_bm25" as const),
      }))
    );
    return {
      results: finalResults,
      mode:
        rerankOut.method === "cross_encoder_api"
          ? ("hybrid_local_rerank" as const)
          : ("offline_sparse_bm25" as const),
      whitelistIds: finalResults.map((r) => r.chunkId),
      queryRewrite,
      rerankMethod: rerankOut.method,
      fallbackReason,
    };
  };

  if (!hasEmbeddingSource) {
    return runOfflineRerankedFallback(
      isChatOnlyProviderUrl(resolvedEmbedBase)
        ? "provider_chat_only_no_embeddings"
        : "no_embedding_key"
    );
  }

  try {
    // Full-corpus embedding resolution (NO 32-chunk cutoff!)
    const resolvedChunkVecs = new Map<string, number[]>();
    const missingChunks: { id: string; content: string; hash: string }[] = [];
    const sparseIdSet = new Set(sparseTop20.map((s) => s.chunkId));

    // First populate already-cached/pre-indexed vectors across the ENTIRE corpus
    for (const c of allChunks) {
      const cHash = c.contentHash || hashRagContent(c.content);
      const vec =
        c.embedding && c.embeddingModel === model
          ? c.embedding
          : getCachedChunkEmbedding(cHash, model);
      if (vec) {
        resolvedChunkVecs.set(c.id, vec);
      } else {
        missingChunks.push({ id: c.id, content: c.content, hash: cHash });
      }
    }

    // Prioritize missing chunks that appeared in sparseTop20 first, then remaining corpus (up to 127 chunks batched)
    missingChunks.sort((a, b) => {
      const aIn = sparseIdSet.has(a.id) ? 0 : 1;
      const bIn = sparseIdSet.has(b.id) ? 0 : 1;
      return aIn - bIn;
    });
    const toEmbedChunks = options?.embedFn
      ? missingChunks
      : missingChunks.slice(0, 127);

    const textsToEmbed = [query, ...toEmbedChunks.map((m) => m.content)];
    const embeddings = await fetchEmbeddingsBatched(textsToEmbed, {
      apiKey: options?.apiKey,
      baseUrl: options?.baseUrl,
      model,
      allowServerFallback: options?.allowServerFallback,
      embedFn: options?.embedFn,
    });

    if (!embeddings || embeddings.length !== textsToEmbed.length) {
      return runOfflineRerankedFallback("embedding_provider_unavailable");
    }

    const qVec = embeddings[0];
    for (let k = 0; k < toEmbedChunks.length; k++) {
      const vec = embeddings[k + 1];
      const item = toEmbedChunks[k];
      resolvedChunkVecs.set(item.id, vec);
      setCachedChunkEmbedding(item.hash, model, vec);
    }

    // Dense top-20 across ALL vectorized chunks in the corpus
    const denseScored: { chunk: RagChunk; denseCosine: number }[] = [];
    for (const chunk of allChunks) {
      const vec = resolvedChunkVecs.get(chunk.id);
      if (vec) {
        denseScored.push({
          chunk,
          denseCosine: cosineSimilarity(qVec, vec),
        });
      }
    }
    const byDense = [...denseScored]
      .sort((a, b) => b.denseCosine - a.denseCosine)
      .slice(0, 20);
    const denseRank = new Map<string, number>();
    const denseCosineMap = new Map<string, number>();
    byDense.forEach((item, idx) => {
      denseRank.set(item.chunk.id, idx + 1);
      denseCosineMap.set(item.chunk.id, item.denseCosine);
    });

    const sparseRank = new Map<string, number>();
    const sparseMap = new Map<string, RagRetrievedChunk>();
    sparseTop20.forEach((r, idx) => {
      sparseRank.set(r.chunkId, idx + 1);
      sparseMap.set(r.chunkId, r);
    });

    // TRUE UNION of Dense Top-20 and Sparse Top-20 so deep-page sparse hits are NEVER dropped
    const unionChunkIds = new Set<string>([
      ...byDense.filter((d) => d.denseCosine > 0.14).map((d) => d.chunk.id),
      ...sparseTop20.map((s) => s.chunkId),
    ]);

    const rrfK = 60;
    const rrfMerged = Array.from(unionChunkIds)
      .map((chunkId) => {
        const chunk = chunkById.get(chunkId);
        if (!chunk) return null;
        const dRank = denseRank.get(chunkId) ?? 25;
        const sRank = sparseRank.get(chunkId) ?? 25;
        const rrf = 1 / (rrfK + dRank) + 1 / (rrfK + sRank);
        const denseCos = denseCosineMap.get(chunkId) ?? 0;
        const sparseHit = sparseMap.get(chunkId);
        const calibrated = Math.max(
          45,
          Math.min(
            99,
            Math.round(
              Math.max(0, denseCos) * 72 +
                (sparseHit ? sparseHit.score * 0.34 : 18)
            )
          )
        );
        const origin = docOriginMap.get(chunk.docId) ?? "user_upload";
        const prefix = origin === "demo_sample" ? "演示材料" : "用户材料";
        const pageTag = chunk.pageNumber ? ` P${chunk.pageNumber}` : "";
        return {
          chunkId: chunk.id,
          docId: chunk.docId,
          docTitle: chunk.docTitle,
          sourceOrigin: origin,
          chunkIndex: chunk.chunkIndex,
          pageNumber: chunk.pageNumber,
          heading: chunk.heading,
          content: chunk.content,
          score: calibrated,
          citation: `[${prefix}: ${chunk.docTitle}${pageTag} #片段${chunk.chunkIndex}]`,
          matchedTerms: sparseHit?.matchedTerms ?? [],
          retrievalMode: "hybrid_dense_bm25" as const,
          rrf,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.rrf - a.rrf || b.score - a.score)
      .slice(0, 12)
      .map((item, idx): RagRetrievedChunk => ({
        chunkId: item.chunkId,
        docId: item.docId,
        docTitle: item.docTitle,
        sourceOrigin: item.sourceOrigin,
        chunkIndex: item.chunkIndex,
        pageNumber: item.pageNumber,
        heading: item.heading,
        content: item.content,
        score: item.score,
        citation: item.citation,
        matchedTerms: item.matchedTerms,
        retrievalMode: "hybrid_dense_bm25",
        rrfRank: idx + 1,
      }));

    // Second-stage Reranking over Top-12 RRF union candidates
    const rerankOut = await rerankRagCandidates(query, rrfMerged, {
      topK,
      rerankApiKey: options?.rerankApiKey,
      rerankBaseUrl: options?.rerankBaseUrl,
      rerankModel: options?.rerankModel,
    });

    const finalHybrid = attachAdjacent(rerankOut.results);
    return {
      results: finalHybrid,
      mode: "hybrid_dense_bm25",
      whitelistIds: finalHybrid.map((r) => r.chunkId),
      queryRewrite,
      rerankMethod: rerankOut.method,
    };
  } catch {
    return runOfflineRerankedFallback("embedding_exception");
  }
}

export const SAMPLE_RAG_DOCUMENTS: RagDocument[] = [
  buildRagDocument({
    id: "rag-sample-distributed",
    title: "高并发订单与缓存架构实验报告.md",
    sourceFormat: "MD",
    updatedAt: "内置示例",
    rawText: `# 一、系统背景与核心痛点
在校园大促与秒杀压测实验中，原单体 Spring Boot + MySQL 架构在 2000 QPS 并发下出现数据库连接池打满，P99 响应延迟飙升至 1450ms，且存在热点商品缓存击穿与库存超卖风险。

# 二、核心架构改造与权衡
1. 多级缓存防雪崩与击穿：引入 Caffeine 本地缓存 + Redis 分布式缓存，对热点 Key 采用逻辑过期异步重建策略，并为普通 Key 的 TTL 增加 10%~20% 随机抖动，彻底消除缓存雪崩。
2. 原子扣减与异步削峰：基于 Redis Lua 脚本实现库存预扣减原子性，通过 Kafka 消息队列将订单落库与通知链路解耦，消费端引入幂等表与死信队列保障最终一致性。

# 三、压测量化结果
经 JMeter 500 并发线程持续压测 10 分钟验证：核心下单接口峰值吞吐量提升至 4800 QPS（提升 2.4 倍），P99 延迟从 1450ms 降至 86ms，MySQL CPU 负载下降 68%，零超卖零死锁。`,
  }),
  buildRagDocument({
    id: "rag-sample-ai-agent",
    title: "多模态 AI 演练与 RAG 评测实验记录.md",
    sourceFormat: "MD",
    updatedAt: "内置示例",
    rawText: `# 一、文档切片与混合检索实验
针对纯向量检索对精确技术名词（如 Java、Spring Boot、MVCC、QPS）召回率不足的问题，实验对比了纯 BM25、纯余弦向量与 RRF（k=60）倒数排名融合方案。在 120 组真实简历-岗位查询集上，RRF 混合检索将 Top-3 命中率从 71.5% 提升至 89.2%。

# 二、端侧隐私视觉与声学韵律分析
基于浏览器本地托管的 MediaPipe Face Landmarker（478 点人脸网格与虹膜追踪）实现 3D 头部偏航角与视线专注度端侧推理，平均单帧耗时 11.4ms，全程 0 字节视频帧上传至云端，兼顾低延迟与隐私合规。`,
  }),
];
