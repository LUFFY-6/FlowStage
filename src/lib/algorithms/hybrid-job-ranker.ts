/**
 * Hybrid Person-Job Fit Ranking Engine
 * Grounded in:
 *  - Okapi BM25 lexical retrieval (Robertson & Zaragoza)
 *  - Reciprocal Rank Fusion (Cormack et al., SIGIR 2009): RRF(d) = sum(1 / (k + rank_r(d))), k = 60
 *  - Multi-dimensional Role-Aware Semantic Projection (inspired by EMNLP 2025 Industry Talent Ranking)
 */

import type { ResumeProfile } from "@/data/mocks/resume-mock";
import { analyzeJdMatch } from "@/lib/resume-intelligence";

export interface RankableJobItem {
  id: string;
  title: string;
  company: string;
  jd: string;
}

export interface HybridJobRankScore {
  jobId: string;
  bm25Score: number;
  bm25Rank: number;
  semanticCosine: number; // 0..1
  semanticRank: number;
  rrfScore: number;
  finalMatchPercent: number; // 18..96 calibrated percentage
  matchedCount: number;
  totalExtracted: number;
}

// 12-Dimensional Role Capability Semantic Basis
const SEMANTIC_AXES: { name: string; terms: string[]; weight: number }[] = [
  {
    name: "backend",
    terms: ["java", "spring", "springboot", "springcloud", "go", "golang", "c++", "后端", "服务端", "微服务", "接口", "业务逻辑", "服务逻辑"],
    weight: 1.25,
  },
  {
    name: "frontend",
    terms: ["react", "vue", "typescript", "javascript", "next", "nextjs", "vite", "css", "html", "前端", "小程序", "鸿蒙", "web"],
    weight: 1.25,
  },
  {
    name: "ai_llm",
    terms: ["ai", "llm", "rag", "agent", "pytorch", "tensorflow", "python", "大模型", "人工智能", "算法", "机器学习", "深度学习", "prompt", "nlp", "cv"],
    weight: 1.3,
  },
  {
    name: "storage_cache",
    terms: ["mysql", "postgresql", "redis", "mongodb", "sql", "elasticsearch", "数据库", "缓存", "存储", "索引", "hibernate", "mybatis"],
    weight: 1.15,
  },
  {
    name: "distributed_scale",
    terms: ["高并发", "分布式", "kafka", "mq", "消息队列", "架构", "限流", "熔断", "降级", "高可用", "负载均衡", "调度"],
    weight: 1.1,
  },
  {
    name: "devops_infra",
    terms: ["linux", "docker", "kubernetes", "k8s", "ci/cd", "git", "运维", "云原生", "监控", "容器", "部署"],
    weight: 0.95,
  },
  {
    name: "quality_test",
    terms: ["测试", "测开", "playwright", "自动化", "质量", "压测", "性能", "稳定性", "排查", "单元测试"],
    weight: 0.95,
  },
  {
    name: "product_data",
    terms: ["产品", "需求", "数据分析", "增长", "原型", "商业", "运营", "用户体验", "场景洞察", "市场", "调研"],
    weight: 1.0,
  },
  {
    name: "education_major",
    terms: ["本科", "硕士", "计算机", "软件工程", "人工智能", "电子", "通信", "信息", "学信网", "统招", "985", "211"],
    weight: 0.85,
  },
  {
    name: "hardware_iot",
    terms: ["嵌入式", "汽车电子", "物联网", "iot", "硬件", "芯片", "制造", "工业", "供应链", "传感器"],
    weight: 1.05,
  },
  {
    name: "multimedia",
    terms: ["音视频", "剪辑", "视频", "渲染", "webgl", "canvas", "图形", "视觉", "电影", "媒体"],
    weight: 0.9,
  },
  {
    name: "delivery_quant",
    terms: ["落地", "交付", "优化", "迭代", "协同", "跨团队", "沟通", "学习", "工程实践", "%", "ms", "qps"],
    weight: 0.8,
  },
];

