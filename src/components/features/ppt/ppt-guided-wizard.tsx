"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  FileUp,
  ImagePlus,
  Layers,
  Lightbulb,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PptSlideCanvas } from "@/components/features/ppt/ppt-slide-canvas";
import {
  PptDocDeconstructPanel,
  type DocumentDeconstructionResult,
} from "@/components/features/ppt/ppt-doc-deconstruct-panel";
import {
  DECK_VISUAL_STYLES,
  PPT_LAYOUT_LABELS,
  PPT_THEMES,
  sanitizePptDeck,
  sanitizePptSlide,
  type DeckRequirementCheckItem,
  type DeckVisualStyle,
  type PptDeckTemplate,
  type PptSlideItem,
  type PptThemeId,
  type SlideChartType,
  type SlideDiagramType,
  type SlideLayoutType,
  type SlideVisualKind,
} from "@/data/mocks/ppt-mock";
import {
  PPT_ASSET_BY_ID,
  PPT_DIAGRAM_CATALOG,
  PPT_VISUAL_ASSETS,
  compressImageFileToDataUrl,
  matchDiagramForText,
} from "@/data/ppt-visual-library";
import { buildRagDocumentFromPages } from "@/lib/algorithms/personal-rag-engine";
import type {
  ExtractedDocImage,
  ParsedSourceDocument,
} from "@/lib/ppt-document-parser";
import { useFlowStage } from "@/lib/flowstage-store";
import { cn } from "@/lib/utils";

interface GuidedScenarioPreset {
  id: string;
  label: string;
  category: string;
  subtitle: string;
  defaultAudience: string;
  defaultDuration: number;
  defaultPages: number;
  defaultStyle: DeckVisualStyle;
  defaultTheme: PptThemeId;
  sampleTopic: string;
  sampleMaterial: string;
}

const GUIDED_SCENARIOS: GuidedScenarioPreset[] = [
  {
    id: "competition",
    label: "竞赛答辩路演",
    category: "竞赛路演",
    subtitle: "传智杯 / 挑战杯 / 大创国赛，重痛点、架构创新与量化实测",
    defaultAudience: "硬核技术评委专家",
    defaultDuration: 8,
    defaultPages: 16,
    defaultStyle: "bento-tech",
    defaultTheme: "aurora-obsidian",
    sampleTopic: "面向高校学子的多模态 AI 求职与答辩实训平台",
    sampleMaterial:
      "针对高校学生在竞赛答辩与秋招面试中容易「照念PPT、数据无佐证、临场怯场」的痛点，构建端云协同多模态实训平台：内置全语料混合 RAG（Recall@5 达 91.7%）、三角色多 Agent 评委席、端侧 MediaPipe 478 点人脸视线与 Web Audio 韵律分析（0 字节视频上传）、标准 MCP 协议 13 工具集成，以及 18 版式 AI 共创 PPT 与防穿帮简历引擎。",
  },
  {
    id: "thesis",
    label: "毕业论文 / 开题答辩",
    category: "学术论文答辩",
    subtitle: "本科/硕士毕设与开题，重文献综述、方法公式与消融实验",
    defaultAudience: "高校学术答辩教授组",
    defaultDuration: 12,
    defaultPages: 18,
    defaultStyle: "academic-twocol",
    defaultTheme: "ceramic-minimal",
    sampleTopic: "基于跨模态注意力融合的轻量级医学影像分割方法研究",
    sampleMaterial:
      "针对低对比度 CT 病灶边界模糊与移动端部署显存受限问题，提出双分支跨尺度注意力网络与边界感知损失函数。在公开基准数据集上对比 UNet++ 与 Swin-UNet，Dice 指标提升 3.4%，参数量压缩 42%，推理延迟降至 18.6ms，并完成完整消融实验验证。",
  },
  {
    id: "baoyan",
    label: "保研夏令营 / 考研复试",
    category: "保研与学术展示",
    subtitle: "3~5 分钟个人学术画像、代表科研成果与读研规划",
    defaultAudience: "985/211 导师面试组",
    defaultDuration: 5,
    defaultPages: 12,
    defaultStyle: "swiss-grid",
    defaultTheme: "titanium-violet",
    sampleTopic: "个人学术背景、核心科研实践与研究生阶段规划",
    sampleMaterial:
      "人工智能专业本科，GPA 3.82/4.0（专业前 6%），英语六级 580+。本科期间深度参与两项科研课题（视觉多模态分割 + 检索增强生成系统），独立完成基线复现与消融对比，获省级以上学科竞赛奖项，计划研究生阶段深耕可信大模型与多模态推理方向。",
  },
  {
    id: "career",
    label: "大厂求职 / 述职复盘",
    category: "求职与项目复盘",
    subtitle: "STAR 深度项目复盘、核心难点攻坚与业务量化收益",
    defaultAudience: "一线互联网面试官 / 业务主管",
    defaultDuration: 8,
    defaultPages: 14,
    defaultStyle: "apple-keynote",
    defaultTheme: "nordic-slate",
    sampleTopic: "高并发检索缓存平台重构与全链路性能优化复盘",
    sampleMaterial:
      "主导核心检索服务从单机到多级缓存架构演进：识别热点穿透与长尾 P99 抖动根因，设计本地 LRU + 分布式 Redis 分片 + 布隆过滤器防穿透链路，高峰 200 并发压测下平均响应从 112ms 降至 34ms，缓存命中率达 96.4%，故障降级实现零资损。",
  },
  {
    id: "startup",
    label: "互联网+ / 商业计划书 BP",
    category: "商业计划书 BP",
    subtitle: "痛点市场规模、竞品象限壁垒、盈利闭环与融资规划",
    defaultAudience: "投资人与商业评审专家",
    defaultDuration: 10,
    defaultPages: 16,
    defaultStyle: "mckinsey-data",
    defaultTheme: "champagne-ivory",
    sampleTopic: "高校职业发展与智慧教研 SaaS 平台商业计划书",
    sampleMaterial:
      "切入全国 1,200+ 万应届生与高校就业指导中心痛点，采用「B2B2C 高校院系订阅 + 个人增值实训」双轮商业模式：端侧视觉与本地算法将单次实训边际算力成本压低 78%，已形成标准化教研学情看板与可复制的校园推广路径。",
  },
  {
    id: "tech-arch",
    label: "技术架构评审 / 组会分享",
    category: "技术架构评审",
    subtitle: "系统分层解耦、协议规范、压测曲线与安全治理",
    defaultAudience: "研发团队与架构委员会",
    defaultDuration: 12,
    defaultPages: 18,
    defaultStyle: "engineering-blueprint",
    defaultTheme: "cyber-cyan",
    sampleTopic: "企业级多 Agent 编排与 MCP 协议安全治理架构评审",
    sampleMaterial:
      "围绕多 Agent 协同场景下的工具调用不可控、上下文幻觉与隐私泄露三大风险，落地标准 JSON-RPC 2.0 MCP 网关、共享映射表 PII 脱敏引擎、11 类提示词注入防御护栏及端到端 SSE 流式编排层，支撑 13 个外部工具稳定接入。",
  },
];

const AUDIENCE_OPTIONS = [
  "硬核技术评委专家",
  "高校学术答辩教授组",
  "投资人与商业评审专家",
  "一线互联网面试官 / 业务主管",
  "跨专业大众听众",
];

const DURATION_OPTIONS = [
  { minutes: 5, pages: 12, label: "5 分钟快闪", hint: "推荐 12 页 · 聚焦核心亮点" },
  { minutes: 8, pages: 16, label: "8 分钟标准答辩", hint: "推荐 16 页 · 完整四章闭环" },
  { minutes: 12, pages: 20, label: "12 分钟深度汇报", hint: "推荐 20 页 · 充实数据与演示" },
  { minutes: 15, pages: 24, label: "15+ 分钟全景答辩", hint: "推荐 24 页 · 毕业/总决赛全景" },
];

const ALL_THEMES = Object.keys(PPT_THEMES) as PptThemeId[];
const ALL_STYLES = Object.keys(DECK_VISUAL_STYLES) as DeckVisualStyle[];
const ALL_LAYOUTS = Object.keys(PPT_LAYOUT_LABELS) as SlideLayoutType[];

interface UploadedScreenshot {
  id: string;
  fileName: string;
  dataUrl: string;
  caption: string;
}

interface DiscoveryQuestion {
  id: string;
  question: string;
  whyItMatters: string;
  quickOptions: string[];
  placeholder: string;
}

interface PlannedOutlineItem {
  id: string;
  index: number;
  chapter: string;
  title: string;
  layout: SlideLayoutType;
  goal: string;
  visualKind: SlideVisualKind;
  assetId?: string;
  diagramType?: SlideDiagramType;
  userAssetId?: string;
  chartType?: SlideChartType;
  sourceRef?: string;
  satisfiesRequirementIds?: string[];
}

function buildFallbackDiscoveryQuestions(scenario: GuidedScenarioPreset): {
  suggestedTitle: string;
  detectedHighlights: string[];
  questions: DiscoveryQuestion[];
} {
  return {
    suggestedTitle: scenario.sampleTopic,
    detectedHighlights: [
      `已锁定「${scenario.label}」叙事节奏，重点迎合「${scenario.defaultAudience}」关注维度`,
      "系统会自动分配图文分屏、系统样机与多维图表页，避免纯文字堆砌",
    ],
    questions: [
      {
        id: "q1",
        question: "你的项目/课题相比现有方案，最能打动评委的 1~2 个核心亮点是什么？",
        whyItMatters: "决定整套 PPT 封面与第二章的「破局主线」",
        quickOptions: [
          "多模态/AI 算法指标显著提升",
          "端到端工程架构与零门槛体验",
          "真实场景落地与可验证业务收益",
          "隐私安全合规与低成本可复制",
        ],
        placeholder: "例如：检索 Recall@5 提升 30%，支持离线视觉分析与一键导出…",
      },
      {
        id: "q2",
        question: "你手头有哪些可展示的量化数据、实验对比或真实案例？",
        whyItMatters: "决定数据图表页（柱状/折线/雷达图）与对比矩阵的说服力",
        quickOptions: [
          "有完整前后对比实验与压测数据",
          "有用户试用反馈与多场景实测案例",
          "暂缺完整基线数据，需要标明[待补实测]框架",
        ],
        placeholder: "例如：80 题消融实验 91.7%、响应耗时降低 30%、覆盖 116 所高校…",
      },
      {
        id: "q3",
        question: "整套 PPT 的表达侧重点更希望偏向哪一种风格？",
        whyItMatters: "决定技术细节、界面演示与商业价值的篇幅分配比例",
        quickOptions: [
          "硬核技术与架构创新为主（60% 技术 + 40% 实测）",
          "产品交互与场景闭环为主（突出截图演示与体验）",
          "商业价值、社会意义与可持续落地并重",
        ],
        placeholder: "也可补充评委最可能追问的难点，方便提前设计防守页…",
      },
    ],
  };
}

