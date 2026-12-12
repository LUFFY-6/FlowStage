/**
 * Canonical Immutable Reviewer Samples + Real User Case Builders for All Six Tracks
 * - Reviewer samples (defense, interview, kaoyan) are read-only templates copied per verified reviewer on the server.
 * - Real user track builders construct isolated PracticeCases directly from each track's real inputs.
 */

import type { ResumeProfile } from "@/data/mocks/resume-mock";
import type { KaoyanProgramCutoff } from "@/data/universities-985-211";
import type { KaogongPosition } from "@/data/kaogong-data";
import {
  ABROAD_RUBRIC_VERSION,
  BAOYAN_RUBRIC_VERSION,
  DEFENSE_RUBRIC_VERSION,
  INTERVIEW_RUBRIC_VERSION,
  KAOGONG_RUBRIC_VERSION,
  KAOYAN_RUBRIC_VERSION,
  type PracticeCase,
} from "./types";

export function computeContentHash(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  return `sha-lite-${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

export const DEMO_DEFENSE_CASE_ID = "demo-defense-campuscache-v1";
export const DEMO_INTERVIEW_CASE_ID = "demo-interview-fullstack-v1";
export const DEMO_KAOYAN_CASE_ID = "demo-kaoyan-swu-cs-v1";

export function createDefenseDemoCase(owner = "public-demo"): PracticeCase {
  const reportP1 =
    "项目背景与系统定位：CampusCache 是面向高校选课与教务查询场景的轻量级检索与多级缓存加速平台。针对教务高峰期数据库只读查询堆积问题，设计了「本地 LRU 热点缓存 + Redis 分片缓存 + 查询降级」三层架构。";
  const reportP2 =
    "架构实现与防击穿策略：在网关与业务服务之间引入逻辑过期异步刷新机制，结合单飞锁（Singleflight）合并同一热点课程 Key 的并发回源请求。系统支持动态阈值开关，故障时自动回退至直连只读副本，保障核心查询可用。";
  const reportP3 =
    "实验测量记录（第 3 页）：在校园内网测试环境（单节点 4C8G 容器、200 并发请求、预热 60 秒、样本量 N=5,000 次查询）下，改进后新版架构平均耗时为 70 ms，P95 耗时 112 ms，错误率 0.0%。说明：由于旧版教务查询接口已下线停机，本次测试报告尚未记录同条件下的改进前基线耗时，因此降幅比例尚待补测同条件对照。";
  const reportP4 =
    "缓存命中率与容灾测试（第 4 页）：在模拟 10 万条课程索引数据集上，多级缓存综合命中率实测为 94.2%（本地缓存 61.5% + Redis 32.7%）；人工注入 Redis 节点断连 30 秒后，请求自动降级至只读库，服务零宕机，恢复耗时 1.8 秒。";

  const fullReport = [reportP1, reportP2, reportP3, reportP4].join("\n\n");
  const reportHash = computeContentHash(fullReport);

  return {
    id: DEMO_DEFENSE_CASE_ID,
    owner,
    scenario: "defense",
    roleTitle: "技术评委",
    title: "CampusCache 校园检索缓存加速平台（评审答辩样例）",
    subtitle: "只读样例副本 · 课件 6 页 + 技术测试报告 4 页",
    isDemoSample: true,
    sampleKey: "defense",
    materialVersion: "demo-mat-v1",
    rubricVersion: DEFENSE_RUBRIC_VERSION,
    currentProgress: "audit",
    slides: [
      {
        page: 1,
        title: "CampusCache：校园高并发检索与多级缓存加速平台",
        subtitle: "全国大学生计算机应用能力与数字素养大赛 · 评审答辩样例",
        bullets: [
          "面向高校选课与教务查询高峰期的响应慢、数据库雪崩痛点",
          "提出端到端可观测的多级缓存与单飞锁防击穿架构",
          "评审样例说明：本副本归属当前评审账号独立保存，可随时重置",
        ],
        accentColor: "#e6cf98",
      },
      {
        page: 2,
        title: "痛点分析：高峰期查询拥堵与热点击穿",
        subtitle: "为什么传统单层数据库查询扛不住集中选课流量",
        bullets: [
          "开课前 5 分钟读请求集中于 Top 5% 热门通识课程",
          "相同条件重复回源导致连接池占满，长尾响应波动剧烈",
          "缺乏优雅降级链路，缓存节点波动易引发级联超时",
        ],
        accentColor: "#7dd3fc",
      },
      {
        page: 3,
        title: "三层缓存与 Singleflight 合并回源设计",
        subtitle: "本地热数据 + 分布式 Redis + 只读副本自动降级",
        bullets: [
          "L1 本地 LRU 拦截极热 Key，减少跨网络序列化开销",
          "L2 Redis 分片配合逻辑过期异步刷新，避免热点重建阻塞",
          "Singleflight 合并并发回源请求，将瞬时 DB 压力收敛为单次查询",
        ],
        accentColor: "#a5b4fc",
      },
      {
        page: 4,
        title: "命中率与容灾降级实测表现",
        subtitle: "10 万条课程数据集压测与故障注入结果",
        bullets: [
          "多级缓存综合命中率达到 94.2%（L1 61.5% + L2 32.7%）",
          "Redis 断连 30 秒故障注入下自动降级，核心查询零宕机",
          "缓存节点恢复后 1.8 秒内完成状态回切与指标平稳",
        ],
        highlightMetric: "命中率 94.2% · 零宕机",
        accentColor: "#6ee7b7",
      },
      {
        page: 5,
        title: "核心性能验证：平均耗时降低 30%",
        subtitle: "性能压测核心结论（高风险追问页）",
        bullets: [
          "新版平台上线后核心查询平均耗时降低 30%",
          "新版平均响应耗时稳定在 70 ms，P95 延迟 112 ms",
          "测试规模覆盖 200 并发请求与 5,000 次连续查询样本",
        ],
        highlightMetric: "平均耗时降低 30% · 新版 70 ms",
        speakerNotes:
          "报告第 3 页仅记录了新版 70 ms 与测试条件，未包含旧版同条件基线，评委极易追问 30% 降幅来源。",
        accentColor: "#fbbf24",
      },
      {
        page: 6,
        title: "总结与下一步补测计划",
        subtitle: "面向真实教务环境的工程化演进",
        bullets: [
          "已完成本地/分布式双层缓存、单飞锁与容灾自动降级闭环",
          "下一步将在镜像环境复现旧版架构，补齐同条件基线对照实验",
          "欢迎各位评审专家指正与提问",
        ],
        accentColor: "#e6cf98",
      },
    ],
    documents: [
      {
        docId: "demo-doc-report-v1",
        title: "CampusCache_技术测试报告_v1.md",
        format: "MD",
        version: "v1.0",
        contentHash: reportHash,
        sourceType: "demo_sample",
        uploadedAt: "评审样例",
        pages: [
          { pageNumber: 1, heading: "第 1 页 · 项目背景", text: reportP1, confirmed: true },
          { pageNumber: 2, heading: "第 2 页 · 架构与防击穿", text: reportP2, confirmed: true },
          { pageNumber: 3, heading: "第 3 页 · 性能测量条件与结果", text: reportP3, confirmed: true },
          { pageNumber: 4, heading: "第 4 页 · 命中率与容灾压测", text: reportP4, confirmed: true },
        ],
      },
    ],
    anchors: [
      {
        anchorId: "anc-demo-p2-arch",
        docId: "demo-doc-report-v1",
        docTitle: "CampusCache_技术测试报告_v1.md",
        docVersion: "v1.0",
        sourceType: "demo_sample",
        pageOrSlide: 2,
        region: "架构与防击穿",
        excerpt: reportP2,
        contentHash: computeContentHash(reportP2),
      },
      {
        anchorId: "anc-demo-p3-latency",
        docId: "demo-doc-report-v1",
        docTitle: "CampusCache_技术测试报告_v1.md",
        docVersion: "v1.0",
        sourceType: "demo_sample",
        pageOrSlide: 3,
        region: "性能测量条件与结果",
        excerpt: reportP3,
        contentHash: computeContentHash(reportP3),
      },
      {
        anchorId: "anc-demo-p4-hitrate",
        docId: "demo-doc-report-v1",
        docTitle: "CampusCache_技术测试报告_v1.md",
        docVersion: "v1.0",
        sourceType: "demo_sample",
        pageOrSlide: 4,
        region: "命中率与容灾压测",
        excerpt: reportP4,
        contentHash: computeContentHash(reportP4),
      },
    ],
    charts: [
      {
        chartId: "chart-demo-slide5-latency",
        slidePage: 5,
        title: "图 5-1 新版架构延迟分位实测图（200 并发）",
        objectName: "CampusCache 新版查询接口响应耗时",
        xAxis: "延迟分位指标（Avg / P95）",
        yAxis: "响应耗时",
        unit: "ms",
        dataSource: "CampusCache_技术测试报告_v1.md 第 3 页（4C8G / 200 并发 / N=5,000）",
        points: [
          { label: "改进前基线", value: 0, note: "报告未记录同条件基线（待补测）" },
          { label: "新版平均耗时", value: 70, note: "实测 70 ms" },
          { label: "新版 P95 耗时", value: 112, note: "实测 112 ms" },
        ],
        confirmedByUser: false,
      },
    ],
    claims: [
      {
        claimId: "claim-p5-30pct",
        slidePage: 5,
        originalText: "新版平台上线后核心查询平均耗时降低 30%，新版平均耗时 70 ms",
        metricValue: "30% / 70",
        metricUnit: "% / ms",
        comparisonCondition: "缺改进前同条件基线（报告 P3 仅记录新版 70 ms 及 4C8G/200 并发条件）",
        evidenceIds: ["anc-demo-p3-latency"],
        supportStatus: "partial",
        missingFields: ["改进前同条件基线耗时", "30% 降幅计算公式与样本对照口径"],
        likelyJudgeQuestion: "你们验证了什么效果？第 5 页写平均耗时降低 30%，基线和测量条件是什么？",
        rubricKey: "evidence_traceability",
        priority: "P0",
      },
      {
        claimId: "claim-p4-hitrate",
        slidePage: 4,
        originalText: "多级缓存综合命中率达到 94.2%，Redis 断连 30 秒自动降级零宕机",
        metricValue: "94.2",
        metricUnit: "%",
        comparisonCondition: "10 万条课程数据集 + 30 秒断连故障注入（报告 P4 已记录）",
        evidenceIds: ["anc-demo-p4-hitrate"],
        supportStatus: "supported",
        missingFields: [],
        likelyJudgeQuestion: "命中率 94.2% 是在什么数据集规模下测出来的？Redis 故障时如何避免雪崩？",
        rubricKey: "evidence_traceability",
        priority: "P2",
      },
      {
        claimId: "claim-p3-singleflight",
        slidePage: 3,
        originalText: "Singleflight 合并并发回源请求，将瞬时 DB 压力收敛为单次查询",
        comparisonCondition: "报告 P2 记录了策略设计，但缺少高并发回源次数的实测对照数据",
        evidenceIds: ["anc-demo-p2-arch"],
        supportStatus: "partial",
        missingFields: ["开启前后 DB 回源 QPS 实测对比"],
        likelyJudgeQuestion: "开启 Singleflight 后数据库回源次数实际降了多少？如果单个回源慢请求超时怎么处理？",
        rubricKey: "boundary_accuracy",
        priority: "P1",
      },
    ],
    turns: [
      {
        turnId: "demo-turn-1",
        caseId: DEMO_DEFENSE_CASE_ID,
        roundIndex: 1,
        claimId: "claim-p5-30pct",
        question: "你们验证了什么效果？课件第 5 页写「平均耗时降低 30%」，请说明基线和测量条件。",
        rubricKey: "evidence_traceability",
        userAnswer: "我们优化完架构以后整体性能提升很明显，核心查询平均耗时快了 30%，效果非常好。",
        draftRewrite:
          "在报告第 3 页的测试条件（4C8G 容器、200 并发、预热 60 秒、N=5,000）下，新版平均耗时实测为 70 ms（P95 112 ms）；由于旧系统停机暂缺同条件基线，30% 降幅尚待补做同条件对照后确认。",
        rewriteConfirmed: false,
        startTimeSec: 33,
        endTimeSec: 46,
        slidePage: 5,
        slideDwellSec: 41,
        nextAction: "probe_condition",
        reasonCode: "MISSING_BASELINE_CONDITION",
        businessSummary:
          "回答仅复述「快了 30%」，但报告第 3 页仅记录新版平均耗时 70 ms 及测试条件，缺少改进前基线测量。",
        followUpQuestion:
          "你只报了「快了 30%」这个结果。但技术报告第 3 页只有新版 70 ms 的测试记录，缺少改进前基线——请问原来的基准耗时是多少、在什么并发与硬件条件下测的？",
        evidenceIds: ["anc-demo-p3-latency"],
        missingFields: ["改进前同条件基线耗时", "测试环境与并发条件交代"],
        scores: { evidence: 1, accuracy: 1, expression: 2 },
        toolTrace: [
          {
            tool: "get_slide_context",
            label: "读取课件第 5 页主张",
            args: { slidePage: 5 },
            status: "finished",
            durationMs: 2,
            summary: "定位课件第 5 页主张「平均耗时降低 30% · 新版 70 ms」",
          },
          {
            tool: "retrieve_evidence",
            label: "检索报告原文依据",
            args: { query: "平均耗时 30% 70ms 基线 测试条件" },
            status: "finished",
            durationMs: 4,
            summary: "命中《CampusCache_技术测试报告_v1.md》第 3 页测量记录",
            evidenceIds: ["anc-demo-p3-latency"],
          },
          {
            tool: "verify_claim",
            label: "核验主张与基线口径",
            args: { claimId: "claim-p5-30pct" },
            status: "finished",
            durationMs: 2,
            summary: "判定为部分支持（缺改进前同条件基线），触发追问基线与口径",
            evidenceIds: ["anc-demo-p3-latency"],
          },
        ],
        sourceMode: "local_bank",
        sourceLabel: "样例预载首轮（可现场改答触发在线/本地评委）",
        inputMode: "text_only",
        cameraMeasured: false,
        voiceMeasured: false,
        wpm: null,
        eyeContactPct: null,
        materialVersion: "demo-mat-v1",
        rubricVersion: DEFENSE_RUBRIC_VERSION,
        createdAt: "样例首轮 · 00:41",
        isDemoRecord: true,
      },
    ],
    findings: [
      {
        findingId: "finding-demo-p5-baseline",
        caseId: DEMO_DEFENSE_CASE_ID,
        claimId: "claim-p5-30pct",
        turnId: "demo-turn-1",
        title: "指标缺基线：只报「快了 30%」，报告第 3 页仅测得新版 70 ms",
        category: "missing_baseline",
        severity: "high",
        slidePage: 5,
        startTimeSec: 33,
        endTimeSec: 46,
        evidenceIds: ["anc-demo-p3-latency"],
        missingFields: ["改进前同条件基线耗时", "测量条件（4C8G / 200 并发 / N=5,000）"],
        businessSummary:
          "课件第 5 页主张「平均耗时降低 30%」，但报告第 3 页明确说明未记录改进前基线；直接声称快了 30% 会在答辩现场被评委打断追问。",
        recommendedRewrite:
          "在报告第 3 页的测试条件（4C8G 容器、200 并发、预热 60 秒）下，新版平均耗时 70 ms、P95 为 112 ms；降幅还需要补做同条件对照后确认。",
        status: "open",
      },
      {
        findingId: "finding-demo-p3-singleflight",
        caseId: DEMO_DEFENSE_CASE_ID,
        claimId: "claim-p3-singleflight",
        turnId: "demo-turn-1",
        title: "策略缺压测佐证：Singleflight 仅在报告第 2 页有设计描述",
        category: "missing_condition",
        severity: "medium",
        slidePage: 3,
        startTimeSec: 18,
        endTimeSec: 30,
        evidenceIds: ["anc-demo-p2-arch"],
        missingFields: ["合并回源前后 DB QPS 实测对照"],
        businessSummary:
          "报告第 2 页说明了逻辑过期与 Singleflight 机制，但未附带高并发下回源收敛比例的实测日志。",
        recommendedRewrite:
          "我们在架构层引入 Singleflight 合并热点回源并配合只读副本降级，下一步将补充开启前后的 DB 回源 QPS 对照日志。",
        status: "open",
      },
      {
        findingId: "finding-demo-p4-good",
        caseId: DEMO_DEFENSE_CASE_ID,
        claimId: "claim-p4-hitrate",
        turnId: "demo-turn-1",
        title: "可优先展示的实测锚点：第 4 页命中率 94.2% 与 30s 容灾降级",
        category: "expression",
        severity: "low",
        slidePage: 4,
        startTimeSec: 8,
        endTimeSec: 18,
        evidenceIds: ["anc-demo-p4-hitrate"],
        missingFields: [],
        businessSummary:
          "报告第 4 页对 10 万条数据集与 30 秒断连注入条件记录完整，建议答辩时优先用该页作为已验证实测依据。",
        recommendedRewrite:
          "在 10 万条课程数据集上实测多级缓存命中率 94.2%，并在 Redis 断连 30 秒故障注入下完成自动降级、1.8 秒恢复。",
        status: "resolved",
      },
    ],
    retakes: [],
    updatedAt: "2026-12-09T00:00:00.000Z",
  };
}

export function createInterviewDemoCase(owner = "public-demo"): PracticeCase {
  const jdText =
    "岗位要求（前端 / 全栈研发工程师·校招）：1. 负责核心 Web 应用性能优化与可观测建设，具备真实首屏指标量化分析经验；2. 熟悉 React/Next.js 状态管理、异步流式交互与超时取消异常处理；3. 能清晰说明个人职责边界与工程权衡。";
  const projP1 =
    "项目实测原文（第 1 页 · 首屏性能优化记录）：在实验室 Web 平台重构项目中，我独立负责路由级代码拆分与图表/媒体分析模块按需加载。在 Chrome 生产构建冷缓存（1440px 桌面端、Fast 4G 节流）下重复测量 5 次，重构后首屏 JS 传输体积为 420 KB，LCP 中位数为 1.8 秒；重构前仅在本地开发模式测过，缺少同一生产构建条件的旧版 LCP 基线。";
  const projP2 =
    "项目实测原文（第 2 页 · 异步流式与容错改造）：使用 AbortController 实现流式问答中断与轮次 ID 去重，在弱网断流测试下确保用户输入保留且无重复提交记录，状态一致性回归用例 12/12 通过。";

  const fullDoc = `${jdText}\n\n${projP1}\n\n${projP2}`;
  const docHash = computeContentHash(fullDoc);

  return {
    id: DEMO_INTERVIEW_CASE_ID,
    owner,
    scenario: "interview",
    roleTitle: "面试官",
    title: "前端 / 全栈校招面试包（简历经历 + 岗位要求样例）",
    subtitle: "只读样例副本 · 简历经历 2 页 + 岗位要求与项目原文 2 页",
    isDemoSample: true,
    sampleKey: "interview",
    materialVersion: "demo-interview-v1",
    rubricVersion: INTERVIEW_RUBRIC_VERSION,
    currentProgress: "audit",
    slides: [
      {
        page: 1,
        title: "简历核心经历：实验室 Web 平台首屏提速 45%",
        subtitle: "对应岗位要求 1：真实首屏性能量化分析与优化",
        bullets: [
          "通过路由级代码拆分与按需加载，将首屏加载速度提升 45%",
          "重构后生产环境 LCP 中位数 1.8 秒，首屏 JS 传输体积 420 KB",
          "独立负责前端核心性能改造与打包产物分析",
        ],
        highlightMetric: "首屏提速 45% · LCP 1.8s",
        accentColor: "#7dd3fc",
      },
      {
        page: 2,
        title: "简历核心经历：异步流式状态一致性与超时容错",
        subtitle: "对应岗位要求 2 & 3：React / Next.js 流式交互与异常处理",
        bullets: [
          "设计基于 AbortController 与轮次 ID 的流式取消与重试去重机制",
          "弱网断流与取消场景下原答 100% 保留，回归用例 12/12 通过",
          "清晰划分前端交互状态机与服务端校验职责边界",
        ],
        highlightMetric: "回归 12/12 · 零重复提交",
        accentColor: "#6ee7b7",
      },
    ],
    documents: [
      {
        docId: "demo-interview-doc-v1",
        title: "岗位要求JD与项目实测原文_求职样例.md",
        format: "MD",
        version: "v1.0",
        contentHash: docHash,
        sourceType: "demo_sample",
        uploadedAt: "评审样例",
        pages: [
          {
            pageNumber: 1,
            heading: "第 1 页 · 岗位要求（JD）与首屏性能实测原文",
            text: `${jdText}\n\n${projP1}`,
            confirmed: true,
          },
          {
            pageNumber: 2,
            heading: "第 2 页 · 流式交互与异常容错实测原文",
            text: projP2,
            confirmed: true,
          },
        ],
      },
    ],
    anchors: [
      {
        anchorId: "anc-interview-p1-perf",
        docId: "demo-interview-doc-v1",
        docTitle: "岗位要求JD与项目实测原文_求职样例.md",
        docVersion: "v1.0",
        sourceType: "demo_sample",
        pageOrSlide: 1,
        region: "首屏性能实测原文",
        excerpt: projP1,
        contentHash: computeContentHash(projP1),
      },
      {
        anchorId: "anc-interview-p2-stream",
        docId: "demo-interview-doc-v1",
        docTitle: "岗位要求JD与项目实测原文_求职样例.md",
        docVersion: "v1.0",
        sourceType: "demo_sample",
        pageOrSlide: 2,
        region: "流式交互与异常容错原文",
        excerpt: projP2,
        contentHash: computeContentHash(projP2),
      },
    ],
    charts: [],
    claims: [
      {
        claimId: "claim-int-45pct",
        slidePage: 1,
        originalText: "通过路由级代码拆分与按需加载，将首屏加载速度提升 45%，重构后 LCP 1.8 秒",
        metricValue: "45% / 1.8",
        metricUnit: "% / s",
        comparisonCondition:
          "项目原文第 1 页记录了生产构建冷缓存 LCP 1.8s，但重构前仅在开发模式测过，缺少同口径旧版基线",
        evidenceIds: ["anc-interview-p1-perf"],
        supportStatus: "partial",
        missingFields: ["同一生产构建与 Fast 4G 条件下的重构前 LCP 基线", "本人独立贡献与团队分工说明"],
        likelyJudgeQuestion:
          "你简历里写「首屏提速 45%」，前后两次测量是在同一套生产构建和网络节流条件下测的吗？这里面哪些改造是你本人独立完成的？",
        rubricKey: "jd_evidence_fit",
        priority: "P0",
      },
      {
        claimId: "claim-int-stream",
        slidePage: 2,
        originalText: "设计基于 AbortController 与轮次 ID 的流式取消与重试去重机制，回归用例 12/12 通过",
        metricValue: "12/12",
        metricUnit: "用例",
        comparisonCondition: "项目原文第 2 页有完整记录",
        evidenceIds: ["anc-interview-p2-stream"],
        supportStatus: "supported",
        missingFields: [],
        likelyJudgeQuestion:
          "在用户连续点击重试或中途取消流式请求时，你如何避免服务端重复写入或前端状态错乱？",
        rubricKey: "star_structure",
        priority: "P2",
      },
    ],
    turns: [
      {
        turnId: "demo-int-turn-1",
        caseId: DEMO_INTERVIEW_CASE_ID,
        roundIndex: 1,
        claimId: "claim-int-45pct",
        question:
          "你简历里写「首屏提速 45%」，前后两次测量是在同一套生产构建和网络节流条件下测的吗？这里面哪些改造是你本人独立完成的？",
        rubricKey: "jd_evidence_fit",
        userAnswer: "我负责前端重构，用代码拆分把首屏加载速度提升了 45%，用户打开快了很多。",
        draftRewrite:
          "我独立负责首屏按需加载重构，在项目原文第 1 页的生产构建冷缓存和 Fast 4G 条件下测得重构后 LCP 1.8 秒、JS 420 KB；重构前仅在开发模式测过，45% 提速比例还需补测同口径基线。",
        rewriteConfirmed: false,
        startTimeSec: 18,
        endTimeSec: 31,
        slidePage: 1,
        slideDwellSec: 26,
        nextAction: "probe_condition",
        reasonCode: "MISSING_BASELINE_AND_TEST_CONDITIONS",
        businessSummary:
          "回答仅复述「首屏提速 45%」，未说明项目原文第 1 页的生产构建测试环境与重构前口径差异。",
        followUpQuestion:
          "你只报了「首屏提速 45%」。但核对项目原文第 1 页发现，重构后是在 Chrome 生产构建冷缓存测的 1.8 秒，而重构前仅在开发模式测过——请说明真实测试环境、本人具体贡献以及如何看待这个口径差异？",
        evidenceIds: ["anc-interview-p1-perf"],
        missingFields: ["同一生产构建条件下的重构前 LCP 基线", "测试环境与本人职责边界"],
        scores: { evidence: 1, accuracy: 1, expression: 2 },
        toolTrace: [
          {
            tool: "get_slide_context",
            label: "读取简历经历第 1 页",
            args: { slidePage: 1 },
            status: "finished",
            durationMs: 2,
            summary: "定位简历经历「首屏加载速度提升 45% · LCP 1.8s」",
          },
          {
            tool: "retrieve_evidence",
            label: "检索项目原文与 JD 依据",
            args: { query: "首屏提速 45% LCP 1.8 秒 生产构建 基线" },
            status: "finished",
            durationMs: 3,
            summary: "命中《岗位要求JD与项目实测原文_求职样例.md》第 1 页实测记录",
            evidenceIds: ["anc-interview-p1-perf"],
          },
          {
            tool: "verify_claim",
            label: "核验量化口径与个人贡献",
            args: { claimId: "claim-int-45pct" },
            status: "finished",
            durationMs: 2,
            summary: "判定为部分支持（重构前缺生产构建同口径基线），触发追问基线与贡献",
            evidenceIds: ["anc-interview-p1-perf"],
          },
        ],
        sourceMode: "local_bank",
        sourceLabel: "样例预载首轮（可现场改答触发在线/本地面试官）",
        inputMode: "text_only",
        cameraMeasured: false,
        voiceMeasured: false,
        wpm: null,
        eyeContactPct: null,
        materialVersion: "demo-interview-v1",
        rubricVersion: INTERVIEW_RUBRIC_VERSION,
        createdAt: "样例首轮 · 00:26",
        isDemoRecord: true,
      },
    ],
    findings: [
      {
        findingId: "finding-int-p1-baseline",
        caseId: DEMO_INTERVIEW_CASE_ID,
        claimId: "claim-int-45pct",
        turnId: "demo-int-turn-1",
        title: "首屏提速 45% 缺同口径基线：原文第 1 页重构前仅测过开发模式",
        category: "missing_baseline",
        severity: "high",
        slidePage: 1,
        startTimeSec: 18,
        endTimeSec: 31,
        evidenceIds: ["anc-interview-p1-perf"],
        missingFields: ["同一生产构建条件下的重构前 LCP 基线", "测试环境（Fast 4G / 1440px）与本人贡献"],
        businessSummary:
          "简历经历宣称首屏提速 45%，但项目原文第 1 页仅记录了生产构建冷缓存下重构后 LCP 1.8 秒，重构前处于开发模式；面试官会重点追问测试口径一致性。",
        recommendedRewrite:
          "我独立负责首屏按需加载重构，在项目原文第 1 页的生产构建冷缓存和 Fast 4G 条件下测得重构后 LCP 1.8 秒、JS 420 KB；重构前仅在开发模式测过，45% 提速比例还需补测同口径基线。",
        status: "open",
      },
    ],
    retakes: [],
    updatedAt: "2026-12-09T00:00:00.000Z",
  };
}

export function createKaoyanDemoCase(owner = "public-demo"): PracticeCase {
  const noticeExcerpt =
    "官方公告依据（西南大学计算机与信息科学学院、软件学院 2024–2025 年硕士研究生复试公告）：081200 计算机科学与技术（学术硕士）2024 年院系复试线 333 分（数学一不低于 81 分），2025 年院系复试线 288 分（100 分科目 34，超过 100 分科目 51，数学一不低于 85 分）。原公告链接：https://cis.swu.edu.cn/info/1146/5196.htm（院系复试线，区别于学校基本线与国家基本线）。";
  const selfPrep =
    "考生复试准备材料（第 2 页）：本科计算机科学与技术专业，数据结构与操作系统基础扎实；曾参与校园分布式缓存课程设计，熟悉 B+ 树索引与 Redis 过期淘汰策略，但尚未开展大规模论文实验。";

  const hash = computeContentHash(`${noticeExcerpt}\n\n${selfPrep}`);
  return {
    id: DEMO_KAOYAN_CASE_ID,
    owner,
    scenario: "kaoyan",
    roleTitle: "考研复试导师",
    title: "西南大学 · 081200 计算机科学与技术 复试模拟（评审样例）",
    subtitle: "只读样例副本 · 关联 2024–2025 官方院系复试线公告与专业课追问",
    isDemoSample: true,
    sampleKey: "kaoyan",
    materialVersion: "demo-kaoyan-v1",
    rubricVersion: KAOYAN_RUBRIC_VERSION,
    currentProgress: "audit",
    slides: [
      {
        page: 1,
        title: "报考目标：西南大学 321 计算机与信息科学学院 · 081200 计算机科学与技术",
        subtitle: "2024 院系线 333 分 / 2025 院系线 288 分（官方公告已核验）",
        bullets: [
          "专业代码 081200 学术硕士 · 明确区分院系复试线与国家基本线",
          "单科要求关注数学一门槛（2024 ≥ 81 分，2025 ≥ 85 分）",
          "复试高频考察：数据结构/操作系统原理 + 本科项目实操 + 研究规划",
        ],
        highlightMetric: "081200 计科 · 官方院系线",
        accentColor: "#6ee7b7",
      },
    ],
    documents: [
      {
        docId: "demo-kaoyan-notice-v1",
        title: "西南大学_081200_计算机科学与技术_复试公告与材料.md",
        format: "MD",
        version: "v1.0",
        contentHash: hash,
        sourceType: "site_public",
        uploadedAt: "官方公告核验",
        pages: [
          { pageNumber: 1, heading: "第 1 页 · 官方复试线公告摘录", text: noticeExcerpt, confirmed: true },
          { pageNumber: 2, heading: "第 2 页 · 考生本科课程与项目材料", text: selfPrep, confirmed: true },
        ],
      },
    ],
    anchors: [
      {
        anchorId: "anc-kaoyan-swu-notice",
        docId: "demo-kaoyan-notice-v1",
        docTitle: "西南大学_081200_计算机科学与技术_复试公告与材料.md",
        docVersion: "v1.0",
        sourceType: "site_public",
        pageOrSlide: 1,
        region: "官方院系复试线公告",
        excerpt: noticeExcerpt,
        contentHash: computeContentHash(noticeExcerpt),
        externalUrl: "https://cis.swu.edu.cn/info/1146/5196.htm",
      },
      {
        anchorId: "anc-kaoyan-swu-prep",
        docId: "demo-kaoyan-notice-v1",
        docTitle: "西南大学_081200_计算机科学与技术_复试公告与材料.md",
        docVersion: "v1.0",
        sourceType: "demo_sample",
        pageOrSlide: 2,
        region: "考生专业基础与项目材料",
        excerpt: selfPrep,
        contentHash: computeContentHash(selfPrep),
      },
    ],
    charts: [],
    claims: [
      {
        claimId: "claim-kaoyan-swu-1",
        slidePage: 1,
        originalText: "报考西南大学 081200 计算机科学与技术（学术硕士），熟悉 B+ 树索引与缓存淘汰策略",
        comparisonCondition: "已关联西南大学 2024–2025 官方院系复试线公告与考生项目材料",
        evidenceIds: ["anc-kaoyan-swu-notice", "anc-kaoyan-swu-prep"],
        supportStatus: "partial",
        missingFields: ["结合具体项目实验数据说明原理落地与研究计划边界"],
        likelyJudgeQuestion:
          "你报考西南大学 081200 计算机科学与技术学术硕士，结合你做的缓存课程设计，请说明 B+ 树索引与缓存淘汰策略在高并发下的权衡，以及你研究生阶段想深入解决什么问题？",
        rubricKey: "major_depth",
        priority: "P0",
      },
    ],
    turns: [],
    findings: [],
    retakes: [],
    updatedAt: "2026-12-09T00:00:00.000Z",
  };
}

export function getDemoCaseById(caseId?: string | null, owner = "public-demo"): PracticeCase {
  if (caseId === DEMO_INTERVIEW_CASE_ID || caseId === "interview") {
    return createInterviewDemoCase(owner);
  }
  if (caseId === DEMO_KAOYAN_CASE_ID || caseId === "kaoyan") {
    return createKaoyanDemoCase(owner);
  }
  return createDefenseDemoCase(owner);
}

/**
 * Real User Case Builder #1: Career / Job Interview (from user's actual Resume + JD)
 */
export function createCareerCaseFromResumeAndJd(params: {
  owner: string;
  resume: ResumeProfile;
  jdText: string;
  targetJobTitle?: string;
  company?: string;
}): PracticeCase {
  const roleLabel = params.targetJobTitle || params.resume.targetRole || "目标校招岗位";
  const companyLabel = params.company ? `${params.company} · ` : "";
  const cleanJd =
    params.jdText.trim() ||
    `目标岗位：${companyLabel}${roleLabel}。重点考察项目真实指标口径、核心架构权衡与本人独立贡献。`;

  const projects = params.resume.projects.slice(0, 3);
  const slides =
    projects.length > 0
      ? projects.map((p, idx) => ({
          page: idx + 1,
          title: `简历经历 ${idx + 1}：${p.name}`,
          subtitle: `${p.role || "核心开发者"} · ${p.period || ""}`.trim(),
          bullets: [p.summary, ...p.highlights].filter(Boolean).slice(0, 4),
          highlightMetric: p.highlights[0]?.slice(0, 32),
          accentColor: idx === 0 ? "#7dd3fc" : "#6ee7b7",
        }))
      : [
          {
            page: 1,
            title: `目标岗位对齐：${companyLabel}${roleLabel}`,
            subtitle: `${params.resume.name} · ${params.resume.education.school} ${params.resume.education.major}`,
            bullets: [
            params.resume.projects[0]?.summary ||
              params.resume.targetRole ||
              "请补充个人核心项目经历与可量化结果",
            `核心技能：${params.resume.skills.slice(0, 6).join("、") || "待补充"}`,
          ],
            accentColor: "#7dd3fc",
          },
        ];

  const resumeEvidenceText = projects
    .map(
      (p, i) =>
        `项目 ${i + 1}《${p.name}》（角色：${p.role || "未标注"}）：${p.summary}\n亮点：${p.highlights.join("；")}`
    )
    .join("\n\n");

  const fallbackProfileSummary =
    params.resume.projects[0]?.summary ||
    `${params.resume.education.school} ${params.resume.education.major} · ${params.resume.skills.slice(0, 6).join("、")}`;
  const fullText = `岗位要求（JD）：\n${cleanJd}\n\n个人简历项目原文：\n${resumeEvidenceText || fallbackProfileSummary}`;
  const hash = computeContentHash(fullText);

  const jdAnchor = {
    anchorId: `anc-career-jd-${hash.slice(-6)}`,
    docId: `user-career-doc-${hash.slice(-6)}`,
    docTitle: `${companyLabel}${roleLabel}_岗位要求与简历原文.md`,
    docVersion: "v1.0",
    sourceType: "user_doc" as const,
    pageOrSlide: 1,
    region: "岗位要求（JD）",
    excerpt: cleanJd.slice(0, 900),
    contentHash: computeContentHash(cleanJd),
  };

  const projAnchor = {
    anchorId: `anc-career-proj-${hash.slice(-6)}`,
    docId: `user-career-doc-${hash.slice(-6)}`,
    docTitle: `${companyLabel}${roleLabel}_岗位要求与简历原文.md`,
    docVersion: "v1.0",
    sourceType: "user_doc" as const,
    pageOrSlide: 2,
    region: "个人简历项目原文",
    excerpt: (resumeEvidenceText || fallbackProfileSummary || "暂无项目原文，请补充").slice(0, 1200),
    contentHash: computeContentHash(resumeEvidenceText || fallbackProfileSummary),
  };

  const claims = slides.map((s, idx) => {
    const firstBullet = s.bullets[0] || s.title;
    const hasNum = /\d+(?:\.\d+)?\s*(?:%|倍|ms|秒|QPS|万|KB)/i.test(firstBullet);
    return {
      claimId: `claim-career-p${s.page}-${idx + 1}`,
      slidePage: s.page,
      originalText: firstBullet,
      comparisonCondition: hasNum
        ? "含指标表述，面试官将追问基线、测试环境与本人独立贡献"
        : "对照岗位要求（JD）核验技术细节与本人职责",
      evidenceIds: [projAnchor.anchorId, jdAnchor.anchorId],
      supportStatus: hasNum ? ("partial" as const) : ("supported" as const),
      missingFields: hasNum ? ["同口径基线与测试环境说明", "本人独立贡献边界"] : [],
      likelyJudgeQuestion: hasNum
        ? `针对你简历中的「${firstBullet.slice(0, 36)}」，请说明基线、测试环境以及哪些部分是你本人独立完成的？`
        : `结合岗位要求「${companyLabel}${roleLabel}」，你在「${s.title}」中最核心的个人贡献和技术权衡是什么？`,
      rubricKey: "jd_evidence_fit",
      priority: (idx === 0 ? "P0" : "P1") as "P0" | "P1",
    };
  });

  return {
    id: `user-interview-${hash.slice(-8)}`,
    owner: params.owner,
    scenario: "interview",
    roleTitle: "面试官",
    title: `${companyLabel}${roleLabel} · 证据模拟面试`,
    subtitle: `本人简历 + 岗位要求（JD）· 共 ${slides.length} 段核心经历`,
    isDemoSample: false,
    materialVersion: `mat-${hash.slice(0, 12)}`,
    rubricVersion: INTERVIEW_RUBRIC_VERSION,
    currentProgress: "audit",
    slides,
    documents: [
      {
        docId: jdAnchor.docId,
        title: jdAnchor.docTitle,
        format: "MD",
        version: "v1.0",
        contentHash: hash,
        sourceType: "user_doc",
        uploadedAt: "从求职工作台导入",
        pages: [
          { pageNumber: 1, heading: "第 1 页 · 岗位要求（JD）", text: jdAnchor.excerpt, confirmed: true },
          { pageNumber: 2, heading: "第 2 页 · 简历项目原文", text: projAnchor.excerpt, confirmed: true },
        ],
      },
    ],
    anchors: [jdAnchor, projAnchor],
    charts: [],
    claims,
    turns: [],
    findings: [],
    retakes: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Real User Case Builder #2: Kaoyan (carried directly from Kaoyan school/program cutoff drawer)
 */
export function createKaoyanCaseFromProgram(params: {
  owner: string;
  universityName: string;
  program: KaoyanProgramCutoff;
  userScore?: number;
  resumeSummary?: string;
}): PracticeCase {
  const { program, universityName } = params;
  const lineTypeLabel =
    program.lineType === "national"
      ? "国家基本线"
      : program.lineType === "university_basic"
      ? "学校基本线"
      : "院系复试线";
  const sourceTypeLabel =
    program.sourceType === "official" ? "官方公告" : "第三方整理参考";
  const deptLabel = [program.departmentCode, program.department].filter(Boolean).join(" ");

  const noticeText = [
    `报考院校：${universityName}`,
    `院系与专业：${deptLabel} · ${program.majorCode} ${program.majorName}（${program.degreeType}${program.direction ? ` · ${program.direction}` : ""}）`,
    `核对分数线：${program.year} 年 ${program.cutoffScore} 分（${lineTypeLabel} · 来源：${sourceTypeLabel}）`,
    program.subjectThresholdNote ? `单科门槛：${program.subjectThresholdNote}` : null,
    program.examSubjectNote ? `初试科目：${program.examSubjectNote}` : null,
    `原公告标题：${program.sourceTitle}`,
    `原公告链接：${program.sourceUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const hash = computeContentHash(noticeText);
  const noticeAnchor = {
    anchorId: `anc-kaoyan-${program.id}`,
    docId: `doc-kaoyan-${program.id}`,
    docTitle: `${universityName}_${program.majorCode}_${program.majorName}_公告核验.md`,
    docVersion: `${program.year}`,
    sourceType: "site_public" as const,
    pageOrSlide: 1,
    region: `${program.year} 年${lineTypeLabel}`,
    excerpt: noticeText,
    contentHash: hash,
    externalUrl: program.sourceUrl,
  };

  return {
    id: `user-kaoyan-${program.id}`,
    owner: params.owner,
    scenario: "kaoyan",
    roleTitle: "考研复试导师",
    title: `${universityName} · ${program.majorCode} ${program.majorName} 复试模拟`,
    subtitle: `${deptLabel} · ${program.year} 年${lineTypeLabel} ${program.cutoffScore} 分（${sourceTypeLabel}）`,
    isDemoSample: false,
    materialVersion: `mat-${hash.slice(0, 12)}`,
    rubricVersion: KAOYAN_RUBRIC_VERSION,
    currentProgress: "stage",
    slides: [
      {
        page: 1,
        title: `${universityName} · ${program.majorCode} ${program.majorName}（${program.degreeType}）`,
        subtitle: `${deptLabel} · ${program.year} 年${lineTypeLabel} ${program.cutoffScore} 分`,
        bullets: [
          `公告来源：${program.sourceTitle}（${sourceTypeLabel}）`,
          program.subjectThresholdNote
            ? `单科门槛：${program.subjectThresholdNote}`
            : `估分对照：当前预估 ${params.userScore ?? "--"} 分`,
          `复试聚焦：${program.majorName}核心专业课原理 + 本科项目实操 + 研究生培养规划`,
        ],
        highlightMetric: `${program.year} 年 ${program.cutoffScore} 分`,
        accentColor: "#6ee7b7",
      },
    ],
    documents: [
      {
        docId: noticeAnchor.docId,
        title: noticeAnchor.docTitle,
        format: "MD",
        version: `${program.year}`,
        contentHash: hash,
        sourceType: "site_public",
        uploadedAt: "从考研择校页带入",
        pages: [{ pageNumber: 1, heading: "第 1 页 · 目标专业复试线公告核验", text: noticeText, confirmed: true }],
      },
    ],
    anchors: [noticeAnchor],
    charts: [],
    claims: [
      {
        claimId: `claim-kaoyan-${program.majorCode}`,
        slidePage: 1,
        originalText: `报考 ${universityName} ${deptLabel} ${program.majorCode} ${program.majorName}（${program.degreeType}），准备专业课与项目复试问答`,
        comparisonCondition: `已核对 ${program.year} 年 ${lineTypeLabel} ${program.cutoffScore} 分与原公告`,
        evidenceIds: [noticeAnchor.anchorId],
        supportStatus: "partial",
        missingFields: ["结合专业核心原理与个人项目实测依据回答导师追问"],
        likelyJudgeQuestion: `你报考的是 ${universityName}${deptLabel}的「${program.majorCode} ${program.majorName}（${program.degreeType}）」。请结合你本科最熟悉的一个项目或课程实验，说明它与该专业核心理论的联系，以及你目前还有哪些知识或实验验证短板？`,
        rubricKey: "major_depth",
        priority: "P0",
      },
    ],
    turns: [],
    findings: [],
    retakes: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Real User Case Builder #3: Baoyan (from research experience + target advisor direction)
 */
export function createBaoyanCaseFromProfile(params: {
  owner: string;
  targetSchool: string;
  targetMajor: string;
  researchText: string;
  rankingText?: string;
}): PracticeCase {
  const school = params.targetSchool.trim() || "目标 985/211 课题组";
  const major = params.targetMajor.trim() || "计算机科学与技术";
  const research =
    params.researchText.trim() ||
    "本科期间参与实验室课题研究，负责数据预处理、基线模型复现及结果整理，拟申请目标导师课题组开展进一步探索。";
  const hash = computeContentHash(`${school}|${major}|${research}`);

  const researchAnchor = {
    anchorId: `anc-baoyan-${hash.slice(-6)}`,
    docId: `doc-baoyan-${hash.slice(-6)}`,
    docTitle: `保研科研经历与导师方向_${major}.md`,
    docVersion: "v1.0",
    sourceType: "user_doc" as const,
    pageOrSlide: 1,
    region: "本人填写科研经历原文",
    excerpt: `目标院校与方向：${school} · ${major}\n成绩与排名：${params.rankingText || "待补充"}\n科研经历原文：${research}`,
    contentHash: hash,
  };

  return {
    id: `user-baoyan-${hash.slice(-8)}`,
    owner: params.owner,
    scenario: "baoyan",
    roleTitle: "保研夏令营导师",
    title: `${school} · ${major} 保研夏令营科研追问`,
    subtitle: "聚焦个人独立贡献、实验方法依据与导师研究方向契合度",
    isDemoSample: false,
    materialVersion: `mat-${hash.slice(0, 12)}`,
    rubricVersion: BAOYAN_RUBRIC_VERSION,
    currentProgress: "stage",
    slides: [
      {
        page: 1,
        title: `保研科研经历与导师方向对齐：${school} · ${major}`,
        subtitle: `成绩背景：${params.rankingText || "本科推免候选人"}`,
        bullets: [
          `科研经历摘要：${research.slice(0, 96)}`,
          "导师高频追问重点：本人独立贡献 vs 团队分工、基线对比与消融实验依据",
          "复盘将标明个人贡献边界与材料佐证缺口，支持 60 秒单题复练",
        ],
        accentColor: "#a5b4fc",
      },
    ],
    documents: [
      {
        docId: researchAnchor.docId,
        title: researchAnchor.docTitle,
        format: "MD",
        version: "v1.0",
        contentHash: hash,
        sourceType: "user_doc",
        uploadedAt: "从保研定位页带入",
        pages: [{ pageNumber: 1, heading: "第 1 页 · 科研经历与目标方向", text: researchAnchor.excerpt, confirmed: true }],
      },
    ],
    anchors: [researchAnchor],
    charts: [],
    claims: [
      {
        claimId: `claim-baoyan-contrib`,
        slidePage: 1,
        originalText: research.slice(0, 110),
        comparisonCondition: "需要明确区分个人独立完成模块、实验基线与合作者贡献",
        evidenceIds: [researchAnchor.anchorId],
        supportStatus: "partial",
        missingFields: ["本人独立完成模块与团队分工界定", "实验对照基线与局限性分析"],
        likelyJudgeQuestion: `结合你填写的科研经历与申请方向（${school} · ${major}），请明确说明其中哪些实验与代码是你本人独立完成的？当前方法的基线对照与主要局限是什么？`,
        rubricKey: "personal_contribution",
        priority: "P0",
      },
    ],
    turns: [],
    findings: [],
    retakes: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Real User Case Builder #4: Kaogong (announcement excerpt + eligibility + manual checks -> structured interview)
 */
export function createKaogongCaseFromPosition(params: {
  owner: string;
  position: KaogongPosition;
  eligibilityLabel: string;
  eligibilityReasons: string[];
  announcementBody?: string;
}): PracticeCase {
  const { position, eligibilityLabel, eligibilityReasons, announcementBody } = params;
  const manualChecks = [
    "当年官方职位表 12 位职位代码与最终报名截止时间",
    `专业目录逐字核对（要求：${position.majorReq}）`,
    `学历与政治面貌证明（${position.degreeReq}${position.partyRequired ? " · 需中共党员" : ""}${position.freshGradOnly ? " · 仅限应届" : ""}）`,
    `基层工作年限证明（${position.workExpReq || "无限制"}）`,
  ];

  const announcementText = [
    `招录机关与岗位：${position.org} · ${position.title}（${position.examType} · ${position.region}）`,
    position.positionCode ? `职位代码：${position.positionCode}` : null,
    `报考条件核查状态：${eligibilityLabel}`,
    `条件比对要点：${eligibilityReasons.join("；")}`,
    `需人工核对项：\n- ${manualChecks.join("\n- ")}`,
    announcementBody ? `\n公告原文摘录：\n${announcementBody.slice(0, 1200)}` : position.sourceNote ? `\n公告来源说明：${position.sourceNote}` : null,
    position.sourceUrl ? `官方公告链接：${position.sourceUrl}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const hash = computeContentHash(announcementText);
  const noticeAnchor = {
    anchorId: `anc-kaogong-${position.id}`,
    docId: `doc-kaogong-${position.id}`,
    docTitle: `${position.org}_${position.title}_公告与报考条件.md`,
    docVersion: "v1.0",
    sourceType: "site_public" as const,
    pageOrSlide: 1,
    region: "公告原文与报考条件",
    excerpt: announcementText,
    contentHash: hash,
    needsConfirmation: true,
    externalUrl: position.sourceUrl,
  };

  return {
    id: `user-kaogong-${position.id}`,
    owner: params.owner,
    scenario: "kaogong",
    roleTitle: "公考结构化考官",
    title: `${position.org} · ${position.title} 结构化面试`,
    subtitle: `已核对报考条件（${eligibilityLabel}）与人工确认项`,
    isDemoSample: false,
    materialVersion: `mat-${hash.slice(0, 12)}`,
    rubricVersion: KAOGONG_RUBRIC_VERSION,
    currentProgress: "audit",
    slides: [
      {
        page: 1,
        title: `${position.org} · ${position.title}（${position.examType}）`,
        subtitle: `核查状态：${eligibilityLabel} · ${position.region}`,
        bullets: [
          `硬性条件：${position.degreeReq} · 专业「${position.majorReq}」· 基层年限「${position.workExpReq || "无限制"}」`,
          `人工确认项：核对当年官方职位表代码、专业目录细类及证明材料`,
          `结构化重点：立足${position.org}职能定位，依法依规分层作答`,
        ],
        highlightMetric: eligibilityLabel,
        accentColor: "#fbbf24",
      },
    ],
    documents: [
      {
        docId: noticeAnchor.docId,
        title: noticeAnchor.docTitle,
        format: "MD",
        version: "v1.0",
        contentHash: hash,
        sourceType: "site_public",
        uploadedAt: "从考公选岗页带入",
        pages: [{ pageNumber: 1, heading: "第 1 页 · 招录公告原文与人工确认清单", text: announcementText, confirmed: true }],
      },
    ],
    anchors: [noticeAnchor],
    charts: [],
    claims: [
      {
        claimId: `claim-kaogong-${position.id}`,
        slidePage: 1,
        originalText: `报考${position.org}「${position.title}」，需核对专业与学历条件并完成岗位匹配结构化问答`,
        comparisonCondition: `已带入公告原文与 ${manualChecks.length} 项人工确认清单`,
        evidenceIds: [noticeAnchor.anchorId],
        supportStatus: "partial",
        missingFields: ["官方职位表人工核对确认", "立足机关职责的分层落地举措"],
        likelyJudgeQuestion: `你报考的是${position.org}的「${position.title}」岗位。如果入职后遇到群众对新推行线上办事流程不理解、现场情绪激动并质疑工作推诿，结合本部门职能你会如何妥善处置并建立长效改进机制？`,
        rubricKey: "policy_grounding",
        priority: "P0",
      },
    ],
    turns: [],
    findings: [],
    retakes: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Real User Case Builder #5: Abroad (target program + Personal Statement -> English mock interview with sentence-level replay)
 */
export function createAbroadCaseFromStatement(params: {
  owner: string;
  universityName: string;
  programName: string;
  statementText: string;
}): PracticeCase {
  const uni = params.universityName.trim() || "Imperial College London / NUS";
  const program = params.programName.trim() || "MSc Computing / Artificial Intelligence";
  const statement =
    params.statementText.trim() ||
    "Paragraph 1: In my undergraduate research project on real-time web inference, I refactored the frontend evaluation pipeline and improved responsiveness by 45% under browser testing. I am eager to join your graduate program to bridge systems engineering with rigorous empirical evaluation.";

  const hash = computeContentHash(`${uni}|${program}|${statement}`);
  const psAnchor = {
    anchorId: `anc-abroad-ps-${hash.slice(-6)}`,
    docId: `doc-abroad-ps-${hash.slice(-6)}`,
    docTitle: `${uni}_Personal_Statement.md`,
    docVersion: "v1.0",
    sourceType: "user_doc" as const,
    pageOrSlide: 1,
    region: "Personal Statement · Paragraph 1",
    excerpt: statement,
    contentHash: hash,
  };

  return {
    id: `user-abroad-${hash.slice(-8)}`,
    owner: params.owner,
    scenario: "abroad",
    roleTitle: "Admissions Interviewer",
    title: `${uni} · ${program} (English Mock Interview)`,
    subtitle: "Statement-grounded English Q&A with exact sentence replay & 60s retake",
    isDemoSample: false,
    materialVersion: `mat-${hash.slice(0, 12)}`,
    rubricVersion: ABROAD_RUBRIC_VERSION,
    currentProgress: "stage",
    slides: [
      {
        page: 1,
        title: `Target Program: ${uni} — ${program}`,
        subtitle: "Personal Statement Excerpt (Source-Linked for English Replay)",
        bullets: [
          statement.slice(0, 180),
          "Admissions focus: Personal ownership, experimental rigor, and honest academic scope",
          "Replay links each feedback point directly back to your exact statement sentence",
        ],
        highlightMetric: "English Mock Interview",
        accentColor: "#7dd3fc",
      },
    ],
    documents: [
      {
        docId: psAnchor.docId,
        title: psAnchor.docTitle,
        format: "MD",
        version: "v1.0",
        contentHash: hash,
        sourceType: "user_doc",
        uploadedAt: "Imported from Abroad Hub",
        pages: [
          {
            pageNumber: 1,
            heading: "Page 1 · Personal Statement / SoP Excerpt",
            text: statement,
            confirmed: true,
          },
        ],
      },
    ],
    anchors: [psAnchor],
    charts: [],
    claims: [
      {
        claimId: `claim-abroad-ps-1`,
        slidePage: 1,
        originalText: statement.slice(0, 140),
        comparisonCondition: "Verify exact personal ownership, test conditions, and academic fit with target program",
        evidenceIds: [psAnchor.anchorId],
        supportStatus: "partial",
        missingFields: ["Specific evaluation baseline & personal ownership boundary"],
        likelyJudgeQuestion: `In your Personal Statement for ${uni} (${program}), you highlight significant technical improvements. Could you walk me through your exact personal contribution, how you validated the results, and what key limitation you hope to study further in our program?`,
        rubricKey: "statement_grounding",
        priority: "P0",
      },
    ],
    turns: [],
    findings: [],
    retakes: [],
    updatedAt: new Date().toISOString(),
  };
}