const STOP_TOKENS = new Set([
  "的", "了", "和", "与", "及", "等", "在", "对", "为", "有", "是", "或", "并",
  "负责", "参与", "具备", "熟悉", "掌握", "了解", "相关", "能力", "工作", "岗位",
  "职责", "要求", "公司", "我们", "进行", "以上", "优先", "经验", "良好", "优秀",
  "首页", "校园", "招聘", "信息", "实习", "企业", "成立", "位于", "提供",
]);

function tokenizeForBm25(text: string): string[] {
  const lower = text.toLowerCase();
  const tokens: string[] = [];

  // 1. Technical English / alphanumeric tokens (preserve c++, node.js, ci/cd, spring-boot)
  const eng = lower.match(/[a-z][a-z0-9.+#/-]{1,20}/g) ?? [];
  for (const w of eng) {
    const clean = w.replace(/^[./-]+|[.,;:/-]+$/g, "");
    if (clean.length >= 2 && !["http", "https", "www", "com", "html"].includes(clean)) {
      tokens.push(clean);
    }
  }

  // 2. Chinese bi-grams + key 2-4 char chunks
  const cnRuns = lower.match(/[\u4e00-\u9fa5]{2,}/g) ?? [];
  for (const run of cnRuns) {
    if (run.length <= 4) {
      if (!STOP_TOKENS.has(run)) tokens.push(run);
    } else {
      for (let i = 0; i < run.length - 1; i++) {
        const bg = run.slice(i, i + 2);
        if (!STOP_TOKENS.has(bg)) tokens.push(bg);
      }
    }
  }

  return tokens;
}

function buildResumeCorpusText(resume: ResumeProfile): string {
  return [
    resume.name,
    resume.targetRole,
    resume.targetRole, // slight boost for explicit target role
    resume.education.school,
    resume.education.degree,
    resume.education.major,
    resume.education.honors,
    resume.courses || "",
    ...(resume.skills || []),
    ...(resume.workExperiences || []).flatMap((w) => [
      w.company,
      w.role,
      ...w.highlights,
    ]),
    ...(resume.projects || []).flatMap((p) => [
      p.name,
      p.role,
      p.summary,
      ...p.techStack,
      ...p.highlights,
    ]),
    ...(resume.campusExperiences || []),
    ...(resume.certificates || []),
    resume.selfEvaluation || "",
  ]
    .filter(Boolean)
    .join(" ");
}

function projectToSemanticVector(text: string): number[] {
  const lower = text.toLowerCase();
  return SEMANTIC_AXES.map((axis) => {
    let hits = 0;
    for (const term of axis.terms) {
      if (lower.includes(term)) hits += 1;
    }
    // Log-dampened TF projection weighted by axis salience
    return hits > 0 ? Math.log1p(hits) * axis.weight : 0;
  });
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Ranks a pool of collected jobs against the candidate's active resume using:
 * 1) Okapi BM25 sparse lexical scoring over the pool corpus
 * 2) 12-D semantic domain vector cosine similarity
 * 3) Reciprocal Rank Fusion (SIGIR 2009, k = 60)
 */