function buildFallbackOutline(params: {
  topic: string;
  pageCount: number;
  scenario: GuidedScenarioPreset;
  uploads: UploadedScreenshot[];
}): PlannedOutlineItem[] {
  const { topic, pageCount, scenario, uploads } = params;
  const clean = topic.trim() || scenario.sampleTopic;
  const blueprint: Omit<PlannedOutlineItem, "id" | "index">[] = [
    {
      chapter: "开场",
      title: clean.slice(0, 22),
      layout: "cover",
      goal: "3 秒建立第一印象，交代主题、团队定位与 3 个核心指标",
      visualKind: "stock",
      assetId: scenario.id === "thesis" ? "academic-research-lab" : "ai-neural-core",
    },
    {
      chapter: "开场",
      title: "整体议程与四段式核心叙事",
      layout: "toc-roadmap",
      goal: "清晰展示痛点洞察、方案架构、实测验证与落地演进主线",
      visualKind: "none",
    },
    {
      chapter: "第一章 · 痛点与破局",
      title: "直击真实场景中的结构性痛点",
      layout: "hero-image",
      goal: "用沉浸视觉画面锚定行业/学术真问题与研究边界",
      visualKind: "stock",
      assetId: "university-defense-stage",
    },
    {
      chapter: "第一章 · 痛点与破局",
      title: "现有方案局限与本方案代差对比",
      layout: "comparison",
      goal: "从效率、精度、成本与体验四维度呈现鲜明对比优势",
      visualKind: "none",
    },
    {
      chapter: "第一章 · 痛点与破局",
      title: "竞品生态定位：2×2 价值象限矩阵",
      layout: "quadrant-matrix",
      goal: "直观展示本方案处于高技术深度与高场景价值领跑象限",
      visualKind: "none",
    },
    {
      chapter: "第二章 · 架构与创新",
      title: "系统总体分层解耦架构设计",
      layout: "split-visual",
      goal: "左侧讲清各层职责，右侧呈现端云协同架构拓扑图",
      visualKind: "diagram",
      diagramType: "architecture-layers",
    },
    {
      chapter: "第二章 · 架构与创新",
      title: "三大核心技术创新与护城河拆解",
      layout: "three-cards",
      goal: "提炼最核心的 3 项技术/方法创新点与工程亮点",
      visualKind: "none",
    },
    {
      chapter: "第二章 · 架构与创新",
      title: "端到端核心工作流与智能推理链路",
      layout: "split-visual",
      goal: "以矢量流程图清晰拆解多模块协同机制与边界兜底",
      visualKind: "diagram",
      diagramType: "workflow-pipeline",
    },
    {
      chapter: "第二章 · 架构与创新",
      title: "核心产品界面与交互闭环实景演示",
      layout: "mockup-showcase",
      goal: "在浏览器设备样机中直观展示真实产品操作体验与亮点",
      visualKind: uploads[0] ? "upload" : "stock",
      userAssetId: uploads[0]?.id,
      assetId: uploads[0] ? undefined : "software-product-workspace",
    },
    {
      chapter: "第二章 · 架构与创新",
      title: "安全护栏、隐私合规与可信可控机制",
      layout: "split-visual",
      goal: "回应评委安全关切，展示脱敏、权限隔离与防注入防线",
      visualKind: "stock",
      assetId: "security-privacy-shield",
    },
    {
      chapter: "第三章 · 实验与实测",
      title: "多阶段迭代性能趋势与消融曲线",
      layout: "chart-advanced",
      goal: "以折线趋势图直观证明核心优化策略带来的持续跃升",
      visualKind: "none",
      chartType: "line",
    },
    {
      chapter: "第三章 · 实验与实测",
      title: "关键基准指标与多模型横向实测",
      layout: "chart-bar",
      goal: "展示与基线/竞品在核心量化指标上的可复核差距",
      visualKind: "none",
      chartType: "bar",
    },
    {
      chapter: "第三章 · 实验与实测",
      title: "多维能力雷达评估：均衡无短板",
      layout: "chart-advanced",
      goal: "以雷达图呈现精度、速度、安全、成本与体验综合表现",
      visualKind: "none",
      chartType: "radar",
    },
    {
      chapter: "第三章 · 实验与实测",
      title: "多场景实景截图与实验效果画廊",
      layout: "visual-gallery",
      goal: "并列呈现多张核心界面/实验视图，增强现场真实感",
      visualKind: uploads[1] ? "upload" : "stock",
      userAssetId: uploads[1]?.id,
      assetId: uploads[1] ? undefined : "data-analytics-hud",
    },
    {
      chapter: "第三章 · 实验与实测",
      title: "核心量化成果与用户反馈仪表盘",
      layout: "metrics",
      goal: "用 4 个高冲击力核心指标完成实测篇总结收口",
      visualKind: "none",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "商业模式与资源投入占比结构",
      layout: "chart-advanced",
      goal: "用环形占比图清晰呈现成本结构或目标客群构成",
      visualKind: "none",
      chartType: "donut",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "从试点验证到规模化推广增长漏斗",
      layout: "funnel-pyramid",
      goal: "拆解高校试点、口碑传播到机构订阅的转化路径",
      visualKind: "none",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "数据与业务正反馈闭环飞轮",
      layout: "split-visual",
      goal: "展示平台长期可持续发展壁垒与数据飞轮效应",
      visualKind: "diagram",
      diagramType: "flywheel-loop",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "社会价值与行业生态赋能图景",
      layout: "hero-image",
      goal: "升华项目的教育公平价值、社会意义与产业外溢效应",
      visualKind: "stock",
      assetId: "smart-city-iot",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "核心研发团队分工与工程沉淀",
      layout: "split-visual",
      goal: "展示团队互补能力、工程规范与持续交付保障",
      visualKind: "stock",
      assetId: "team-collaboration",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "风险治理矩阵与极端边界兜底方案",
      layout: "comparison",
      goal: "提前预判评委风险追问并给出工程级降级策略",
      visualKind: "none",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "四阶段迭代演进与未来里程碑路线",
      layout: "timeline",
      goal: "明确短期打磨、中期推广与长期生态规划时间节点",
      visualKind: "none",
    },
    {
      chapter: "第四章 · 落地与演进",
      title: "核心价值与技术资产全景总览",
      layout: "bento-grid",
      goal: "在收尾前用 Bento 卡片最后强化评委核心记忆点",
      visualKind: "none",
    },
    {
      chapter: "致谢",
      title: "感谢各位评委专家聆听 · 敬请批评指正",
      layout: "quote-closing",
      goal: "简洁大气收尾，自然过渡到现场 Q&A 追问环节",
      visualKind: "stock",
      assetId: "minimal-future-horizon",
    },
  ];

  const clamped = Math.max(10, Math.min(24, pageCount));
  const picked: Omit<PlannedOutlineItem, "id" | "index">[] = [];
  if (clamped >= blueprint.length) {
    picked.push(...blueprint);
  } else {
    picked.push(blueprint[0], blueprint[1]);
    const middlePool = blueprint.slice(2, -1);
    const needMiddle = clamped - 3;
    for (let i = 0; i < needMiddle; i++) {
      const idx = Math.floor((i * middlePool.length) / needMiddle);
      picked.push(middlePool[idx]);
    }
    picked.push(blueprint[blueprint.length - 1]);
  }

  // Assign remaining uploaded screenshots to visual slides
  let uploadCursor = 0;
  return picked.map((item, idx) => {
    let visualKind = item.visualKind;
    let userAssetId = item.userAssetId;
    let assetId = item.assetId;
    if (
      !userAssetId &&
      uploadCursor < uploads.length &&
      (item.layout === "mockup-showcase" ||
        item.layout === "split-visual" ||
        item.layout === "visual-gallery")
    ) {
      visualKind = "upload";
      userAssetId = uploads[uploadCursor].id;
      assetId = undefined;
      uploadCursor++;
    }
    return {
      ...item,
      id: `plan-${Date.now()}-${idx}`,
      index: idx + 1,
      visualKind,
      userAssetId,
      assetId,
    };
  });
}

function buildFallbackSlideFromPlan(
  item: PlannedOutlineItem,
  topic: string,
  uploadsMap: Map<string, UploadedScreenshot>
): PptSlideItem {
  const uploaded = item.userAssetId ? uploadsMap.get(item.userAssetId) : undefined;
  const visual = uploaded
    ? {
        kind: "upload" as const,
        imageUrl: uploaded.dataUrl,
        caption: uploaded.caption || item.title,
        position: (item.layout === "hero-image" ? "background" : "right") as
          | "background"
          | "right",
      }
    : item.visualKind === "diagram"
    ? {
        kind: "diagram" as const,
        diagramType: item.diagramType || matchDiagramForText(item.title),
        caption: item.goal.slice(0, 22),
        position: "right" as const,
      }
    : item.visualKind === "stock"
    ? {
        kind: "stock" as const,
        assetId: item.assetId || PPT_VISUAL_ASSETS[item.index % PPT_VISUAL_ASSETS.length].id,
        caption: item.goal.slice(0, 22),
        position: (item.layout === "hero-image" ? "background" : "right") as
          | "background"
          | "right",
      }
    : undefined;

  return {
    id: `slide-gen-${Date.now()}-${item.index}`,
    layout: item.layout,
    eyebrow: `${item.chapter} · ${String(item.index).padStart(2, "0")}`,
    title: item.title,
    subtitle: item.goal,
    bullets: [
      `核心切入：围绕「${topic.slice(0, 14)}」拆解 ${item.title} 的关键动作与边界条件`,
      "技术/方法支撑：明确核心模块机制、对照基线与工程落地闭环",
      "可验证收益：用量化指标与可复核证据直接回应评委高频追问",
    ],
    metrics: [
      { value: `P${String(item.index).padStart(2, "0")}`, label: item.chapter },
      { value: "闭环可核验", label: "核心证据口径" },
      { value: "45s", label: "建议汇报节奏" },
    ],
    chartType: item.chartType,
    chartData:
      item.layout === "chart-bar" || item.layout === "chart-advanced"
        ? [
            { label: "传统基线", value: 58, unit: "%" },
            { label: "初版原型", value: 74, unit: "%" },
            { label: "模块优化", value: 86, unit: "%" },
            { label: "本方案实测", value: 93, unit: "%" },
          ]
        : undefined,
    tableRows:
      item.layout === "comparison"
        ? [
            { dimension: "核心效率", before: "人工耗时高、难以复用", after: "自动化闭环，效率提升 3 倍以上" },
            { dimension: "可信准确性", before: "缺乏证据锚点与校验", after: "全链路原文溯源与量化核验" },
            { dimension: "部署与成本", before: "依赖重算力与高维护", after: "端云协同轻量化架构，低成本易推广" },
          ]
        : undefined,
    timelineSteps:
      item.layout === "timeline"
        ? [
            { phase: "阶段 01", title: "原型验证", detail: "完成核心算法与最小可用闭环验证" },
            { phase: "阶段 02", title: "基准实测", detail: "补齐对照消融实验与并发压测口径" },
            { phase: "阶段 03", title: "校园试点", detail: "落地真实课题组与院系小规模试用" },
            { phase: "阶段 04", title: "生态推广", detail: "开放标准协议接口，形成规模化复制" },
          ]
        : undefined,
    archNodes:
      item.layout === "split-arch"
        ? ["多端交互与展示层", "智能编排与安全护栏", "核心算法与引擎底座", "知识库与双写持久化"]
        : undefined,
    quadrant:
      item.layout === "quadrant-matrix"
        ? {
            xAxisLabel: "技术深度与可验证性",
            yAxisLabel: "场景适配与体验闭环",
            quadrantLabels: ["高价值领跑区", "潜力追赶区", "基础覆盖区", "单点工具区"],
            points: [
              { label: "本方案", x: 88, y: 89, highlight: true },
              { label: "传统人工方案", x: 25, y: 34 },
              { label: "通用问答工具", x: 54, y: 48 },
              { label: "单点开源方案", x: 46, y: 68 },
            ],
          }
        : undefined,
    visual,
    quoteAuthor: item.layout === "quote-closing" ? topic : undefined,
    speakerScript: `各位评委老师，这一页聚焦「${item.title}」。${item.goal}。我们重点从问题定义、实现机制和可验证结果三个层面展开，确保每个核心结论都有清晰的逻辑与数据支撑。`,
    budgetSeconds: item.layout === "cover" || item.layout === "quote-closing" ? 25 : 45,
    sourceCitation: item.sourceRef,
  };
}

