import { performance } from "node:perf_hooks";
import { verifyResumeClaims } from "../src/lib/algorithms/fact-verifier";
import {
  SAMPLE_RAG_DOCUMENTS,
  retrieveRagChunks,
} from "../src/lib/algorithms/personal-rag-engine";
import { KAOYAN_UNIVERSITIES } from "../src/data/kaoyan-university-directory";
import { getKaoyanCutoffs } from "../src/data/universities-985-211";

function runFactVerifierBench() {
  const cases = [
    // 10 hallucinated metric cases (expect unverifiedMetrics.length > 0)
    { src: "负责后端接口开发", pol: "接口吞吐提升至 3200 QPS", hallucinated: true },
    { src: "优化数据库查询语句", pol: "查询延迟降低 75%，命中率达 98%", hallucinated: true },
    { src: "参与校园小程序前端开发", pol: "首屏加载时间缩短 60%，服务 50000 人", hallucinated: true },
    { src: "搭建日志监控系统", pol: "日均处理 120GB 日志，告警准确率 99.5%", hallucinated: true },
    { src: "使用 PyTorch 训练分类模型", pol: "模型 F1 提升至 0.94，推理耗时 12ms", hallucinated: true },
    { src: "实现订单导出功能", pol: "支持 10 万条数据 3 秒内导出", hallucinated: true },
    { src: "重构用户登录模块", pol: "支持 8000 并发，可用性达 99.99%", hallucinated: true },
    { src: "完成数据清洗脚本", pol: "清洗效率提升 4 倍，节省 30 小时/周", hallucinated: true },
    { src: "负责搜索模块维护", pol: "召回率提升 22%，点击率增长 15%", hallucinated: true },
    { src: "编写自动化测试脚本", pol: "测试覆盖率从 20% 提升至 85%", hallucinated: true },
    // 10 faithful cases (expect unverifiedMetrics.length === 0)
    { src: "优化 Redis 缓存，QPS 达 2000", pol: "基于 Redis 优化缓存策略，实现 2000 QPS 并发支撑", hallucinated: false },
    { src: "将接口 P99 延迟降至 86ms", pol: "重构查询链路，使接口 P99 延迟降至 86ms", hallucinated: false },
    { src: "使用 Spring Boot 构建订单服务", pol: "基于 Spring Boot 设计并实现订单核心服务", hallucinated: false },
    { src: "压测 500 并发持续 10 分钟", pol: "完成 500 并发持续 10 分钟稳定性压测验证", hallucinated: false },
    { src: "准确率达到 92%", pol: "在测试集上取得 92% 的识别准确率", hallucinated: false },
    { src: "基于 React 开发管理后台", pol: "使用 React 实现数据看板与管理后台模块", hallucinated: false },
    { src: "通过 Kafka 异步解耦通知", pol: "引入 Kafka 消息队列实现订单与通知异步解耦", hallucinated: false },
    { src: "MySQL 负载下降 68%", pol: "多级缓存上线后 MySQL 负载下降 68%", hallucinated: false },
    { src: "使用 Docker 部署服务", pol: "通过 Docker 容器化封装并部署后端应用", hallucinated: false },
    { src: "MediaPipe 单帧耗时 11.4ms", pol: "端侧 MediaPipe 人脸推理单帧耗时 11.4ms", hallucinated: false },
  ];

  let tp = 0;
  let fp = 0;
  let fn = 0;
  const t0 = performance.now();
  for (const c of cases) {
    const res = verifyResumeClaims(c.src, c.pol);
    const flagged = res.unverifiedMetrics.length > 0;
    if (c.hallucinated && flagged) tp++;
    if (!c.hallucinated && flagged) fp++;
    if (c.hallucinated && !flagged) fn++;
  }
  const avgMs = (performance.now() - t0) / cases.length;
  const recall = tp / (tp + fn);
  const precision = tp / Math.max(1, tp + fp);
  return { total: cases.length, recall, precision, avgMs };
}

function runRagBench() {
  const queries = [
    { q: "高并发秒杀 Redis Lua 库存扣减", expectedDoc: "高并发订单" },
    { q: "JMeter 4800 QPS P99 86ms", expectedDoc: "高并发订单" },
    { q: "Caffeine 本地缓存 逻辑过期", expectedDoc: "高并发订单" },
    { q: "Kafka 异步削峰 幂等表", expectedDoc: "高并发订单" },
    { q: "MediaPipe 478 点人脸网格 虹膜追踪", expectedDoc: "多模态 AI" },
    { q: "RRF 倒数排名融合 Top-3 命中率", expectedDoc: "多模态 AI" },
    { q: "0 字节视频帧上传 端侧隐私", expectedDoc: "多模态 AI" },
    { q: "Spring Boot MySQL CPU 负载下降 68%", expectedDoc: "高并发订单" },
  ];
  let hit3 = 0;
  const t0 = performance.now();
  for (const item of queries) {
    const hits = retrieveRagChunks(SAMPLE_RAG_DOCUMENTS, item.q, 3);
    if (hits.some((h) => h.docTitle.includes(item.expectedDoc))) hit3++;
  }
  const avgMs = (performance.now() - t0) / queries.length;
  return { total: queries.length, recallAt3: hit3 / queries.length, avgMs };
}

function runKaoyanBench() {
  const t0 = performance.now();
  let covered2024 = 0;
  let covered2025 = 0;
  let covered2026 = 0;
  let totalRecords = 0;
  for (const u of KAOYAN_UNIVERSITIES) {
    const rows = getKaoyanCutoffs(u.id, "全部专业", false);
    totalRecords += rows.length;
    const yrs = new Set(rows.map((r) => r.year));
    if (yrs.has(2024)) covered2024++;
    if (yrs.has(2025)) covered2025++;
    if (yrs.has(2026)) covered2026++;
  }
  const totalMs = performance.now() - t0;
  return {
    schools: KAOYAN_UNIVERSITIES.length,
    covered2024,
    covered2025,
    covered2026,
    totalRecords,
    totalMs,
  };
}

const fv = runFactVerifierBench();
const rag = runRagBench();
const ky = runKaoyanBench();

console.log("=== FlowStage Core Engines Benchmark ===");
console.log(
  `1. FactVerifier (20 samples): Recall=${(fv.recall * 100).toFixed(1)}%, Precision=${(fv.precision * 100).toFixed(1)}%, AvgLatency=${fv.avgMs.toFixed(3)}ms`
);
console.log(
  `2. PersonalRAG Offline (8 queries): Recall@3=${(rag.recallAt3 * 100).toFixed(1)}%, AvgLatency=${rag.avgMs.toFixed(3)}ms`
);
console.log(
  `3. Kaoyan Cutoff DB (${ky.schools} schools, ${ky.totalRecords} records): 2024=${ky.covered2024}/${ky.schools}, 2025=${ky.covered2025}/${ky.schools}, 2026=${ky.covered2026}/${ky.schools}, FullScan=${ky.totalMs.toFixed(2)}ms`
);