export function rankJobsWithHybridRRF(
  resume: ResumeProfile,
  jobs: RankableJobItem[],
  rrfK = 60
): Record<string, HybridJobRankScore> {
  if (jobs.length === 0) return {};

  const resumeText = buildResumeCorpusText(resume);
  const queryTokens = tokenizeForBm25(resumeText);
  const uniqueQueryTerms = Array.from(new Set(queryTokens));
  const resumeVec = projectToSemanticVector(resumeText);

  // Build document token maps for BM25
  const docs = jobs.map((job) => {
    const docText = `${job.title} ${job.title} ${job.company} ${job.jd}`;
    const tokens = tokenizeForBm25(docText);
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }
    return {
      job,
      docText,
      length: Math.max(1, tokens.length),
      tf,
      vec: projectToSemanticVector(docText),
    };
  });

  const N = docs.length;
  const avgdl = docs.reduce((acc, d) => acc + d.length, 0) / Math.max(1, N);
  const k1 = 1.5;
  const b = 0.75;

  // Document frequency across the collected job pool
  const dfMap = new Map<string, number>();
  for (const term of uniqueQueryTerms) {
    let df = 0;
    for (const d of docs) {
      if (d.tf.has(term)) df += 1;
    }
    dfMap.set(term, df);
  }

  // Compute raw BM25 + Semantic Cosine + Direct JD Analysis for each job
  const prelim = docs.map((d) => {
    let bm25 = 0;
    for (const term of uniqueQueryTerms) {
      const f = d.tf.get(term) ?? 0;
      if (f === 0) continue;
      const df = dfMap.get(term) ?? 0;
      // Robertson-Sparck Jones IDF with +1 smoothing (handles small pools cleanly)
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const denom = f + k1 * (1 - b + b * (d.length / avgdl));
      bm25 += idf * ((f * (k1 + 1)) / denom);
    }

    const semCos = cosineSimilarity(resumeVec, d.vec);
    const jdDiag = analyzeJdMatch(resume, `${d.job.title} ${d.job.jd}`);

    return {
      jobId: d.job.id,
      bm25Score: Number(bm25.toFixed(3)),
      semanticCosine: Number(semCos.toFixed(4)),
      baseMatch: jdDiag.matchScore,
      matchedCount: jdDiag.matchedCount,
      totalExtracted: jdDiag.totalExtracted,
    };
  });

  // Assign 1-based ranks for both retrieval signals
  const bm25Order = [...prelim].sort((a, b2) => b2.bm25Score - a.bm25Score);
  const semOrder = [...prelim].sort(
    (a, b2) => b2.semanticCosine - a.semanticCosine
  );

  const bm25RankMap = new Map<string, number>();
  bm25Order.forEach((item, idx) => bm25RankMap.set(item.jobId, idx + 1));

  const semRankMap = new Map<string, number>();
  semOrder.forEach((item, idx) => semRankMap.set(item.jobId, idx + 1));

  // Normalize BM25 within pool for smooth calibration with RRF & cosine
  const maxBm25 = Math.max(0.001, ...prelim.map((p) => p.bm25Score));
  const maxRrf = 2 / (rrfK + 1);
  const minRrf = 2 / (rrfK + Math.max(2, N));
  const rrfSpan = Math.max(0.0001, maxRrf - minRrf);

  const out: Record<string, HybridJobRankScore> = {};
  for (const item of prelim) {
    const bm25Rank = bm25RankMap.get(item.jobId) ?? N;
    const semanticRank = semRankMap.get(item.jobId) ?? N;
    const rrfScore = 1 / (rrfK + bm25Rank) + 1 / (rrfK + semanticRank);

    // Calibrated final percentage fusing absolute lexical/semantic fit + RRF relative strength
    const normBm25 = Math.min(1, item.bm25Score / Math.max(6, maxBm25));
    const normRrf = N > 1 ? Math.max(0, Math.min(1, (rrfScore - minRrf) / rrfSpan)) : 0.5;
    const fusedSignal =
      item.baseMatch * 0.55 +
      (item.semanticCosine * 42 + normBm25 * 30 + normRrf * 22) * 0.45;

    const finalMatchPercent = Math.max(
      18,
      Math.min(96, Math.round(fusedSignal))
    );

    out[item.jobId] = {
      jobId: item.jobId,
      bm25Score: item.bm25Score,
      bm25Rank,
      semanticCosine: item.semanticCosine,
      semanticRank,
      rrfScore: Number(rrfScore.toFixed(5)),
      finalMatchPercent,
      matchedCount: item.matchedCount,
      totalExtracted: item.totalExtracted,
    };
  }

  return out;
}