export function PptGuidedWizard({
  onDeckGenerated,
}: {
  onDeckGenerated: (deck: PptDeckTemplate) => void;
}) {
  const {
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    resume,
    addRagDoc,
    triggerToast,
  } = useFlowStage();

  const [entryMode, setEntryMode] = useState<"document" | "scratch">("document");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Document-Driven Mode State (Upload -> Deconstruct -> Interview -> Traceable Outline)
  const [primaryDoc, setPrimaryDoc] = useState<ParsedSourceDocument | null>(null);
  const [rubricDoc, setRubricDoc] = useState<ParsedSourceDocument | null>(null);
  const [deconstruction, setDeconstruction] = useState<DocumentDeconstructionResult | null>(null);
  const [docAnswers, setDocAnswers] = useState<Record<string, string>>({});
  const [extraCustomRequest, setExtraCustomRequest] = useState<string>("");
  const syncedRagDocIdsRef = useRef<Set<string>>(new Set());

  // Step 1: Scenario, Audience, Duration & Page Count
  const [scenarioId, setScenarioId] = useState<string>(GUIDED_SCENARIOS[0].id);
  const scenario = useMemo(
    () => GUIDED_SCENARIOS.find((s) => s.id === scenarioId) ?? GUIDED_SCENARIOS[0],
    [scenarioId]
  );
  const [audience, setAudience] = useState<string>(GUIDED_SCENARIOS[0].defaultAudience);
  const [durationMinutes, setDurationMinutes] = useState<number>(GUIDED_SCENARIOS[0].defaultDuration);
  const [pageCount, setPageCount] = useState<number>(GUIDED_SCENARIOS[0].defaultPages);

  // Step 2: Topic, Materials, Screenshots & AI Discovery Q&A
  const [topic, setTopic] = useState<string>("");
  const [rawMaterial, setRawMaterial] = useState<string>("");
  const [uploads, setUploads] = useState<UploadedScreenshot[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [suggestedTitle, setSuggestedTitle] = useState<string>("");
  const [detectedHighlights, setDetectedHighlights] = useState<string[]>([]);
  const [discoveryQuestions, setDiscoveryQuestions] = useState<DiscoveryQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Step 3: Planned Outline & Visual Slot Assignment
  const [outlineLoading, setOutlineLoading] = useState(false);
  const [deckTitle, setDeckTitle] = useState<string>("");
  const [narrativeArc, setNarrativeArc] = useState<string>("");
  const [outline, setOutline] = useState<PlannedOutlineItem[]>([]);
  const [editingVisualItemId, setEditingVisualItemId] = useState<string | null>(null);

  // Step 4: Style / Theme Selection + Batched Deep Generation Progress
  const [visualStyle, setVisualStyle] = useState<DeckVisualStyle>(GUIDED_SCENARIOS[0].defaultStyle);
  const [themeId, setThemeId] = useState<PptThemeId>(GUIDED_SCENARIOS[0].defaultTheme);
  const [generating, setGenerating] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [generatedSlides, setGeneratedSlides] = useState<PptSlideItem[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const resumeSummary = useMemo(() => {
    const projs = resume.projects
      .slice(0, 3)
      .map((p) => `${p.name}（${p.role}）：${p.highlights.slice(0, 2).join("；")}`)
      .join(" | ");
    return `姓名：${resume.name}；院校专业：${resume.education.school} ${resume.education.major}（${resume.education.gpa}）；方向：${resume.targetRole}；核心项目：${projs}`;
  }, [resume]);

  const handleSelectScenario = (preset: GuidedScenarioPreset) => {
    setScenarioId(preset.id);
    setAudience(preset.defaultAudience);
    setDurationMinutes(preset.defaultDuration);
    setPageCount(preset.defaultPages);
    setVisualStyle(preset.defaultStyle);
    setThemeId(preset.defaultTheme);
  };

  const handleImportResumeMaterial = () => {
    const projectLines = resume.projects
      .map((p) => `【项目】${p.name}（${p.role}）：${p.summary || ""}\n亮点：${p.highlights.join("；")}`)
      .join("\n\n");
    const eduLine = `背景：${resume.education.school} ${resume.education.major} ${resume.education.gpa} ${resume.education.honors || ""}`;
    setRawMaterial((prev) => [prev.trim(), eduLine, projectLines].filter(Boolean).join("\n\n"));
    if (!topic.trim() && resume.projects[0]?.name) {
      setTopic(`${resume.projects[0].name} · ${scenario.label}`);
    }
    triggerToast("已一键导入当前主简历与项目经历到素材区");
  };

  const handleUploadScreenshots = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;
    setUploadingImg(true);
    try {
      const added: UploadedScreenshot[] = [];
      for (const file of files.slice(0, 6)) {
        if (!file.type.startsWith("image/")) continue;
        const dataUrl = await compressImageFileToDataUrl(file, 1280, 0.82);
        added.push({
          id: `usr-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          dataUrl,
          caption: file.name.replace(/\.[^.]+$/, "").slice(0, 28),
        });
      }
      if (added.length > 0) {
        setUploads((prev) => [...prev, ...added].slice(0, 8));
        triggerToast(`已压缩载入 ${added.length} 张真实截图，AI 规划大纲时将自动分配到对应页面`);
      }
    } catch {
      triggerToast("部分图片读取失败，请确认上传 PNG / JPG / WebP 格式");
    } finally {
      setUploadingImg(false);
    }
  };

  // Step 2 Action: AI Discovery Questions
  const handleRunDiscovery = async () => {
    setDiscoverLoading(true);
    try {
      if (hasAiAccess) {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "ppt_discover_questions",
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
            allowServerFallback: true,
            category: scenario.category,
            audience,
            durationMinutes,
            topic: topic.trim(),
            instruction: rawMaterial.trim(),
            resumeSummary,
          }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data?.questions) && data.questions.length > 0) {
          setSuggestedTitle(data.suggestedTitle || topic || scenario.sampleTopic);
          setDetectedHighlights(
            Array.isArray(data.detectedHighlights) ? data.detectedHighlights : []
          );
          setDiscoveryQuestions(data.questions.slice(0, 3));
          triggerToast("AI 已提炼核心亮点并生成 3 道关键引导问题");
          return;
        }
      }
      const fb = buildFallbackDiscoveryQuestions(scenario);
      setSuggestedTitle(topic.trim() || fb.suggestedTitle);
      setDetectedHighlights(fb.detectedHighlights);
      setDiscoveryQuestions(fb.questions);
      triggerToast(
        hasAiAccess
          ? "已使用智能引导题库帮您梳理思路"
          : "当前为本地离线引导模式（配置或登录评委账号可开启深度 AI 追问）"
      );
    } catch {
      const fb = buildFallbackDiscoveryQuestions(scenario);
      setSuggestedTitle(topic.trim() || fb.suggestedTitle);
      setDetectedHighlights(fb.detectedHighlights);
      setDiscoveryQuestions(fb.questions);
    } finally {
      setDiscoverLoading(false);
    }
  };

  // Document-Driven Sync Helpers: auto-register uploaded docs into global RAG knowledge base
  const syncParsedDocToRag = (doc: ParsedSourceDocument | null) => {
    if (!doc || doc.pages.length === 0 || syncedRagDocIdsRef.current.has(doc.id)) return;
    syncedRagDocIdsRef.current.add(doc.id);
    addRagDoc(
      buildRagDocumentFromPages({
        id: doc.id,
        title: doc.fileName,
        sourceFormat: doc.format,
        pages: doc.pages,
        sourceOrigin: "user_upload",
      })
    );
  };

  const handleSetPrimaryDoc = (doc: ParsedSourceDocument | null) => {
    setPrimaryDoc(doc);
    syncParsedDocToRag(doc);
  };

  const handleSetRubricDoc = (doc: ParsedSourceDocument | null) => {
    setRubricDoc(doc);
    syncParsedDocToRag(doc);
  };

  const handleSetDeconstruction = (res: DocumentDeconstructionResult | null) => {
    const isFresh = deconstruction === null && res !== null;
    setDeconstruction(res);
    if (isFresh && res) {
      setTopic(res.suggestedTitle);
      setDeckTitle(res.suggestedTitle);
      setAudience(res.recommendedAudience || audience);
      if (res.recommendedDurationMinutes >= 3) {
        setDurationMinutes(res.recommendedDurationMinutes);
      }
      if (res.recommendedPages >= 10 && res.recommendedPages <= 24) {
        setPageCount(res.recommendedPages);
      }
      if (GUIDED_SCENARIOS.some((s) => s.id === res.recommendedScenarioId)) {
        setScenarioId(res.recommendedScenarioId);
      }
      if (ALL_STYLES.includes(res.recommendedStyle as DeckVisualStyle)) {
        setVisualStyle(res.recommendedStyle as DeckVisualStyle);
      }
      if (ALL_THEMES.includes(res.recommendedTheme as PptThemeId)) {
        setThemeId(res.recommendedTheme as PptThemeId);
      }
      setStep(2);
    }
  };

  const handleExtractedDocImages = (imgs: ExtractedDocImage[]) => {
    if (!imgs.length) return;
    setUploads((prev) => {
      const existingIds = new Set(prev.map((u) => u.id));
      const added: UploadedScreenshot[] = imgs
        .filter((img) => !existingIds.has(img.id))
        .map((img) => ({
          id: img.id,
          fileName: img.fileName,
          dataUrl: img.dataUrl,
          caption: img.caption,
        }));
      return [...added, ...prev].slice(0, 8);
    });
  };

  const activeRequirements = useMemo(() => {
    if (entryMode !== "document" || !deconstruction) return [];
    return deconstruction.detectedRequirements.filter((r) => r.enabled);
  }, [entryMode, deconstruction]);

  const documentSourceDigest = useMemo(() => {
    if (entryMode !== "document" || !primaryDoc) return "";
    const parts: string[] = [];
    parts.push(`【主源文档】${primaryDoc.fileName}（${primaryDoc.format}，共 ${primaryDoc.pageOrSectionCount} 节，${primaryDoc.charCount} 字）`);
    if (rubricDoc) {
      parts.push(`【评审/格式要求文档】${rubricDoc.fileName}（${rubricDoc.format}，${rubricDoc.charCount} 字）`);
    }
    if (deconstruction) {
      parts.push(`【文档核心摘要】${deconstruction.executiveSummary}`);
      const secLines = deconstruction.extractedSections.map((s) => {
        const tag = s.emphasis === "detail" ? "重点详讲(多配页)" : s.emphasis === "skip" ? "用户指定略过(不展开)" : "标准保留";
        return `- [${tag}] ${s.heading}（${s.pageOrSectionRef || primaryDoc.fileName}）：${s.summary}`;
      });
      if (secLines.length > 0) parts.push(`【章节篇幅指令】\n${secLines.join("\n")}`);

      const pinnedMetrics = deconstruction.extractedMetrics.filter((m) => m.pinToChart);
      const otherMetrics = deconstruction.extractedMetrics.filter((m) => !m.pinToChart);
      if (pinnedMetrics.length > 0) {
        parts.push(
          `【用户指定图表化展示的原文真实数据（严禁篡改）】\n${pinnedMetrics
            .map((m) => `- ${m.label}: ${m.value}（${m.context || "原文数据"}）`)
            .join("\n")}`
        );
      }
      if (otherMetrics.length > 0) {
        parts.push(
          `【其余原文指标】\n${otherMetrics
            .map((m) => `- ${m.label}: ${m.value}`)
            .join("\n")}`
        );
      }
    }

    // Balanced primary document excerpt (head + middle + tail) up to 6200 chars
    const raw = primaryDoc.text.trim();
    const excerpt =
      raw.length <= 6200
        ? raw
        : [
            raw.slice(0, 2600),
            "……[中段摘录]……",
            raw.slice(Math.floor(raw.length * 0.42), Math.floor(raw.length * 0.42) + 2000),
            "……[末尾结论摘录]……",
            raw.slice(-1600),
          ].join("\n");
    parts.push(`【主源文档原文节选】\n${excerpt}`);

    if (rubricDoc?.text.trim()) {
      parts.push(`【评审/格式要求原文节选】\n${rubricDoc.text.trim().slice(0, 2000)}`);
    }

    return parts.join("\n\n");
  }, [entryMode, primaryDoc, rubricDoc, deconstruction]);

  // Combined user context for Steps 3 & 4
  const combinedBrief = useMemo(() => {
    if (entryMode === "document" && deconstruction) {
      const qaLines = deconstruction.interviewQuestions
        .map((q) => {
          const ans = (docAnswers[q.id] || "").trim();
          return ans ? `问：${q.question}\n答：${ans}` : "";
        })
        .filter(Boolean)
        .join("\n");
      const reqLines = activeRequirements
        .map((r) => `- [${r.id}] ${r.requirement}${r.weightOrHint ? `（${r.weightOrHint}）` : ""}`)
        .join("\n");
      return [
        reqLines ? `【用户确认必须覆盖的文件要求清单】\n${reqLines}` : "",
        qaLines ? `【针对本文件的深度访谈与偏好回答】\n${qaLines}` : "",
        extraCustomRequest.trim() ? `【用户额外补充定制要求】\n${extraCustomRequest.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    const qaLines = discoveryQuestions
      .map((q) => {
        const ans = (answers[q.id] || "").trim();
        return ans ? `问：${q.question}\n答：${ans}` : "";
      })
      .filter(Boolean)
      .join("\n");
    return [
      rawMaterial.trim() ? `【用户项目/报告素材】\n${rawMaterial.trim()}` : "",
      qaLines ? `【引导追问补充】\n${qaLines}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }, [
    entryMode,
    deconstruction,
    docAnswers,
    activeRequirements,
    extraCustomRequest,
    rawMaterial,
    discoveryQuestions,
    answers,
  ]);

  // Live requirement coverage checker across current outline
  const requirementCoverage: DeckRequirementCheckItem[] = useMemo(() => {
    if (activeRequirements.length === 0) return [];
    return activeRequirements.map((req) => {
      const keywords = Array.from(
        new Set(
          (req.requirement.match(/[\u4e00-\u9fa5]{2,5}|[A-Za-z0-9]{2,}/g) || []).filter(
            (w) => !["必须", "要求", "说明", "介绍", "展示", "内容", "核心", "相关", "具体"].includes(w)
          )
        )
      );
      const coveredSlideNumbers: number[] = [];
      outline.forEach((item, idx) => {
        const explicitHit = Array.isArray(item.satisfiesRequirementIds)
          ? item.satisfiesRequirementIds.includes(req.id)
          : false;
        let semanticHit = false;
        if (!explicitHit && keywords.length > 0) {
          const hay = `${item.chapter} ${item.title} ${item.goal} ${item.sourceRef || ""}`;
          const matched = keywords.filter((kw) => hay.includes(kw));
          semanticHit = matched.length >= Math.min(2, keywords.length);
        }
        if (explicitHit || semanticHit) {
          coveredSlideNumbers.push(idx + 1);
        }
      });
      return {
        id: req.id,
        requirement: req.requirement,
        weightOrHint: req.weightOrHint,
        sourceRef: req.sourceRef,
        coveredByPages: coveredSlideNumbers,
        status: coveredSlideNumbers.length > 0 ? ("covered" as const) : ("missing" as const),
      };
    });
  }, [activeRequirements, outline]);

  const handleAddSlideForRequirement = (req: DeckRequirementCheckItem) => {
    if (outline.length >= 24) {
      triggerToast("当前已达 24 页上限，请先删除或合并一页后再补充");
      return;
    }
    const nextAsset = PPT_VISUAL_ASSETS[outline.length % PPT_VISUAL_ASSETS.length];
    setOutline((prev) => {
      const insertIdx = Math.max(1, prev.length - 1);
      const newSlide: PlannedOutlineItem = {
        id: `plan-req-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        index: insertIdx + 1,
        chapter: "专项覆盖要求",
        title: req.requirement.replace(/[。；，]+$/, "").slice(0, 22),
        layout: "split-visual",
        goal: `专项逐项回应文档要求：${req.requirement}${req.weightOrHint ? `（${req.weightOrHint}）` : ""}`,
        visualKind: "stock",
        assetId: nextAsset.id,
        sourceRef: req.sourceRef || primaryDoc?.fileName,
        satisfiesRequirementIds: [req.id],
      };
      return [...prev.slice(0, insertIdx), newSlide, ...prev.slice(insertIdx)];
    });
    triggerToast(`已在结尾前自动增补 1 页，专项覆盖要求「${req.requirement.slice(0, 16)}…」`);
  };

  // Step 2 -> Step 3: Plan Strict N-Page Outline with Visual Assignment
  const handlePlanOutline = async () => {
    setStep(3);
    setOutlineLoading(true);
    const effectiveTopic =
      (entryMode === "document" ? deconstruction?.suggestedTitle : "") ||
      topic.trim() ||
      suggestedTitle.trim() ||
      scenario.sampleTopic;
    if (!topic.trim()) setTopic(effectiveTopic);

    const buildDocAwareFallback = (): PlannedOutlineItem[] => {
      const base = buildFallbackOutline({
        topic: effectiveTopic,
        pageCount,
        scenario,
        uploads,
      });
      if (entryMode !== "document" || !deconstruction) return base;
      const keptSections = deconstruction.extractedSections.filter((s) => s.emphasis !== "skip");
      return base.map((item, idx) => {
        if (idx === 0) {
          return {
            ...item,
            title: effectiveTopic,
            sourceRef: primaryDoc?.fileName,
          };
        }
        if (idx === base.length - 1) {
          return {
            ...item,
            sourceRef: primaryDoc?.fileName,
          };
        }
        const sec = keptSections[(idx - 1) % Math.max(1, keptSections.length)];
        const req = activeRequirements[(idx - 1) % Math.max(1, activeRequirements.length)];
        return {
          ...item,
          chapter: sec ? sec.heading.slice(0, 14) : item.chapter,
          title: sec && idx <= keptSections.length ? sec.heading.slice(0, 22) : item.title,
          goal: sec ? `${sec.summary}（${item.goal}）` : item.goal,
          sourceRef: sec?.pageOrSectionRef || primaryDoc?.fileName,
          satisfiesRequirementIds: req ? [req.id] : undefined,
        };
      });
    };

    try {
      if (hasAiAccess) {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "ppt_plan_outline",
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
            allowServerFallback: true,
            category: scenario.category,
            audience,
            durationMinutes,
            slideCount: pageCount,
            topic: effectiveTopic,
            instruction: combinedBrief,
            resumeSummary,
            userAssets: uploads.map((u) => ({ id: u.id, caption: u.caption })),
            detectedRequirements: activeRequirements.map((r) => ({
              id: r.id,
              requirement: r.requirement,
              weightOrHint: r.weightOrHint,
            })),
            documentSourceDigest: documentSourceDigest || undefined,
          }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data?.outline) && data.outline.length >= 6) {
          const validLayoutSet = new Set<string>(ALL_LAYOUTS);
          const fallbackPool = buildDocAwareFallback();
          const rawList = data.outline as Partial<PlannedOutlineItem>[];
          const normalized: PlannedOutlineItem[] = [];
          for (let i = 0; i < pageCount; i++) {
            const raw = rawList[i];
            const fb = fallbackPool[Math.min(i, fallbackPool.length - 1)];
            const resolvedLayout: SlideLayoutType =
              i === 0
                ? "cover"
                : i === pageCount - 1
                ? "quote-closing"
                : raw?.layout && validLayoutSet.has(raw.layout)
                ? (raw.layout as SlideLayoutType)
                : fb.layout;
            normalized.push({
              id: `plan-${Date.now()}-${i}`,
              index: i + 1,
              chapter: raw?.chapter || fb.chapter,
              title: raw?.title || fb.title,
              layout: resolvedLayout,
              goal: raw?.goal || fb.goal,
              visualKind:
                raw?.visualKind === "upload" ||
                raw?.visualKind === "stock" ||
                raw?.visualKind === "diagram" ||
                raw?.visualKind === "none"
                  ? raw.visualKind
                  : fb.visualKind,
              assetId:
                raw?.assetId && PPT_ASSET_BY_ID[raw.assetId]
                  ? raw.assetId
                  : fb.assetId,
              diagramType: raw?.diagramType || fb.diagramType,
              userAssetId:
                raw?.userAssetId && uploads.some((u) => u.id === raw.userAssetId)
                  ? raw.userAssetId
                  : fb.userAssetId,
              chartType: raw?.chartType || fb.chartType,
              sourceRef:
                typeof raw?.sourceRef === "string" && raw.sourceRef.trim()
                  ? raw.sourceRef.trim()
                  : fb.sourceRef,
              satisfiesRequirementIds: Array.isArray(raw?.satisfiesRequirementIds)
                ? raw.satisfiesRequirementIds.filter((x): x is string => typeof x === "string")
                : fb.satisfiesRequirementIds,
            });
          }
          setDeckTitle(data.deckTitle || effectiveTopic);
          setNarrativeArc(
            data.narrativeArc || `围绕「${effectiveTopic}」构建从痛点洞察到实测落地的完整论证闭环`
          );
          setOutline(normalized);
          triggerToast(
            entryMode === "document"
              ? `AI 已结合文档拆解与您的回答，策划 ${normalized.length} 页可溯源图文大纲`
              : `AI 已为您量身策划恰好 ${normalized.length} 页分章与配图大纲`
          );
          return;
        }
      }

      const fbOutline = buildDocAwareFallback();
      setDeckTitle(effectiveTopic);
      setNarrativeArc(`面向「${audience}」的 ${fbOutline.length} 页四段式高分叙事闭环`);
      setOutline(fbOutline);
      triggerToast(`已生成 ${fbOutline.length} 页多版式图文大纲，可自由增删或调整每页配图`);
    } catch {
      const fbOutline = buildDocAwareFallback();
      setDeckTitle(effectiveTopic);
      setOutline(fbOutline);
    } finally {
      setOutlineLoading(false);
    }
  };

  // Step 4 Action: Sequential Batched Deep Generation (4 slides/batch, full narrative context!)
  const handleRunBatchedGeneration = async () => {
    if (outline.length === 0) return;
    setGenerating(true);
    setGeneratedSlides([]);
    const controller = new AbortController();
    abortRef.current = controller;

    const uploadsMap = new Map(uploads.map((u) => [u.id, u]));
    const effectiveTitle = deckTitle.trim() || topic.trim() || scenario.sampleTopic;
    const deckOutlineSummary = outline
      .map((o, i) => `P${i + 1} [${o.chapter} | ${o.layout}] ${o.title}：${o.goal}`)
      .join("\n");

    const validLayoutSet = new Set<string>(ALL_LAYOUTS);
    const allGenerated: PptSlideItem[] = [];
    const BATCH_SIZE = 4;

    try {
      for (let start = 0; start < outline.length; start += BATCH_SIZE) {
        if (controller.signal.aborted) break;
        const batch = outline.slice(start, start + BATCH_SIZE);
        const endNum = start + batch.length;
        setProgressText(
          `正在深度撰写第 ${start + 1}~${endNum} 页（共 ${outline.length} 页）：${batch[0].chapter}…`
        );

        let batchResults: PptSlideItem[] = [];

        if (hasAiAccess) {
          try {
            const prevSummary = allGenerated
              .map((s, i) => `P${i + 1}: ${s.title}（指标：${s.metrics.map((m) => m.value).join("/")}）`)
              .join("\n");

            const res = await fetch("/api/ai", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: controller.signal,
              body: JSON.stringify({
                task: "ppt_generate_batch",
                apiKey: aiConfig.apiKey,
                baseUrl: aiConfig.baseUrl,
                model: aiConfig.model,
                allowServerFallback: true,
                category: scenario.category,
                audience,
                topic: effectiveTitle,
                instruction: combinedBrief,
                resumeSummary,
                deckOutlineSummary,
                previousSlidesSummary: prevSummary,
                documentSourceDigest: documentSourceDigest || undefined,
                userAssets: uploads.map((u) => ({ id: u.id, caption: u.caption })),
                batchSlides: batch.map((b, idx) => ({
                  index: start + idx + 1,
                  chapter: b.chapter,
                  title: b.title,
                  layout: b.layout,
                  goal: b.goal,
                  visualKind: b.visualKind,
                  assetId: b.assetId,
                  diagramType: b.diagramType,
                  userAssetId: b.userAssetId,
                  chartType: b.chartType,
                  sourceRef: b.sourceRef,
                  satisfiesRequirementIds: b.satisfiesRequirementIds,
                })),
              }),
            });
            const data = await res.json();
            if (res.ok && Array.isArray(data?.slides) && data.slides.length > 0) {
              batchResults = batch.map((planItem, idx) => {
                const raw = (data.slides[idx] || {}) as Partial<PptSlideItem> & {
                  userAssetId?: string;
                };
                const fb = buildFallbackSlideFromPlan(planItem, effectiveTitle, uploadsMap);
                const resolvedLayout: SlideLayoutType =
                  raw.layout && validLayoutSet.has(raw.layout)
                    ? (raw.layout as SlideLayoutType)
                    : planItem.layout;

                // Resolve visual strictly honoring user screenshot if assigned
                const chosenUploadId =
                  raw.userAssetId ||
                  (raw.visual?.assetId && uploadsMap.has(raw.visual.assetId)
                    ? raw.visual.assetId
                    : undefined) ||
                  planItem.userAssetId;
                const uploaded = chosenUploadId ? uploadsMap.get(chosenUploadId) : undefined;

                const resolvedVisual = uploaded
                  ? {
                      kind: "upload" as const,
                      imageUrl: uploaded.dataUrl,
                      caption: raw.visual?.caption || uploaded.caption || planItem.title,
                      position:
                        resolvedLayout === "hero-image"
                          ? ("background" as const)
                          : raw.visual?.position || ("right" as const),
                      gallery: raw.visual?.gallery,
                    }
                  : raw.visual && raw.visual.kind !== "upload"
                  ? {
                      ...raw.visual,
                      assetId:
                        raw.visual.assetId && PPT_ASSET_BY_ID[raw.visual.assetId]
                          ? raw.visual.assetId
                          : planItem.assetId,
                    }
                  : fb.visual;

                return sanitizePptSlide({
                  ...fb,
                  id: `ai-guided-${Date.now()}-${start + idx}`,
                  layout: resolvedLayout,
                  eyebrow: raw.eyebrow || fb.eyebrow,
                  title: raw.title || fb.title,
                  subtitle: raw.subtitle || fb.subtitle,
                  bullets:
                    Array.isArray(raw.bullets) && raw.bullets.length > 0
                      ? raw.bullets
                      : fb.bullets,
                  metrics:
                    Array.isArray(raw.metrics) && raw.metrics.length > 0
                      ? raw.metrics
                      : fb.metrics,
                  chartType: raw.chartType || planItem.chartType || fb.chartType,
                  chartData:
                    Array.isArray(raw.chartData) && raw.chartData.length > 0
                      ? raw.chartData
                      : fb.chartData,
                  tableRows:
                    Array.isArray(raw.tableRows) && raw.tableRows.length > 0
                      ? raw.tableRows
                      : fb.tableRows,
                  timelineSteps:
                    Array.isArray(raw.timelineSteps) && raw.timelineSteps.length > 0
                      ? raw.timelineSteps
                      : fb.timelineSteps,
                  archNodes:
                    Array.isArray(raw.archNodes) && raw.archNodes.length > 0
                      ? raw.archNodes
                      : fb.archNodes,
                  quadrant: raw.quadrant?.points?.length ? raw.quadrant : fb.quadrant,
                  visual: resolvedVisual,
                  quoteAuthor: raw.quoteAuthor || fb.quoteAuthor,
                  speakerScript: raw.speakerScript || fb.speakerScript,
                  budgetSeconds: Number(raw.budgetSeconds) || fb.budgetSeconds,
                  sourceCitation:
                    (typeof raw.sourceCitation === "string" && raw.sourceCitation.trim()) ||
                    planItem.sourceRef ||
                    (entryMode === "document" ? primaryDoc?.fileName : undefined),
                });
              });
            }
          } catch (err) {
            if (err instanceof Error && err.name === "AbortError") break;
          }
        }

        if (batchResults.length === 0) {
          batchResults = batch.map((b) =>
            buildFallbackSlideFromPlan(b, effectiveTitle, uploadsMap)
          );
        }

        allGenerated.push(...batchResults);
        setGeneratedSlides([...allGenerated]);
      }

      if (allGenerated.length > 0) {
        const sourceDocNames =
          entryMode === "document"
            ? [primaryDoc?.fileName, rubricDoc?.fileName].filter(
                (n): n is string => Boolean(n)
              )
            : undefined;
        const finalDeck: PptDeckTemplate = sanitizePptDeck({
          id: `deck-guided-${Date.now()}`,
          category: scenario.category,
          name: effectiveTitle,
          description: narrativeArc || `${scenario.label} · ${allGenerated.length} 页引导式图文成片`,
          visualStyle,
          theme: themeId,
          slides: allGenerated,
          sourceDocNames: sourceDocNames && sourceDocNames.length > 0 ? sourceDocNames : undefined,
          requirementChecklist:
            requirementCoverage.length > 0 ? requirementCoverage : undefined,
        });
        onDeckGenerated(finalDeck);
        triggerToast(
          `已完成 ${allGenerated.length} 页图文混排 PPT 深度生成（含逐页讲稿与配图）并自动载入画布！`
        );
      }
    } finally {
      setGenerating(false);
      setProgressText("");
      abortRef.current = null;
    }
  };

  const previewSampleSlide: PptSlideItem = useMemo(
    () => ({
      id: "wizard-style-preview",
      layout: "split-visual",
      eyebrow: `${scenario.category} · 预览`,
      title: (deckTitle || topic || scenario.sampleTopic).slice(0, 20),
      subtitle: "图文混排 + 结论先行 + 量化锚点实时预览",
      bullets: [
        "多维架构与核心创新一目了然",
        "自动匹配高清主题配图与矢量信息图",
        "支持原地改字、单页换图与原生 .pptx 导出",
      ],
      metrics: [
        { value: `${outline.length || pageCount} 页`, label: "完整叙事闭环" },
        { value: "18 版式", label: "图文混排不单调" },
      ],
      visual: uploads[0]
        ? { kind: "upload", imageUrl: uploads[0].dataUrl, caption: uploads[0].caption, position: "right" }
        : { kind: "stock", assetId: "ai-neural-core", caption: "智能视觉预览", position: "right" },
      budgetSeconds: 40,
    }),
    [scenario, deckTitle, topic, outline.length, pageCount, uploads]
  );

  const stepsMeta =
    entryMode === "document"
      ? [
          { num: 1 as const, label: "上传文档拆解", sub: "PDF/Word/PPT + 要求" },
          { num: 2 as const, label: "核对拆解与反问", sub: "勾重点 + 答 4 题" },
          { num: 3 as const, label: "溯源大纲核对", sub: "要求覆盖率自检" },
          { num: 4 as const, label: "选风格分批生成", sub: "每批 4 页实时预览" },
        ]
      : [
          { num: 1 as const, label: "选场景与时长", sub: "定基调与页数" },
          { num: 2 as const, label: "素材与 AI 追问", sub: "挖亮点 + 传截图" },
          { num: 3 as const, label: "定制大纲与配图", sub: "10~24 页全掌控" },
          { num: 4 as const, label: "选风格分批精雕", sub: "每批 4 页实时预览" },
        ];

  return (
    <div className="space-y-5">
      {/* Dual-Entry Creation Mode Switcher */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={generating}
          onClick={() => {
            setEntryMode("document");
            if (step > 2 && outline.length === 0) setStep(1);
            else if (step <= 2) setStep(deconstruction ? 2 : 1);
          }}
          className={cn(
            "group rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:opacity-50",
            entryMode === "document"
              ? "border-[#e8d5ce]/75 bg-gradient-to-br from-[#e8d5ce]/18 via-sky-500/10 to-transparent shadow-[0_12px_32px_rgba(0,0,0,0.32)]"
              : "border-white/10 bg-[#11131d]/80 hover:border-white/25"
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                  entryMode === "document"
                    ? "bg-[#e8d5ce] text-black border-[#e8d5ce]"
                    : "bg-white/[0.05] text-white/80 border-white/12"
                )}
              >
                <FileUp className="w-4.5 h-4.5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-white">上传文档深度拆解创作</span>
                  <Badge variant="sky" className="text-[10px]">
                    先拆解 · 再反问 · 溯源生成
                  </Badge>
                </div>
                <p className="text-[11.5px] text-fg-muted mt-0.5 leading-relaxed">
                  上传论文 / 项目报告 / 旧 PPT（PDF·Word·PPT·MD）及可选评审要求文件，AI 先 X 光拆解章节、数据与要求，向你反问偏好后再按要求全覆盖生成
                </p>
              </div>
            </div>
            {entryMode === "document" && (
              <CheckCircle2 className="w-4.5 h-4.5 text-[#e8d5ce] shrink-0 mt-0.5" />
            )}
          </div>
        </button>

        <button
          type="button"
          disabled={generating}
          onClick={() => {
            setEntryMode("scratch");
            if (step > 2 && outline.length === 0) setStep(1);
          }}
          className={cn(
            "group rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:opacity-50",
            entryMode === "scratch"
              ? "border-[#e8d5ce]/75 bg-gradient-to-br from-[#e8d5ce]/18 via-violet-500/10 to-transparent shadow-[0_12px_32px_rgba(0,0,0,0.32)]"
              : "border-white/10 bg-[#11131d]/80 hover:border-white/25"
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                  entryMode === "scratch"
                    ? "bg-[#e8d5ce] text-black border-[#e8d5ce]"
                    : "bg-white/[0.05] text-white/80 border-white/12"
                )}
              >
                <Lightbulb className="w-4.5 h-4.5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-white">从零引导构思</span>
                  <Badge variant="default" className="text-[10px]">
                    6 大场景 · 一步步问清楚
                  </Badge>
                </div>
                <p className="text-[11.5px] text-fg-muted mt-0.5 leading-relaxed">
                  手头还没有现成文档也没关系：选定答辩/求职/路演场景，一键导入主简历或粘贴零散想法，AI 逐步引导你理清结构并生成 10~24 页图文 PPT
                </p>
              </div>
            </div>
            {entryMode === "scratch" && (
              <CheckCircle2 className="w-4.5 h-4.5 text-[#e8d5ce] shrink-0 mt-0.5" />
            )}
          </div>
        </button>
      </div>

      {/* Top 4-Step Progress Stepper */}
      <Card className="p-4 sm:p-5 border border-white/12 bg-[#11131d]/90">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
            {stepsMeta.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={
                    generating ||
                    (entryMode === "document" && s.num === 2 && !deconstruction) ||
                    (s.num === 3 && outline.length === 0 && step < 3) ||
                    (s.num === 4 && outline.length === 0)
                  }
                  onClick={() => setStep(s.num)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                    active
                      ? "border-[#e8d5ce]/65 bg-[#e8d5ce]/14 shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
                      : done
                      ? "border-emerald-400/35 bg-emerald-500/10"
                      : "border-white/10 bg-white/[0.025] hover:border-white/25"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      active
                        ? "bg-[#e8d5ce] text-black"
                        : done
                        ? "bg-emerald-400 text-black"
                        : "bg-white/10 text-white/75"
                    )}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{s.label}</div>
                    <div className="text-[10.5px] text-fg-muted truncate">{s.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
          {!hasAiAccess && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAiConfigOpen(true)}
              className="shrink-0 border-amber-300/35 text-amber-200"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>接入大模型解锁深度生成</span>
            </Button>
          )}
        </div>
      </Card>

      {/* ==================== DOCUMENT-DRIVEN MODE: STEPS 1 & 2 ==================== */}
      {entryMode === "document" && (step === 1 || step === 2) && (
        <PptDocDeconstructPanel
          hasAiAccess={hasAiAccess}
          aiConfig={aiConfig}
          resumeSummary={resumeSummary}
          primaryDoc={primaryDoc}
          rubricDoc={rubricDoc}
          deconstruction={deconstruction}
          docAnswers={docAnswers}
          extraCustomRequest={extraCustomRequest}
          pageCount={pageCount}
          audience={audience}
          onSetPrimaryDoc={handleSetPrimaryDoc}
          onSetRubricDoc={handleSetRubricDoc}
          onSetDeconstruction={handleSetDeconstruction}
          onUpdateDocAnswers={setDocAnswers}
          onSetExtraCustomRequest={setExtraCustomRequest}
          onSetPageCount={setPageCount}
          onSetAudience={setAudience}
          onExtractedImages={handleExtractedDocImages}
          onProceedToOutline={() => void handlePlanOutline()}
          onToast={triggerToast}
        />
      )}

      {/* ==================== SCRATCH MODE STEP 1: SCENARIO / AUDIENCE / DURATION ==================== */}
      {entryMode === "scratch" && step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            <Card className="p-5 sm:p-6 space-y-4 border border-white/12 bg-[#11131d]/90">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#e8d5ce]" />
                  <span>第一步：先告诉我，这份 PPT 你准备拿去做什么？</span>
                </h2>
                <p className="text-xs text-fg-muted mt-1">
                  不知道想要什么结构完全没关系，选好场景后系统会自动匹配对应的高分答辩逻辑、推荐页数与视觉骨架。
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {GUIDED_SCENARIOS.map((sc) => {
                  const selected = sc.id === scenarioId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleSelectScenario(sc)}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-all cursor-pointer space-y-2",
                        selected
                          ? "border-[#e8d5ce] bg-[#e8d5ce]/14 shadow-[0_10px_28px_rgba(0,0,0,0.3)]"
                          : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.05]"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{sc.label}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#e8d5ce] shrink-0" />}
                      </div>
                      <p className="text-[11.5px] text-fg-muted leading-relaxed">
                        {sc.subtitle}
                      </p>
                      <div className="flex items-center gap-1.5 pt-1 text-[10.5px] font-mono text-[#e8d5ce]/90">
                        <span>{sc.defaultDuration} 分钟</span>
                        <span>·</span>
                        <span>推荐 {sc.defaultPages} 页</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card className="p-5 sm:p-6 space-y-4 border border-white/12 bg-[#11131d]/90">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#e8d5ce]" />
                  <span>台下主要听众是谁？（决定措辞硬核度与重点篇幅）</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {AUDIENCE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAudience(opt)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs border transition-all cursor-pointer",
                        audience === opt
                          ? "bg-white text-black border-white font-semibold"
                          : "bg-white/[0.04] text-white/80 border-white/12 hover:border-white/30"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>预计汇报时长与目标页数（支持 10~24 页）</span>
                  </div>
                  <Badge variant="default" className="font-mono text-[#e8d5ce] border-[#e8d5ce]/35">
                    已锁死目标：{pageCount} 页
                  </Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DURATION_OPTIONS.map((d) => (
                    <button
                      key={d.minutes}
                      type="button"
                      onClick={() => {
                        setDurationMinutes(d.minutes);
                        setPageCount(d.pages);
                      }}
                      className={cn(
                        "rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                        durationMinutes === d.minutes
                          ? "border-[#e8d5ce] bg-[#e8d5ce]/15"
                          : "border-white/10 bg-white/[0.03] hover:border-white/25"
                      )}
                    >
                      <div className="text-xs font-semibold text-white">{d.label}</div>
                      <div className="text-[10.5px] text-fg-muted mt-0.5">{d.hint}</div>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[11px] font-mono text-fg-muted">10 页</span>
                  <input
                    type="range"
                    min={10}
                    max={24}
                    value={pageCount}
                    onChange={(e) => setPageCount(Number(e.target.value))}
                    className="flex-1 accent-[#e8d5ce]"
                  />
                  <span className="text-[11px] font-mono text-fg-muted">24 页</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Summary Card */}
          <Card className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-4 border border-white/12 bg-[#11131d]/90">
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[#e8d5ce]">当前策划方案快照</div>
              <div className="overflow-hidden rounded-xl border border-white/12">
                <PptSlideCanvas
                  slide={previewSampleSlide}
                  themeId={themeId}
                  visualStyle={visualStyle}
                  slideIndex={0}
                  totalSlides={pageCount}
                  compact
                  deckTitle={scenario.label}
                />
              </div>
              <div className="space-y-2 text-xs text-white/85">
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span className="text-fg-muted">汇报场景</span>
                  <span className="font-semibold">{scenario.label}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span className="text-fg-muted">目标听众</span>
                  <span className="font-semibold">{audience}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span className="text-fg-muted">目标页数</span>
                  <span className="font-mono font-bold text-[#e8d5ce]">{pageCount} 页（分批深写）</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-fg-muted">视觉引擎</span>
                  <span className="text-emerald-300 font-medium">四合一混合配图</span>
                </div>
              </div>
            </div>
            <Button
              size="lg"
              onClick={() => setStep(2)}
              className="w-full rounded-xl font-semibold"
            >
              <span>下一步：导入素材与 AI 挖亮点</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Card>
        </div>
      )}

      {/* ==================== SCRATCH MODE STEP 2: MATERIALS, SCREENSHOTS & AI DISCOVERY ==================== */}
      {entryMode === "scratch" && step === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 cols: Topic + Material + Screenshot Upload */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="p-5 sm:p-6 space-y-4 border border-white/12 bg-[#11131d]/90">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#e8d5ce]" />
                    <span>第二步：丢给我零散素材，剩下的交给 AI 梳理</span>
                  </h2>
                  <p className="text-xs text-fg-muted mt-0.5">
                    可以只写一句话想法，也可以直接粘贴论文摘要、项目介绍或一键导入你的主简历。
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" onClick={handleImportResumeMaterial}>
                    <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>一键导入主简历</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setTopic(scenario.sampleTopic);
                      setRawMaterial(scenario.sampleMaterial);
                      triggerToast("已填入该场景的高分示范素材");
                    }}
                  >
                    <span>填入示范素材</span>
                  </Button>
                </div>
              </div>

              <div>
                <label className="block text-xs text-fg-muted mb-1.5">
                  初步主题 / 项目名称（选填，留空可由 AI 根据素材自动起标题）
                </label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={`例如：${scenario.sampleTopic}`}
                  className="w-full rounded-xl bg-white/[0.06] border border-white/12 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#e8d5ce]/55"
                />
              </div>

              <div>
                <label className="block text-xs text-fg-muted mb-1.5">
                  项目简介 / 核心数据 / 零散大白话想法（越具体，生成的每页内容越硬核）
                </label>
                <textarea
                  value={rawMaterial}
                  onChange={(e) => setRawMaterial(e.target.value)}
                  rows={5}
                  placeholder="随便粘贴你的项目文档段落、技术栈、实验结果或答辩想讲的几句话，AI 会自动帮你提炼结构…"
                  className="w-full rounded-xl bg-white/[0.06] border border-white/12 px-3.5 py-2.5 text-xs leading-relaxed text-white outline-none focus:border-[#e8d5ce]/55 resize-y"
                />
              </div>

              {/* Real Screenshot / Chart Image Uploader */}
              <div className="rounded-2xl border border-dashed border-sky-400/35 bg-sky-500/[0.06] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-sky-200 flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4" />
                      <span>上传真实项目截图 / 实验结果图（选填，最多 8 张）</span>
                    </div>
                    <p className="text-[11px] text-sky-100/70 mt-0.5">
                      上传后 AI 会在规划大纲时自动把你的真实截图放进「产品界面样机页 / 图文分屏 / 多图画廊」，未上传页面自动由 12 张高清原创图库与矢量图补齐。
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={handleUploadScreenshots}
                    className="hidden"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={uploadingImg}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-sky-400/40 text-sky-200 hover:bg-sky-500/20"
                  >
                    {uploadingImg ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    <span>选择截图上传</span>
                  </Button>
                </div>

                {uploads.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    {uploads.map((img) => (
                      <div
                        key={img.id}
                        className="rounded-xl border border-white/12 bg-black/35 overflow-hidden"
                      >
                        <div className="relative aspect-[16/9] bg-black/50">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.dataUrl} alt={img.caption} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setUploads((prev) => prev.filter((u) => u.id !== img.id))
                            }
                            className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/70 text-white/80 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          value={img.caption}
                          onChange={(e) =>
                            setUploads((prev) =>
                              prev.map((u) =>
                                u.id === img.id ? { ...u, caption: e.target.value } : u
                              )
                            )
                          }
                          placeholder="写一句图注方便 AI 归类…"
                          className="w-full bg-transparent px-2.5 py-1.5 text-[11px] text-white outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Right 5 cols: AI Discovery 3-Question Interview */}
          <Card className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4 border border-white/12 bg-[#11131d]/90">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Wand2 className="w-4 h-4 text-[#e8d5ce]" />
                    <span>AI 导演反问 · 3 题补齐盲区</span>
                  </h3>
                  <p className="text-[11px] text-fg-muted mt-0.5">
                    不知道重点讲啥？点一下让 AI 帮你想 3 个关键问题，直接点选标签即可。
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => void handleRunDiscovery()}
                  disabled={discoverLoading}
                  className="shrink-0"
                >
                  {discoverLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{discoveryQuestions.length > 0 ? "重新追问" : "AI 帮我理思路"}</span>
                </Button>
              </div>

              {detectedHighlights.length > 0 && (
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-emerald-200">
                    AI 已识别亮点与建议标题
                  </div>
                  {suggestedTitle && (
                    <button
                      type="button"
                      onClick={() => {
                        setTopic(suggestedTitle);
                        triggerToast("已采纳 AI 建议的主标题");
                      }}
                      className="text-left text-xs font-bold text-white hover:text-[#e8d5ce] cursor-pointer block"
                    >
                      建议标题：「{suggestedTitle}」（点击采纳）
                    </button>
                  )}
                  {detectedHighlights.map((h, i) => (
                    <div key={i} className="text-[11px] text-emerald-100/85">
                      • {h}
                    </div>
                  ))}
                </div>
              )}

              {discoveryQuestions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center space-y-2.5">
                  <Sparkles className="w-7 h-7 text-[#e8d5ce]/70 mx-auto" />
                  <p className="text-xs text-white/80">
                    填好左侧主题或导入简历后，点击右上角「AI 帮我理思路」
                  </p>
                  <p className="text-[11px] text-fg-muted">
                    AI 会针对「{audience}」最在意的得分点反问 3 题，附带快捷选项，点选就能大幅拔高 PPT 深度；也可以直接跳过进入大纲策划。
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto fs-scroll pr-1">
                  {discoveryQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-white/12 bg-white/[0.03] p-3 space-y-2"
                    >
                      <div className="text-xs font-semibold text-white">
                        Q{idx + 1}. {q.question}
                      </div>
                      <div className="text-[10.5px] text-amber-200/80">
                        评委视角：{q.whyItMatters}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {q.quickOptions.map((opt) => {
                          const cur = answers[q.id] || "";
                          const active = cur.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: active
                                    ? cur.replace(opt, "").replace(/[；;\s]+$/g, "").trim()
                                    : cur
                                    ? `${cur}；${opt}`
                                    : opt,
                                }))
                              }
                              className={cn(
                                "rounded-lg px-2 py-1 text-[11px] border transition-colors cursor-pointer",
                                active
                                  ? "bg-[#e8d5ce] text-black border-[#e8d5ce] font-semibold"
                                  : "bg-white/[0.04] text-white/80 border-white/12 hover:border-white/30"
                              )}
                            >
                              {active ? "✓ " : "+ "}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        value={answers[q.id] || ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder={q.placeholder}
                        className="w-full rounded-lg bg-black/35 border border-white/12 px-2.5 py-1.5 text-[11.5px] text-white outline-none focus:border-[#e8d5ce]/50"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4" />
                <span>上一步</span>
              </Button>
              <Button onClick={() => void handlePlanOutline()} className="flex-1 font-semibold">
                <Layers className="w-4 h-4" />
                <span>下一步：AI 定制 {pageCount} 页大纲与配图</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ==================== STEP 3: CUSTOMIZABLE 10~24 PAGE OUTLINE & VISUAL PLAN ==================== */}
      {step === 3 && (
        <Card className="p-5 sm:p-6 space-y-4 border border-white/12 bg-[#11131d]/90">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#e8d5ce]" />
                <span>第三步：确认或微调你的 {outline.length} 页大纲与每页配图</span>
              </h2>
              {narrativeArc && (
                <p className="text-xs text-emerald-200/90 mt-1">
                  黄金叙事主线：{narrativeArc}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={outlineLoading}
                onClick={() => void handlePlanOutline()}
              >
                <RefreshCw className={cn("w-3.5 h-3.5", outlineLoading && "animate-spin")} />
                <span>重新策划大纲</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={outline.length >= 24}
                onClick={() =>
                  setOutline((prev) => [
                    ...prev.slice(0, -1),
                    {
                      id: `plan-add-${Date.now()}`,
                      index: prev.length,
                      chapter: "新增补充页",
                      title: "新增核心亮点与图文佐证",
                      layout: "split-visual",
                      goal: "补充一项关键模块细节或实验对比视图",
                      visualKind: "stock",
                      assetId: PPT_VISUAL_ASSETS[prev.length % PPT_VISUAL_ASSETS.length].id,
                    },
                    prev[prev.length - 1],
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>加一页</span>
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-fg-muted shrink-0">整套 PPT 名称：</span>
            <input
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              className="flex-1 rounded-xl bg-white/[0.06] border border-white/12 px-3 py-1.5 text-sm font-semibold text-white outline-none focus:border-[#e8d5ce]/50"
            />
          </div>

          {/* LIVE DOCUMENT REQUIREMENT COVERAGE CHECKLIST (Document-Driven Mode) */}
          {!outlineLoading && requirementCoverage.length > 0 && (
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-emerald-300" />
                  <span className="text-xs font-bold text-white">
                    文件要求覆盖率实时自检清单
                  </span>
                  <Badge
                    variant={
                      requirementCoverage.every((r) => r.status === "covered")
                        ? "emerald"
                        : "amber"
                    }
                    className="text-[10.5px]"
                  >
                    已覆盖 {requirementCoverage.filter((r) => r.status === "covered").length} /{" "}
                    {requirementCoverage.length} 条要求
                  </Badge>
                </div>
                <span className="text-[11px] text-fg-muted">
                  漏掉的要求可一键补增 1 页，生成后同步写入画布达标体检
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {requirementCoverage.map((req) => {
                  const isCovered = req.status === "covered";
                  return (
                    <div
                      key={req.id}
                      className={cn(
                        "rounded-xl border px-3 py-2 flex items-start justify-between gap-2",
                        isCovered
                          ? "border-emerald-400/25 bg-black/25"
                          : "border-amber-400/35 bg-amber-500/10"
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          {isCovered ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          )}
                          <span className="text-[11.5px] font-medium text-white leading-snug">
                            {req.requirement}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pl-5 text-[10px]">
                          {req.weightOrHint && (
                            <span className="rounded bg-white/10 px-1.5 py-0.5 text-white/75">
                              {req.weightOrHint}
                            </span>
                          )}
                          {isCovered ? (
                            <span className="text-emerald-300 font-mono">
                              对应页码：{req.coveredByPages.map((n) => `P${n}`).join("、")}
                            </span>
                          ) : (
                            <span className="text-amber-200">大纲暂未显式覆盖此要求</span>
                          )}
                        </div>
                      </div>
                      {!isCovered && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAddSlideForRequirement(req)}
                          className="h-7 px-2 text-[10.5px] shrink-0 border-amber-300/45 text-amber-100 hover:bg-amber-400/15"
                        >
                          <Plus className="w-3 h-3" />
                          <span>补一页覆盖</span>
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {outlineLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#e8d5ce]" />
              <div className="text-sm font-semibold text-white">
                AI 正在为你量身策划恰好 {pageCount} 页图文大纲与配图方案…
              </div>
              <div className="text-xs text-fg-muted">
                强制确保相邻页版式不重复，图文/可视化页面占比 &ge; 50%，并优先排入你上传的真实截图
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto fs-scroll pr-1">
              {outline.map((item, idx) => {
                const uploadImg = item.userAssetId
                  ? uploads.find((u) => u.id === item.userAssetId)
                  : undefined;
                const stockAsset = item.assetId ? PPT_ASSET_BY_ID[item.assetId] : undefined;
                const diagramMeta = item.diagramType
                  ? PPT_DIAGRAM_CATALOG.find((d) => d.id === item.diagramType)
                  : undefined;
                const isEditingVis = editingVisualItemId === item.id;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                      <div className="md:col-span-5 flex items-center gap-2 min-w-0">
                        <span className="h-6 w-7 rounded-lg bg-[#e8d5ce]/18 text-[#e8d5ce] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[10px] font-mono text-fg-muted">{item.chapter}</div>
                          <input
                            value={item.title}
                            onChange={(e) =>
                              setOutline((prev) =>
                                prev.map((x) =>
                                  x.id === item.id ? { ...x, title: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-lg bg-black/30 border border-white/10 px-2.5 py-1 text-xs font-semibold text-white outline-none focus:border-[#e8d5ce]/50"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-3 flex items-center gap-1.5">
                        <select
                          value={item.layout}
                          onChange={(e) =>
                            setOutline((prev) =>
                              prev.map((x) =>
                                x.id === item.id
                                  ? { ...x, layout: e.target.value as SlideLayoutType }
                                  : x
                              )
                            )
                          }
                          className="w-full rounded-lg bg-[#161926] border border-white/15 px-2 py-1.5 text-[11px] text-white outline-none"
                        >
                          {ALL_LAYOUTS.map((l) => (
                            <option key={l} value={l}>
                              {PPT_LAYOUT_LABELS[l]}
                            </option>
                          ))}
                        </select>
                        {item.layout === "chart-advanced" && (
                          <select
                            value={item.chartType || "line"}
                            onChange={(e) =>
                              setOutline((prev) =>
                                prev.map((x) =>
                                  x.id === item.id
                                    ? { ...x, chartType: e.target.value as SlideChartType }
                                    : x
                                )
                              )
                            }
                            className="rounded-lg bg-[#161926] border border-sky-400/35 px-1.5 py-1.5 text-[11px] text-sky-200 outline-none shrink-0"
                          >
                            <option value="line">折线</option>
                            <option value="radar">雷达</option>
                            <option value="donut">环形</option>
                            <option value="bar">柱状</option>
                          </select>
                        )}
                      </div>

                      <div className="md:col-span-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingVisualItemId(isEditingVis ? null : item.id)
                          }
                          className="flex-1 flex items-center gap-2 rounded-lg border border-white/12 bg-black/25 hover:border-[#e8d5ce]/45 px-2 py-1 text-[11px] text-white/85 cursor-pointer truncate"
                        >
                          {(uploadImg || stockAsset) && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={uploadImg?.dataUrl || stockAsset?.src}
                              alt=""
                              className="w-7 h-4 rounded object-cover shrink-0"
                            />
                          )}
                          <span className="truncate">
                            {uploadImg
                              ? `自传：${uploadImg.caption}`
                              : stockAsset
                              ? `图库：${stockAsset.title}`
                              : diagramMeta
                              ? `矢量：${diagramMeta.label}`
                              : "纯结构/图表"}
                          </span>
                        </button>
                      </div>

                      <div className="md:col-span-1 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setOutline((prev) => {
                              const next = [...prev];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              return next;
                            })
                          }
                          className="p-1 text-fg-muted hover:text-white disabled:opacity-30 cursor-pointer"
                          title="上移"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === outline.length - 1}
                          onClick={() =>
                            setOutline((prev) => {
                              const next = [...prev];
                              [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                              return next;
                            })
                          }
                          className="p-1 text-fg-muted hover:text-white disabled:opacity-30 cursor-pointer"
                          title="下移"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={outline.length <= 6}
                          onClick={() =>
                            setOutline((prev) => prev.filter((x) => x.id !== item.id))
                          }
                          className="p-1 text-fg-muted hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                          title="删除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      value={item.goal}
                      onChange={(e) =>
                        setOutline((prev) =>
                          prev.map((x) =>
                            x.id === item.id ? { ...x, goal: e.target.value } : x
                          )
                        )
                      }
                      className="w-full bg-transparent text-[11px] text-fg-muted outline-none focus:text-white/90 pl-9"
                      placeholder="本页核心论证目标…"
                    />

                    {(item.sourceRef || (item.satisfiesRequirementIds && item.satisfiesRequirementIds.length > 0)) && (
                      <div className="flex flex-wrap items-center gap-1.5 pl-9">
                        {item.sourceRef && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-200">
                            <BookOpen className="w-2.5 h-2.5" />
                            <span>原文依据：{item.sourceRef}</span>
                          </span>
                        )}
                        {item.satisfiesRequirementIds?.map((rid) => (
                          <span
                            key={rid}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-400/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-200 font-mono"
                          >
                            ✓ 覆盖 {rid}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Inline Visual Picker Drawer for this Outline Row */}
                    {isEditingVis && (
                      <div className="rounded-xl border border-white/12 bg-black/45 p-3 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] text-[#e8d5ce]">
                          <span>为第 {idx + 1} 页指派配图方案</span>
                          <button
                            type="button"
                            onClick={() =>
                              setOutline((prev) =>
                                prev.map((x) =>
                                  x.id === item.id
                                    ? {
                                        ...x,
                                        visualKind: "none",
                                        assetId: undefined,
                                        diagramType: undefined,
                                        userAssetId: undefined,
                                      }
                                    : x
                                )
                              )
                            }
                            className="text-fg-muted hover:text-white cursor-pointer"
                          >
                            设为无配图
                          </button>
                        </div>
                        {uploads.length > 0 && (
                          <div className="space-y-1">
                            <div className="text-[10.5px] text-sky-300">你上传的真实截图：</div>
                            <div className="flex flex-wrap gap-2">
                              {uploads.map((u) => (
                                <button
                                  key={u.id}
                                  type="button"
                                  onClick={() => {
                                    setOutline((prev) =>
                                      prev.map((x) =>
                                        x.id === item.id
                                          ? {
                                              ...x,
                                              visualKind: "upload",
                                              userAssetId: u.id,
                                              assetId: undefined,
                                              diagramType: undefined,
                                            }
                                          : x
                                      )
                                    );
                                    setEditingVisualItemId(null);
                                  }}
                                  className="flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/10 px-2 py-1 text-[11px] text-white cursor-pointer"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={u.dataUrl} alt="" className="w-8 h-5 rounded object-cover" />
                                  <span>{u.caption}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="space-y-1">
                          <div className="text-[10.5px] text-fg-muted">内置 12 张原创高清图库：</div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {PPT_VISUAL_ASSETS.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => {
                                  setOutline((prev) =>
                                    prev.map((x) =>
                                      x.id === item.id
                                        ? {
                                            ...x,
                                            visualKind: "stock",
                                            assetId: a.id,
                                            userAssetId: undefined,
                                            diagramType: undefined,
                                          }
                                        : x
                                    )
                                  );
                                  setEditingVisualItemId(null);
                                }}
                                className={cn(
                                  "rounded-lg overflow-hidden border text-left cursor-pointer",
                                  item.assetId === a.id
                                    ? "border-[#e8d5ce]"
                                    : "border-white/10 hover:border-white/35"
                                )}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={a.src} alt={a.title} className="w-full aspect-[16/9] object-cover" />
                                <div className="px-1.5 py-0.5 text-[10px] text-white truncate bg-black/50">
                                  {a.title}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="text-[10.5px] text-fg-muted">主题同色矢量概念信息图：</div>
                          <div className="flex flex-wrap gap-1.5">
                            {PPT_DIAGRAM_CATALOG.map((d) => (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => {
                                  setOutline((prev) =>
                                    prev.map((x) =>
                                      x.id === item.id
                                        ? {
                                            ...x,
                                            visualKind: "diagram",
                                            diagramType: d.id,
                                            assetId: undefined,
                                            userAssetId: undefined,
                                          }
                                        : x
                                    )
                                  );
                                  setEditingVisualItemId(null);
                                }}
                                className="rounded-lg border border-white/15 bg-white/[0.05] hover:border-[#e8d5ce]/50 px-2.5 py-1 text-[11px] text-white cursor-pointer"
                              >
                                {d.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
            <Button variant="outline" onClick={() => setStep(2)}>
              <ArrowLeft className="w-4 h-4" />
              <span>返回修改素材</span>
            </Button>
            <Button
              disabled={outlineLoading || outline.length === 0}
              onClick={() => setStep(4)}
              className="font-semibold"
            >
              <Palette className="w-4 h-4" />
              <span>下一步：挑选视觉风格并开始生成 ({outline.length} 页)</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      )}

      {/* ==================== STEP 4: STYLE PICKER & BATCHED LIVE GENERATION ==================== */}
      {step === 4 && (
        <div className="space-y-4">
          <Card className="p-5 sm:p-6 space-y-5 border border-white/12 bg-[#11131d]/90">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#e8d5ce]" />
                  <span>第四步：挑选视觉骨架与配色，分批深度生成全套 {outline.length} 页 PPT</span>
                </h2>
                <p className="text-xs text-fg-muted mt-0.5">
                  系统按每批 4 页给足 Token 接力撰写，携带全篇大纲上下文防重复，并同步生成每页答辩讲稿与图表数据。
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" disabled={generating} onClick={() => setStep(3)}>
                  <ArrowLeft className="w-4 h-4" />
                  <span>微调大纲</span>
                </Button>
                {generating ? (
                  <Button
                    variant="outline"
                    onClick={() => abortRef.current?.abort()}
                    className="border-rose-400/40 text-rose-200"
                  >
                    <X className="w-4 h-4" />
                    <span>中止（保留已生成页）</span>
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    onClick={() => void handleRunBatchedGeneration()}
                    className="font-semibold"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>立即分批深度生成（共 {outline.length} 页）</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Live Progress Bar & Real-Time Generated Slide Wall */}
            {generating && (
              <div className="rounded-2xl border border-[#e8d5ce]/35 bg-[#e8d5ce]/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#f5e7be] font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{progressText || "正在初始化深度生成任务…"}</span>
                  </div>
                  <span className="font-mono text-white font-bold">
                    {generatedSlides.length} / {outline.length} 页
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-black/40 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#e8d5ce] to-emerald-400 transition-all duration-500"
                    style={{
                      width: `${Math.max(
                        8,
                        Math.round((generatedSlides.length / Math.max(1, outline.length)) * 100)
                      )}%`,
                    }}
                  />
                </div>
                {generatedSlides.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                    {generatedSlides.map((s, idx) => (
                      <div key={s.id} className="space-y-1">
                        <div className="overflow-hidden rounded-lg border border-white/15">
                          <PptSlideCanvas
                            slide={s}
                            themeId={themeId}
                            visualStyle={visualStyle}
                            slideIndex={idx}
                            totalSlides={outline.length}
                            compact
                            deckTitle={deckTitle}
                          />
                        </div>
                        <div className="text-[10.5px] text-white/80 truncate">
                          {String(idx + 1).padStart(2, "0")}. {s.title}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Theme Palette Pills */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-white">全局配色主题（10 套深浅实底高定主题）</div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_THEMES.map((tid) => {
                  const t = PPT_THEMES[tid];
                  return (
                    <button
                      key={tid}
                      type="button"
                      disabled={generating}
                      onClick={() => setThemeId(tid)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs border transition-all cursor-pointer",
                        themeId === tid
                          ? "bg-white text-black border-white font-semibold"
                          : "bg-white/[0.04] text-white/80 border-white/12 hover:border-white/30"
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/25"
                        style={{ backgroundColor: `#${t.hex.accent}` }}
                      />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 10 Visual Style Miniature Cards */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-white">视觉骨架风格（图文混排实时预览）</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {ALL_STYLES.map((sid) => {
                  const st = DECK_VISUAL_STYLES[sid];
                  const active = visualStyle === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      disabled={generating}
                      onClick={() => setVisualStyle(sid)}
                      className={cn(
                        "rounded-2xl p-2 border text-left transition-all cursor-pointer space-y-1.5",
                        active
                          ? "border-[#e8d5ce] bg-[#e8d5ce]/14"
                          : "border-white/10 bg-white/[0.02] hover:border-white/30"
                      )}
                    >
                      <div className="overflow-hidden rounded-lg border border-white/10">
                        <PptSlideCanvas
                          slide={previewSampleSlide}
                          themeId={themeId}
                          visualStyle={sid}
                          slideIndex={0}
                          totalSlides={outline.length || pageCount}
                          compact
                          deckTitle={deckTitle || scenario.label}
                        />
                      </div>
                      <div className="text-xs font-semibold text-white truncate">{st.label}</div>
                      <div className="text-[10px] text-fg-muted line-clamp-1">{st.tagline}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
