"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Plus,
  Trash2,
  Palette,
  LayoutTemplate,
  Wand2,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Download,
  Radio,
  Loader2,
  Layers,
  Save,
  Copy,
  FolderOpen,
  Check,
  Pencil,
  Printer,
  BarChart3,
  Table2,
  GitBranch,
  Clock,
  FileText,
  ScanEye,
  MessageSquare,
  Sliders,
  Send,
  Undo2,
  ShieldAlert,
  Mic,
  BookOpen,
  ImagePlus,
  X,
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PptSlideCanvas } from "@/components/features/ppt/ppt-slide-canvas";
import { PptGuidedWizard } from "@/components/features/ppt/ppt-guided-wizard";
import { OriginalPptEditor } from "@/components/features/ppt/original-ppt-editor";
import {
  DECK_VISUAL_STYLES,
  PPT_THEMES,
  PPT_LAYOUT_LABELS,
  PRESET_PPT_TEMPLATES,
  sanitizePptSlide,
  type DeckVisualStyle,
  type PptDeckTemplate,
  type PptThemeId,
  type PptSlideItem,
  type SlideChartType,
  type SlideLayoutType,
} from "@/data/mocks/ppt-mock";
import {
  PPT_DIAGRAM_CATALOG,
  PPT_VISUAL_ASSETS,
  compressImageFileToDataUrl,
  resolveSlideVisual,
} from "@/data/ppt-visual-library";
import {
  ALL_EXTRA_TRACK_PPT_TEMPLATES,
  TRACK_PRESET_PPT_DECKS,
} from "@/data/track-default-assets";
import {
  REAL_PPT_CATEGORIES,
  REAL_PPT_TEMPLATES,
  type RealPptCategory,
  type RealPptTemplate,
} from "@/data/real-ppt-templates";
import { useFlowStage } from "@/lib/flowstage-store";
import { printWithOrientation } from "@/lib/print-helper";
import {
  analyzeSlideJudgeXray,
  buildSlideDefenseCompanion,
} from "@/lib/algorithms/ppt-defense-companion";
import { cn } from "@/lib/utils";

type StudioTab = "guided" | "canvas" | "templates" | "library" | "legacy-pptx";
type RightPanelMode = "chat" | "elements";
type CompanionTab = "script" | "qa" | "rag";

interface OutlineDraftItem {
  id: string;
  title: string;
  layout: SlideLayoutType;
  note: string;
}

interface ChatEditMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  slideIndex?: number;
}

const ALL_LAYOUTS = Object.keys(PPT_LAYOUT_LABELS) as SlideLayoutType[];
const ALL_THEMES = Object.keys(PPT_THEMES) as PptThemeId[];
const ALL_STYLES = Object.keys(DECK_VISUAL_STYLES) as DeckVisualStyle[];

const QUICK_CHAT_PROMPTS = [
  "把这页改成左右图文分屏并配上贴合主题的高清图或架构矢量图",
  "把这页改成产品界面样机展示页，右侧提炼 3 个核心交互卖点",
  "把这页改为高阶折线/雷达数据图表，补充 5 组量化基准",
  "把这页改成 2×2 竞品象限矩阵，凸显本方案高价值领跑优势",
  "精简本页正文 30%，主标题改成 16 字内结论先行",
];

function buildDefaultOutline(topic: string, pageCount: number): OutlineDraftItem[] {
  const cleanTopic = topic.trim() || "个人项目与竞赛答辩";
  const base: Omit<OutlineDraftItem, "id">[] = [
    { title: `${cleanTopic} · 核心路演汇报`, layout: "cover", note: "主标题、团队/个人身份与 3 个核心亮点指标" },
    { title: "整体议程与四段式汇报脉络", layout: "toc-roadmap", note: "清晰交代痛点、架构、实测与落地四个篇章" },
    { title: "第一篇章：真实背景与核心痛点", layout: "section-divider", note: "章节过渡页，聚焦问题定义" },
    { title: "传统方案与本方案多维度对比", layout: "comparison", note: "4 维度表格对比凸显代差优势" },
    { title: "核心价值矩阵与产品定位", layout: "bento-grid", note: "Bento 网格呈现 4 大核心价值与关键数据" },
    { title: "第二篇章：系统架构与关键技术创新", layout: "section-divider", note: "章节过渡页，引出硬核方案" },
    { title: "端到端分层解耦架构设计", layout: "split-arch", note: "4 层架构流图与关键工程实现说明" },
    { title: "三大核心技术创新与护城河", layout: "three-cards", note: "三列卡片提炼创新方法、工程与体验" },
    { title: "关键模块深度拆解与细节机制", layout: "bento-grid", note: "展示核心工作流、安全脱敏或算法细节" },
    { title: "第三篇章：量化基准与对比实测", layout: "section-divider", note: "章节过渡页，用数据说话" },
    { title: "多维度基准实测柱状对比", layout: "chart-bar", note: "真实柱状图展示对比提升幅度" },
    { title: "核心量化成果 KPI 仪表盘", layout: "metrics", note: "4 个高冲击力量化成果与用户反馈" },
    { title: "分层转化模型与可持续落地路径", layout: "funnel-pyramid", note: "4 层漏斗模型阐述商业/工程闭环" },
    { title: "项目演进路线图与风险治理", layout: "timeline", note: "4 阶段里程碑推进计划" },
    { title: "总结金句与现场 Q&A 交流", layout: "quote-closing", note: "收口升华与致谢答辩评委" },
  ];
  return base.slice(0, Math.max(6, Math.min(15, pageCount))).map((item, idx) => ({
    ...item,
    id: `outline-${Date.now()}-${idx}`,
  }));
}

function buildOfflineDeckFromOutline(params: {
  topic: string;
  outline: OutlineDraftItem[];
  visualStyle: DeckVisualStyle;
  theme: PptThemeId;
  resumeName: string;
  targetRole: string;
}): PptDeckTemplate {
  const { topic, outline, visualStyle, theme, resumeName, targetRole } = params;
  const cleanTopic = topic.trim() || "项目答辩汇报";
  const slides: PptSlideItem[] = outline.map((row, idx) => ({
    id: `gen-${Date.now()}-${idx}`,
    layout: row.layout,
    eyebrow:
      idx === 0
        ? "KEYNOTE DECK"
        : idx === outline.length - 1
        ? "THANK YOU · Q&A"
        : `SECTION ${String(idx + 1).padStart(2, "0")}`,
    title: row.title,
    subtitle: row.note || `围绕「${cleanTopic}」的核心论证与量化展开`,
    bullets: [
      `核心要点 1：聚焦「${row.title}」解决实际业务/竞赛痛点`,
      `核心要点 2：结合 ${resumeName || "团队"} 实践经验沉淀可复用工程方案`,
      `核心要点 3：通过可验证指标与清晰结构提升答辩说服力`,
    ],
    metrics: [
      { value: "94%", label: "目标达成度" },
      { value: "3.2×", label: "效率提升" },
      { value: "100%", label: "可控落地" },
    ],
    chartData:
      row.layout === "chart-bar"
        ? [
            { label: "基线方案", value: 64, unit: "分" },
            { label: "迭代版本", value: 81, unit: "分" },
            { label: "本方案实测", value: 95, unit: "分" },
            { label: "稳定性评分", value: 98, unit: "分" },
          ]
        : undefined,
    tableRows:
      row.layout === "comparison"
        ? [
            { dimension: "核心效率", before: "手工流转耗时长、易出错", after: "自动化闭环提速 3.2 倍" },
            { dimension: "质量可控性", before: "依赖经验缺乏量化校验", after: "多维度指标实时诊断把关" },
            { dimension: "扩展灵活性", before: "结构固化难以二次调整", after: "模块化架构支持自由变通" },
          ]
        : undefined,
    timelineSteps:
      row.layout === "timeline"
        ? [
            { phase: "阶段 01", title: "需求定义", detail: "完成痛点调研与原型验证" },
            { phase: "阶段 02", title: "核心攻坚", detail: "落地关键算法与前后端闭环" },
            { phase: "阶段 03", title: "压测优化", detail: "完成性能基准测试与缺陷清零" },
            { phase: "阶段 04", title: "规模推广", detail: "持续迭代并拓展生态场景" },
          ]
        : undefined,
    archNodes:
      row.layout === "split-arch"
        ? ["前端交互与画布层", "安全校验与编排层", "核心算法与引擎层", "持久化与导出层"]
        : undefined,
    quoteAuthor:
      row.layout === "quote-closing"
        ? `${resumeName || "汇报团队"} · ${targetRole || "答辩汇报"}`
        : undefined,
    budgetSeconds: row.layout === "section-divider" ? 15 : 40,
  }));

  return {
    id: `deck-ai-${Date.now()}`,
    category: "AI 定制生成",
    name: cleanTopic,
    visualStyle,
    theme,
    slides,
  };
}

/** Deterministic offline slide mutation when user has no cloud API key yet */
function applyOfflineChatMutation(
  slide: PptSlideItem,
  instruction: string
): { reply: string; next: PptSlideItem } {
  const q = instruction.toLowerCase();
  const next: PptSlideItem = JSON.parse(JSON.stringify(slide));
  const changes: string[] = [];

  if (/对比|矩阵|表格|before|after/.test(q)) {
    next.layout = "comparison";
    if (!next.tableRows || next.tableRows.length === 0) {
      next.tableRows = [
        { dimension: "处理效率", before: "传统手工步骤繁琐耗时", after: next.bullets[0] || "端到端自动提速 3.2×" },
        { dimension: "质量与精度", before: "缺乏实时量化校验", after: next.bullets[1] || "多维指标实时核验达 94%" },
        { dimension: "安全与扩展", before: "架构耦合难以迭代", after: next.bullets[2] || "模块化隔离 + 隐私脱敏" },
      ];
    }
    changes.push("已切换为「双栏对比矩阵」版式");
  } else if (/柱状|图表|数据图|chart|基准/.test(q)) {
    next.layout = "chart-bar";
    next.chartData = [
      { label: "传统基线", value: 64, unit: "分" },
      { label: "开源参考", value: 79, unit: "分" },
      { label: "本方案实测", value: 94, unit: "分" },
      { label: "端侧稳定性", value: 98, unit: "分" },
    ];
    changes.push("已切换为「柱状数据图表」并补全 4 组实测基准");
  } else if (/时间轴|里程碑|阶段|roadmap|timeline/.test(q)) {
    next.layout = "timeline";
    next.timelineSteps = [
      { phase: "阶段 01", title: "需求与诊断", detail: next.bullets[0] || "定义真痛点与指标红线" },
      { phase: "阶段 02", title: "核心攻坚", detail: next.bullets[1] || "完成关键算法与架构落地" },
      { phase: "阶段 03", title: "压测验证", detail: next.bullets[2] || "完成对比实验与性能优化" },
      { phase: "阶段 04", title: "推广演进", detail: "沉淀生态接口并持续迭代" },
    ];
    changes.push("已重排为「里程碑时间轴」版式");
  } else if (/架构|流程|分层|arch/.test(q)) {
    next.layout = "split-arch";
    next.archNodes = ["交互画布与表现层", "安全脱敏与编排层", "核心算法与工具层", "本地持久化与导出层"];
    changes.push("已切换为「系统架构流图」版式");
  } else if (/漏斗|金字塔|分层模型/.test(q)) {
    next.layout = "funnel-pyramid";
    changes.push("已切换为「漏斗分层模型」版式");
  } else if (/bento|网格/.test(q)) {
    next.layout = "bento-grid";
    changes.push("已切换为「Bento 科技网格」版式");
  }

  if (/精简|压缩|太长|啰嗦|30%|标题/.test(q)) {
    if (next.title.length > 18) {
      next.title = next.title.slice(0, 17);
    }
    next.bullets = next.bullets.slice(0, 3).map((b) => (b.length > 32 ? `${b.slice(0, 30)}…` : b));
    changes.push("已压缩主标题至 17 字内并精简正文至 3 条高密要点");
  }

  if (/量化|指标|数据|锚点/.test(q)) {
    next.metrics = [
      { value: "94.6%", label: "核心指标准确率" },
      { value: "-68%", label: "关键链路耗时" },
      { value: "3.2×", label: "综合效率提升" },
    ];
    changes.push("已补充 3 组高冲击力量化指标锚点");
  }

  if (changes.length === 0) {
    next.bullets = next.bullets.slice(0, 3).map((b) =>
      b.length > 34 ? `${b.slice(0, 32)}…` : b
    );
    if (next.metrics.length < 2) {
      next.metrics = [
        { value: "95%", label: "核心目标达成" },
        { value: "100%", label: "端侧隐私可控" },
      ];
    }
    changes.push("已按本地智能规则凝练本页表达并强化视觉重心（接入云端大模型后可进行深度语义重写）");
  }

  return {
    reply: `已完成修改：${changes.join("；")}。如不满意可点击上方「撤回」一键还原。`,
    next,
  };
}

export function PptStudio() {
  const router = useRouter();
  const {
    workflowTrack,
    setWorkflowTrack,
    resume,
    ragDocs,
    pptDeck,
    setPptDeck,
    savedPpts,
    activeLibraryPptId,
    savePptToLibrary,
    setActiveLibraryPpt,
    renamePptInLibrary,
    duplicatePptInLibrary,
    deletePptFromLibrary,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const [activeTab, setActiveTab] = useState<StudioTab>("canvas");
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const slideImageInputRef = React.useRef<HTMLInputElement | null>(null);
  const [visualPickerOpen, setVisualPickerOpen] = useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const s = Number(new URLSearchParams(window.location.search).get("slide"));
    if (Number.isFinite(s) && s >= 1) {
      setActiveSlideIdx(Math.min(Math.max(0, Math.floor(s) - 1), Math.max(0, pptDeck.slides.length - 1)));
    }
  }, [pptDeck.slides.length]);
  const [fullscreen, setFullscreen] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);

  // Killer Feature States: Judge X-Ray Mode & Defense Companion Dock
  const [xrayMode, setXrayMode] = useState(false);
  const [reqChecklistOpen, setReqChecklistOpen] = useState(false);
  const [companionOpen, setCompanionOpen] = useState(true);
  const [companionTab, setCompanionTab] = useState<CompanionTab>("script");
  const [generatingCompanion, setGeneratingCompanion] = useState(false);

  // Right Panel: Conversational Co-Editor (Default) vs Element Fine-Tuning
  const [rightMode, setRightMode] = useState<RightPanelMode>("chat");
  const [chatInput, setChatInput] = useState("");
  const [chatRunning, setChatRunning] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    slideIdx: number;
    slide: PptSlideItem;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatEditMessage[]>([
    {
      id: "welcome-msg",
      role: "assistant",
      content:
        "我是你的 PPT 共创副驾驶。你可以直接点击左侧画布上的任意文字原地修改，也可以直接在这里告诉我你想怎么改当前页（例如「改成双栏对比表」「精简 30% 字数」「补充量化基准」），改完不满意随时一键撤回。",
    },
  ]);

  // Visual Style & Theme Picker Popover (with live miniature cards!)
  const [stylePickerOpen, setStylePickerOpen] = useState(false);

  // Unified AI Outline Generator Modal (merged from old Tab 3!)
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiPageCount, setAiPageCount] = useState(15);
  const [aiStyle, setAiStyle] = useState<DeckVisualStyle>("bento-tech");
  const [aiTheme, setAiTheme] = useState<PptThemeId>("aurora-obsidian");
  const [outlineDraft, setOutlineDraft] = useState<OutlineDraftItem[]>(() =>
    buildDefaultOutline("FlowStage 多模态 AI 实训平台路演", 15)
  );
  const [generatingDeck, setGeneratingDeck] = useState(false);

  // Template Gallery Filter & Preview Palette
  const [tplCategory, setTplCategory] = useState<string>("全部");
  const [previewThemeOverride, setPreviewThemeOverride] = useState<PptThemeId | null>(null);

  // Library Rename State
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  // Legacy Original .pptx Tab State
  const [legacyCategory, setLegacyCategory] = useState<RealPptCategory | "全部">("全部");
  const [selectedLegacyTpl, setSelectedLegacyTpl] = useState<RealPptTemplate | null>(null);

  const safeIdx = Math.min(activeSlideIdx, Math.max(0, pptDeck.slides.length - 1));
  const rawCurrentSlide = pptDeck.slides[safeIdx] ?? pptDeck.slides[0];
  const currentSlide = useMemo(
    () => (rawCurrentSlide ? sanitizePptSlide(rawCurrentSlide) : undefined),
    [rawCurrentSlide]
  );
  const currentStyle: DeckVisualStyle = pptDeck.visualStyle ?? "bento-tech";

  // Live Judge X-Ray Audit & Defense Companion
  const xrayAudit = useMemo(
    () => (currentSlide ? analyzeSlideJudgeXray(currentSlide) : { clarityScore: 90, pins: [] }),
    [currentSlide]
  );
  const defenseCompanion = useMemo(
    () =>
      currentSlide
        ? buildSlideDefenseCompanion(currentSlide, ragDocs)
        : null,
    [currentSlide, ragDocs]
  );

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
      if (e.key === "ArrowRight" || e.key === " ") {
        setActiveSlideIdx((i) => Math.min(pptDeck.slides.length - 1, i + 1));
      }
      if (e.key === "ArrowLeft") {
        setActiveSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, pptDeck.slides.length]);

  const updateCurrentSlide = (updater: (slide: PptSlideItem) => PptSlideItem) => {
    setPptDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) =>
        idx === safeIdx ? sanitizePptSlide(updater(s)) : s
      ),
    }));
  };

  const handleAddSlide = () => {
    const newSlide: PptSlideItem = {
      id: `slide-${Date.now()}`,
      layout: "three-cards",
      eyebrow: `SLIDE ${String(pptDeck.slides.length + 1).padStart(2, "0")}`,
      title: "新增核心论点页",
      subtitle: "可直接点击画布上的任意文字原地编辑，或在右侧对话让 AI 改稿",
      bullets: [
        "要点 01：在这里填写你的核心技术/业务观点",
        "要点 02：补充可验证的实验或工程量化指标",
        "要点 03：总结对评委/面试官的核心价值闭环",
      ],
      metrics: [
        { value: "95%", label: "关键达成率" },
        { value: "2.4×", label: "效率增益" },
      ],
      budgetSeconds: 40,
    };
    const nextSlides = [...pptDeck.slides];
    nextSlides.splice(safeIdx + 1, 0, newSlide);
    setPptDeck({ ...pptDeck, slides: nextSlides });
    setActiveSlideIdx(safeIdx + 1);
    triggerToast("已在当前页后插入新幻灯片");
  };

  const handleDeleteSlide = (idxToDelete: number) => {
    if (pptDeck.slides.length <= 1) {
      triggerToast("至少保留 1 页幻灯片");
      return;
    }
    setPptDeck((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, i) => i !== idxToDelete),
    }));
    setActiveSlideIdx((prev) => Math.max(0, Math.min(prev, pptDeck.slides.length - 2)));
  };

  const handleMoveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pptDeck.slides.length) return;
    const next = [...pptDeck.slides];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setPptDeck({ ...pptDeck, slides: next });
    setActiveSlideIdx(target);
  };

  const handleSwitchSlideLayout = (nextLayout: SlideLayoutType) => {
    setUndoSnapshot({ slideIdx: safeIdx, slide: JSON.parse(JSON.stringify(currentSlide)) });
    updateCurrentSlide((s) => {
      const patched: PptSlideItem = { ...s, layout: nextLayout };
      if (nextLayout === "chart-bar" && (!s.chartData || s.chartData.length === 0)) {
        patched.chartData = [
          { label: "传统基线", value: 62, unit: "分" },
          { label: "优化阶段", value: 80, unit: "分" },
          { label: "本方案实测", value: 94, unit: "分" },
          { label: "综合满意度", value: 96, unit: "分" },
        ];
      }
      if (nextLayout === "comparison" && (!s.tableRows || s.tableRows.length === 0)) {
        patched.tableRows = [
          { dimension: "核心效率", before: "传统流程耗时长、人工成本高", after: s.bullets[0] || "端到端自动加速 3.2×" },
          { dimension: "体验与精度", before: "缺乏实时反馈与量化依据", after: s.bullets[1] || "多维指标实时核验纠偏" },
          { dimension: "工程扩展性", before: "耦合严重难以灵活迭代", after: s.bullets[2] || "模块化架构一键自由扩展" },
        ];
      }
      if (nextLayout === "timeline" && (!s.timelineSteps || s.timelineSteps.length === 0)) {
        patched.timelineSteps = [
          { phase: "阶段 01", title: "需求与立项", detail: s.bullets[0] || "锁定真实痛点与核心边界" },
          { phase: "阶段 02", title: "架构与实现", detail: s.bullets[1] || "完成关键模块与核心算法开发" },
          { phase: "阶段 03", title: "压测与优化", detail: s.bullets[2] || "量化指标验证与体验打磨" },
          { phase: "阶段 04", title: "发布与演进", detail: "持续迭代并拓展应用场景" },
        ];
      }
      if (nextLayout === "split-arch" && (!s.archNodes || s.archNodes.length === 0)) {
        patched.archNodes = ["交互与展示层", "安全与编排层", "核心算法引擎", "存储与导出层"];
      }
      if (
        (nextLayout === "split-visual" ||
          nextLayout === "hero-image" ||
          nextLayout === "mockup-showcase" ||
          nextLayout === "visual-gallery") &&
        (!s.visual || s.visual.kind === "none")
      ) {
        const auto = resolveSlideVisual({ ...s, layout: nextLayout, visual: undefined });
        patched.visual = {
          kind: auto.kind,
          assetId: auto.assetId,
          imageUrl: auto.imageUrl,
          caption: auto.caption,
          position: nextLayout === "hero-image" ? "background" : "right",
        };
      }
      if (nextLayout === "chart-advanced") {
        if (!s.chartType) patched.chartType = "line";
        if (!s.chartData || s.chartData.length === 0) {
          patched.chartData = [
            { label: "传统基线", value: 58, unit: "%" },
            { label: "初版原型", value: 74, unit: "%" },
            { label: "模块优化", value: 86, unit: "%" },
            { label: "本方案实测", value: 93, unit: "%" },
          ];
        }
      }
      if (nextLayout === "quadrant-matrix" && !s.quadrant) {
        patched.quadrant = {
          xAxisLabel: "技术深度与工程落地度",
          yAxisLabel: "场景适配与用户价值",
          quadrantLabels: ["高价值领跑区", "潜力追赶区", "基础覆盖区", "单点效率区"],
          points: [
            { label: "本方案", x: 86, y: 88, highlight: true },
            { label: "传统人工方案", x: 24, y: 34 },
            { label: "通用问答工具", x: 56, y: 48 },
            { label: "单点开源工具", x: 46, y: 66 },
          ],
        };
      }
      return patched;
    });
    triggerToast(`当前页已自适应切换为「${PPT_LAYOUT_LABELS[nextLayout]}」`);
  };

  const handleUploadCurrentSlideImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1280, 0.82);
      updateCurrentSlide((s) => ({
        ...s,
        layout:
          s.layout === "split-visual" ||
          s.layout === "hero-image" ||
          s.layout === "mockup-showcase" ||
          s.layout === "visual-gallery" ||
          s.layout === "cover"
            ? s.layout
            : "split-visual",
        visual: {
          ...(s.visual || {}),
          kind: "upload",
          imageUrl: dataUrl,
          assetId: undefined,
          caption: file.name.replace(/\.[^.]+$/, "").slice(0, 28),
          position: s.layout === "hero-image" ? "background" : s.visual?.position || "right",
        },
      }));
      triggerToast(`已上传并嵌入截图「${file.name}」到当前幻灯片`);
    } catch {
      triggerToast("图片读取失败，请重试");
    }
  };

  const handleSaveToLibrary = (asNewCopy = false) => {
    if (!asNewCopy && activeLibraryPptId) {
      triggerToast(`已实时保存至我的 PPT 库「${pptDeck.name}」`);
      return;
    }
    const label = asNewCopy ? `${pptDeck.name}（副本）` : pptDeck.name;
    savePptToLibrary(pptDeck, label);
    triggerToast(`已保存「${label}」至我的 PPT 库`);
  };

  const handleExportNativePptx = async (deckToExport: PptDeckTemplate = pptDeck) => {
    setExportingPptx(true);
    try {
      const speakerNotes: Record<string, string> = {};
      deckToExport.slides.forEach((s) => {
        const comp = buildSlideDefenseCompanion(s, ragDocs);
        speakerNotes[s.id] = comp.speakerScript;
      });
      const res = await fetch("/api/ppt-export-native", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deck: deckToExport, speakerNotes }),
      });
      if (!res.ok) throw new Error("导出失败");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(deckToExport.name || "FlowStage_PPT").replace(/[\\/:*?"<>|]/g, "_")}.pptx`;
      a.click();
      URL.revokeObjectURL(url);
      triggerToast("原生可编辑 .pptx 已导出（已内嵌每页答辩演讲备注）");
    } catch {
      triggerToast("导出原生 PPTX 失败，请重试");
    } finally {
      setExportingPptx(false);
    }
  };

  // Conversational AI Live Slide Mutation (with Undo!)
  const handleSendChatEdit = async (overridePrompt?: string) => {
    const prompt = (overridePrompt ?? chatInput).trim();
    if (!prompt || chatRunning || !currentSlide) return;

    setRightMode("chat");
    const userMsg: ChatEditMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: prompt,
      slideIndex: safeIdx,
    };
    setChatMessages((prev) => [...prev, userMsg]);
    if (!overridePrompt) setChatInput("");
    setChatRunning(true);

    // Save undo snapshot before mutating
    const snapshot = JSON.parse(JSON.stringify(currentSlide)) as PptSlideItem;
    setUndoSnapshot({ slideIdx: safeIdx, slide: snapshot });

    try {
      const hasCloud = hasAiAccess;
      if (hasCloud) {
        const ragContext =
          defenseCompanion && defenseCompanion.ragCitations.length > 0
            ? defenseCompanion.ragCitations
                .map((c) => `${c.label}: ${c.snippet}`)
                .join("\n")
            : "";
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "ppt_chat_edit",
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
            allowServerFallback: true,
            userProfileJson: JSON.stringify(currentSlide),
            instruction: prompt,
            resumeSummary: ragContext,
          }),
        });
        const data = await res.json();
        if (res.ok && data?.updatedSlide) {
          const patch = data.updatedSlide as Partial<PptSlideItem>;
          const validLayouts = new Set<string>(ALL_LAYOUTS);
          updateCurrentSlide((s) => ({
            ...s,
            layout:
              patch.layout && validLayouts.has(patch.layout)
                ? patch.layout
                : s.layout,
            eyebrow: patch.eyebrow || s.eyebrow,
            title: patch.title || s.title,
            subtitle: patch.subtitle ?? s.subtitle,
            bullets:
              Array.isArray(patch.bullets) && patch.bullets.length > 0
                ? patch.bullets
                : s.bullets,
            metrics:
              Array.isArray(patch.metrics) && patch.metrics.length > 0
                ? patch.metrics
                : s.metrics,
            chartType: patch.chartType || s.chartType,
            chartData:
              Array.isArray(patch.chartData) && patch.chartData.length > 0
                ? patch.chartData
                : s.chartData,
            tableRows:
              Array.isArray(patch.tableRows) && patch.tableRows.length > 0
                ? patch.tableRows
                : s.tableRows,
            timelineSteps:
              Array.isArray(patch.timelineSteps) && patch.timelineSteps.length > 0
                ? patch.timelineSteps
                : s.timelineSteps,
            archNodes:
              Array.isArray(patch.archNodes) && patch.archNodes.length > 0
                ? patch.archNodes
                : s.archNodes,
            quadrant: patch.quadrant?.points?.length ? patch.quadrant : s.quadrant,
            visual: patch.visual ? { ...s.visual, ...patch.visual } : s.visual,
          }));
          setChatMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              content: data.assistantReply || "已根据你的要求完成本页修改！",
              slideIndex: safeIdx,
            },
          ]);
          triggerToast("AI 已实时改写当前幻灯片");
          return;
        }
      }

      // Instant deterministic fallback when no API key is configured
      const offline = applyOfflineChatMutation(currentSlide, prompt);
      updateCurrentSlide(() => offline.next);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: offline.reply,
          slideIndex: safeIdx,
        },
      ]);
      triggerToast("已按本地智能规则完成修改");
    } catch {
      const offline = applyOfflineChatMutation(currentSlide, prompt);
      updateCurrentSlide(() => offline.next);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: offline.reply,
          slideIndex: safeIdx,
        },
      ]);
    } finally {
      setChatRunning(false);
    }
  };

  const handleUndoAiEdit = () => {
    if (!undoSnapshot) return;
    setPptDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) =>
        i === undoSnapshot.slideIdx ? undoSnapshot.slide : s
      ),
    }));
    setActiveSlideIdx(undoSnapshot.slideIdx);
    setUndoSnapshot(null);
    triggerToast("已撤回上一步修改");
  };

  const handleAiGenerateDefenseCompanion = async () => {
    if (!currentSlide) return;
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先接入大模型 API，当前已展示本地智能生成的讲稿与押题");
      return;
    }
    setGeneratingCompanion(true);
    try {
      const ragContext =
        defenseCompanion?.ragCitations
          .map((c) => `${c.label}: ${c.snippet}`)
          .join("\n") || "";
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "ppt_defense_companion",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          userProfileJson: JSON.stringify(currentSlide),
          resumeSummary: ragContext,
        }),
      });
      const data = await res.json();
      if (res.ok && (data.speakerScript || data.judgeQuestions?.length > 0)) {
        updateCurrentSlide((s) => ({
          ...s,
          speakerScript: data.speakerScript || s.speakerScript,
          judgeQuestions:
            Array.isArray(data.judgeQuestions) && data.judgeQuestions.length > 0
              ? data.judgeQuestions
              : s.judgeQuestions,
        }));
        triggerToast("AI 已深度定制本页脱稿讲稿与 2 道评委刁钻追问");
      } else {
        triggerToast(data?.error || "生成失败，请检查 API 配置");
      }
    } catch {
      triggerToast("网络异常，请重试");
    } finally {
      setGeneratingCompanion(false);
    }
  };

  const handleGenerateFromOutline = async () => {
    const cleanTopic = aiTopic.trim() || "多模态 AI 职业表达实训平台路演";
    setGeneratingDeck(true);
    try {
      const hasCloud = hasAiAccess;
      if (hasCloud) {
        const outlineText = outlineDraft
          .map((o, i) => `${i + 1}. [${o.layout}] ${o.title}（${o.note}）`)
          .join("\n");
        const resumeSummary = `${resume.name}，${resume.targetRole}，${resume.education.school} ${resume.education.major}，项目：${resume.projects.map((p) => p.name).join("、")}`;
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "ppt_generate",
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
            allowServerFallback: true,
            topic: cleanTopic,
            category: "AI 大纲生成",
            templateTitle: DECK_VISUAL_STYLES[aiStyle].label,
            slideCount: outlineDraft.length,
            instruction: outlineText,
            resumeSummary,
          }),
        });
        const data = await res.json();
        if (Array.isArray(data?.slides) && data.slides.length >= 4) {
          const validLayouts = new Set<string>(ALL_LAYOUTS);
          const generatedDeck: PptDeckTemplate = {
            id: `deck-ai-${Date.now()}`,
            category: "AI 定制生成",
            name: data.deckTitle || cleanTopic,
            visualStyle: aiStyle,
            theme: aiTheme,
            slides: data.slides.map((raw: Partial<PptSlideItem>, idx: number) => ({
              id: `ai-s-${Date.now()}-${idx}`,
              layout:
                raw.layout && validLayouts.has(raw.layout)
                  ? raw.layout
                  : outlineDraft[idx]?.layout || "bento-grid",
              eyebrow: raw.eyebrow || `SLIDE ${String(idx + 1).padStart(2, "0")}`,
              title: raw.title || outlineDraft[idx]?.title || "核心内容页",
              subtitle: raw.subtitle || "",
              bullets:
                Array.isArray(raw.bullets) && raw.bullets.length > 0
                  ? raw.bullets
                  : ["核心要点待补充"],
              metrics: Array.isArray(raw.metrics) ? raw.metrics : [],
              chartData: Array.isArray(raw.chartData) ? raw.chartData : undefined,
              tableRows: Array.isArray(raw.tableRows) ? raw.tableRows : undefined,
              timelineSteps: Array.isArray(raw.timelineSteps)
                ? raw.timelineSteps
                : undefined,
              archNodes: Array.isArray(raw.archNodes) ? raw.archNodes : undefined,
              quoteAuthor: raw.quoteAuthor,
              budgetSeconds: Number(raw.budgetSeconds) || 40,
            })),
          };
          savePptToLibrary(generatedDeck);
          setActiveSlideIdx(0);
          setAiModalOpen(false);
          setActiveTab("canvas");
          triggerToast(`AI 已生成 ${generatedDeck.slides.length} 页多版式 PPT 并保存至我的 PPT 库`);
          return;
        }
      }

      const offlineDeck = buildOfflineDeckFromOutline({
        topic: cleanTopic,
        outline: outlineDraft,
        visualStyle: aiStyle,
        theme: aiTheme,
        resumeName: resume.name,
        targetRole: resume.targetRole,
      });
      savePptToLibrary(offlineDeck);
      setActiveSlideIdx(0);
      setAiModalOpen(false);
      setActiveTab("canvas");
      triggerToast("已按大纲生成 15 页结构化 PPT，可直接点字改稿或对话让 AI 修改");
    } catch {
      const offlineDeck = buildOfflineDeckFromOutline({
        topic: cleanTopic,
        outline: outlineDraft,
        visualStyle: aiStyle,
        theme: aiTheme,
        resumeName: resume.name,
        targetRole: resume.targetRole,
      });
      savePptToLibrary(offlineDeck);
      setActiveSlideIdx(0);
      setAiModalOpen(false);
      setActiveTab("canvas");
      triggerToast("已生成结构化 PPT 并保存至我的 PPT 库");
    } finally {
      setGeneratingDeck(false);
    }
  };

  const allOrderedPresets = useMemo(() => {
    const preferred = TRACK_PRESET_PPT_DECKS[workflowTrack] ?? [];
    const seen = new Set<string>();
    const combined: PptDeckTemplate[] = [];
    for (const item of [
      ...preferred,
      ...ALL_EXTRA_TRACK_PPT_TEMPLATES,
      ...PRESET_PPT_TEMPLATES,
    ]) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }
    return combined;
  }, [workflowTrack]);

  const templateCategories = useMemo(
    () => [
      "全部",
      ...Array.from(new Set(allOrderedPresets.map((t) => t.category))),
    ],
    [allOrderedPresets]
  );
  const filteredPresets = useMemo(
    () =>
      tplCategory === "全部"
        ? allOrderedPresets
        : allOrderedPresets.filter((t) => t.category === tplCategory),
    [tplCategory, allOrderedPresets]
  );
  const filteredLegacyTemplates = useMemo(
    () =>
      legacyCategory === "全部"
        ? REAL_PPT_TEMPLATES
        : REAL_PPT_TEMPLATES.filter((t) => t.category === legacyCategory),
    [legacyCategory]
  );

  return (
    <div className="mx-auto max-w-[1660px] px-4 sm:px-6 pb-16 space-y-4">
      {/* Top Header & Clean 4-Tab Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pt-2 no-print">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white">
              PPT 共创作战室
            </h1>
            <Badge variant="sky">{pptDeck.slides.length} 页</Badge>
            <Badge variant="default">
              {DECK_VISUAL_STYLES[currentStyle].label}
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-fg-secondary">
            所见即所得原地编辑 · 对话式 AI 实时改稿 · 评委 3 秒 X 光体检 · 逐页控时讲稿与评委追问伴生舱
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white/[0.04] border border-white/10 p-1.5">
          {[
            { id: "guided" as const, label: "✨ AI 引导创作", icon: Sparkles },
            { id: "canvas" as const, label: "① AI 共创画布", icon: LayoutTemplate },
            { id: "templates" as const, label: "② 高定图文模板库", icon: Layers },
            { id: "library" as const, label: `③ 我的 PPT 库 (${savedPpts.length})`, icon: FolderOpen },
            { id: "legacy-pptx" as const, label: "原版 .pptx 兼容库", icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                  active
                    ? tab.id === "guided"
                      ? "bg-[#e8d5ce] text-black font-semibold shadow-sm"
                      : "bg-white text-black font-semibold shadow-sm"
                    : tab.id === "guided"
                    ? "text-[#e8d5ce] hover:bg-[#e8d5ce]/15"
                    : "text-fg-secondary hover:text-white hover:bg-white/[0.05]"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 0: 4-STEP GUIDED AI PPT CREATION WIZARD */}
      {activeTab === "guided" && (
        <PptGuidedWizard
          onDeckGenerated={(newDeck) => {
            savePptToLibrary(newDeck);
            setActiveSlideIdx(0);
            setActiveTab("canvas");
          }}
        />
      )}

      {/* TAB 1: UNIFIED AI CO-CREATION CANVAS */}
      {activeTab === "canvas" && (
        <div className="space-y-3.5">
          {/* Action Toolbar */}
          <Card className="p-3 flex flex-wrap items-center justify-between gap-2.5 no-print">
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
              <input
                value={pptDeck.name}
                onChange={(e) => setPptDeck((prev) => ({ ...prev, name: e.target.value }))}
                aria-label="当前 PPT 名称"
                className="min-w-[180px] max-w-[300px] flex-1 rounded-xl bg-white/[0.05] border border-white/12 px-3 py-1.5 text-sm font-semibold text-white outline-none focus:border-[#e8d5ce]/50"
              />
              <Button
                size="sm"
                onClick={() => setActiveTab("guided")}
                className="gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e2dc]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>4 步引导创作新 PPT</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleSaveToLibrary(false)}
                className="gap-1.5"
              >
                <Save className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>{activeLibraryPptId ? "已实时保存" : "保存至 PPT 库"}</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleSaveToLibrary(true)}
                className="gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>另存副本</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setStylePickerOpen(true)}
                className="gap-1.5"
              >
                <Palette className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>换骨架 / 配色</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => printWithOrientation("ppt-landscape")}
                className="gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PDF</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExportNativePptx(pptDeck)}
                disabled={exportingPptx}
                className="gap-1.5"
              >
                {exportingPptx ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>导出 .pptx</span>
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setWorkflowTrack("defense");
                  triggerToast(
                    `已切换至答辩赛道，携带当前课件草稿《${pptDeck.name}》（第 ${activeSlideIdx + 1} 页）登台`
                  );
                  router.push(
                    `/studio?track=defense&mode=defense&workId=work-live-ppt&slide=${
                      activeSlideIdx + 1
                    }`
                  );
                }}
                className="gap-1.5"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>带当前草稿去演练舞台</span>
              </Button>
            </div>
          </Card>

          {/* 3-Column Golden Co-Creation Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left 2 Cols: Independent Scroll Vertical Filmstrip */}
            <Card className="lg:col-span-2 p-2.5 space-y-2 lg:h-[calc(100vh-195px)] lg:overflow-y-auto overscroll-contain no-print">
              <div className="flex items-center justify-between px-1 pb-1 border-b border-white/10">
                <span className="text-xs font-semibold text-white">
                  共 {pptDeck.slides.length} 页
                </span>
                <button
                  type="button"
                  onClick={handleAddSlide}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white hover:text-black px-2 py-1 text-[11px] text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>加页</span>
                </button>
              </div>
              <div className="space-y-2">
                {pptDeck.slides.map((s, i) => {
                  const active = i === safeIdx;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setActiveSlideIdx(i)}
                      className={cn(
                        "group rounded-xl p-1.5 border transition-all cursor-pointer",
                        active
                          ? "border-[#e8d5ce] bg-[#e8d5ce]/10"
                          : "border-white/10 bg-white/[0.02] hover:border-white/25"
                      )}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-white/60 mb-1 px-0.5">
                        <span className="truncate">
                          {String(i + 1).padStart(2, "0")} · {PPT_LAYOUT_LABELS[s.layout]}
                        </span>
                        <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveSlide(i, -1);
                            }}
                            aria-label="上移"
                            className="p-0.5 hover:text-white cursor-pointer"
                          >
                            <ArrowUp className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveSlide(i, 1);
                            }}
                            aria-label="下移"
                            className="p-0.5 hover:text-white cursor-pointer"
                          >
                            <ArrowDown className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSlide(i);
                            }}
                            aria-label="删除"
                            className="p-0.5 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                      <div className="overflow-hidden rounded-lg border border-white/10">
                        <PptSlideCanvas
                          slide={s}
                          themeId={pptDeck.theme}
                          visualStyle={currentStyle}
                          slideIndex={i}
                          totalSlides={pptDeck.slides.length}
                          compact
                          deckTitle={pptDeck.name}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Center 6 Cols: Independent Scroll Direct-Edit 16:9 Canvas + Defense Companion Dock */}
            <div className="lg:col-span-6 space-y-3 lg:h-[calc(100vh-195px)] lg:overflow-y-auto lg:pr-1.5 overscroll-contain">
              {/* Canvas Top HUD Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 no-print">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-fg-secondary">
                  <Pencil className="w-3.5 h-3.5 text-[#e8d5ce]" />
                  <span>直接点击画布上的标题、正文、数据或表格即可原地修改</span>
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Document-Driven Requirement Coverage Checklist Pill */}
                  {pptDeck.requirementChecklist && pptDeck.requirementChecklist.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setReqChecklistOpen((v) => !v)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-all cursor-pointer",
                        reqChecklistOpen
                          ? "bg-emerald-400 text-black border-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.35)]"
                          : "bg-emerald-500/12 text-emerald-200 border-emerald-400/35 hover:bg-emerald-500/20"
                      )}
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>
                        要求达标 (
                        {pptDeck.requirementChecklist.filter((r) => r.status === "covered").length}/
                        {pptDeck.requirementChecklist.length})
                      </span>
                    </button>
                  )}

                  {/* Killer Feature Toggle: Judge 3-Second X-Ray Audit */}
                  <button
                    type="button"
                    onClick={() => setXrayMode((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-all cursor-pointer",
                      xrayMode
                        ? "bg-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.35)]"
                        : "bg-white/[0.05] text-amber-200 border-amber-300/30 hover:bg-amber-400/15"
                    )}
                  >
                    <ScanEye className="w-3.5 h-3.5" />
                    <span>评委 X 光体检 ({xrayAudit.clarityScore}分)</span>
                  </button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setFullscreen(true)}
                    className="h-7 px-2.5 text-xs gap-1"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>放映</span>
                  </Button>
                </div>
              </div>

              {/* Expandable Document Requirement Coverage Popover */}
              {reqChecklistOpen &&
                pptDeck.requirementChecklist &&
                pptDeck.requirementChecklist.length > 0 && (
                  <Card className="p-3.5 space-y-2.5 border border-emerald-400/30 bg-[#0d161b]/95 no-print">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <ClipboardCheck className="w-3.5 h-3.5 text-emerald-300" />
                          <span>文件要求覆盖自检（点击页码直达对应页）</span>
                        </span>
                        {pptDeck.sourceDocNames?.map((name) => (
                          <span
                            key={name}
                            className="rounded-md bg-sky-500/15 border border-sky-400/30 px-1.5 py-0.5 text-[10px] text-sky-200"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setReqChecklistOpen(false)}
                        className="text-xs text-fg-muted hover:text-white cursor-pointer"
                      >
                        收起
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {pptDeck.requirementChecklist.map((req) => {
                        const isCovered = req.status === "covered";
                        return (
                          <div
                            key={req.id}
                            className={cn(
                              "rounded-xl border px-2.5 py-2 space-y-1",
                              isCovered
                                ? "border-emerald-400/25 bg-black/25"
                                : "border-amber-400/35 bg-amber-500/10"
                            )}
                          >
                            <div className="flex items-start gap-1.5">
                              {isCovered ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                              )}
                              <span className="text-[11px] text-white leading-snug">
                                {req.requirement}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1 pl-5">
                              {req.coveredByPages.length > 0 ? (
                                req.coveredByPages.map((pageNum) => (
                                  <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => {
                                      const targetIdx = Math.max(
                                        0,
                                        Math.min(pptDeck.slides.length - 1, pageNum - 1)
                                      );
                                      setActiveSlideIdx(targetIdx);
                                    }}
                                    className="rounded bg-emerald-500/20 border border-emerald-400/35 px-1.5 py-0.5 text-[10px] font-mono text-emerald-200 hover:bg-emerald-400 hover:text-black transition-colors cursor-pointer"
                                  >
                                    P{pageNum}
                                  </button>
                                ))
                              ) : (
                                <span className="text-[10px] text-amber-200">待补充覆盖</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}

              {/* 16:9 Live WYSIWYG Editable Slide Canvas */}
              <div className="overflow-hidden rounded-2xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
                {currentSlide && (
                  <PptSlideCanvas
                    slide={currentSlide}
                    themeId={pptDeck.theme}
                    visualStyle={currentStyle}
                    slideIndex={safeIdx}
                    totalSlides={pptDeck.slides.length}
                    deckTitle={pptDeck.name}
                    editable
                    onPatchSlide={updateCurrentSlide}
                    xrayMode={xrayMode}
                    xrayPins={xrayAudit.pins}
                    onFixXrayPin={(hint) => {
                      setXrayMode(false);
                      void handleSendChatEdit(`请按评委 X 光批注修复本页：${hint}`);
                    }}
                  />
                )}
              </div>

              {/* Per-Slide Document Grounding Citation Pill */}
              {currentSlide?.sourceCitation && (
                <div className="flex items-center gap-2 rounded-xl border border-sky-400/25 bg-sky-500/[0.08] px-3 py-1.5 text-[11px] text-sky-100 no-print">
                  <BookOpen className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="font-semibold text-sky-200 shrink-0">本页原文溯源：</span>
                  <span className="truncate">{currentSlide.sourceCitation}</span>
                </div>
              )}

              {/* Pager Row */}
              <div className="flex items-center justify-between gap-2 no-print">
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                    disabled={safeIdx === 0}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-xs font-mono text-white/80 px-2">
                    第 {safeIdx + 1} / {pptDeck.slides.length} 页
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setActiveSlideIdx((i) => Math.min(pptDeck.slides.length - 1, i + 1))
                    }
                    disabled={safeIdx >= pptDeck.slides.length - 1}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>

                {undoSnapshot && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleUndoAiEdit}
                    className="gap-1.5 border-amber-300/35 text-amber-200 hover:bg-amber-400/15"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>撤回上一步修改</span>
                  </Button>
                )}
              </div>

              {/* KILLER FEATURE 2: DEFENSE-NATIVE COMPANION DOCK */}
              {currentSlide && defenseCompanion && (
                <Card className="p-4 space-y-3 no-print border-[#e8d5ce]/20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-[#e8d5ce]" />
                        答辩原生伴生舱（一页一讲稿 + 评委追问预埋）
                      </span>
                      <button
                        type="button"
                        onClick={() => setCompanionOpen((v) => !v)}
                        className="text-[11px] text-fg-muted hover:text-white cursor-pointer"
                      >
                        {companionOpen ? "收起" : "展开"}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {[
                        { id: "script" as const, label: "控时讲稿", icon: Mic },
                        { id: "qa" as const, label: "评委追问 (2)", icon: ShieldAlert },
                        {
                          id: "rag" as const,
                          label: `知识库佐证 (${defenseCompanion.ragCitations.length})`,
                          icon: BookOpen,
                        },
                      ].map((t) => {
                        const Icon = t.icon;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setCompanionOpen(true);
                              setCompanionTab(t.id);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] border cursor-pointer transition-all",
                              companionTab === t.id && companionOpen
                                ? "bg-white text-black border-white font-semibold"
                                : "bg-white/[0.04] text-white/75 border-white/10 hover:text-white"
                            )}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {companionOpen && (
                    <div className="space-y-2.5 pt-1">
                      {companionTab === "script" && (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-2">
                              <span className="text-fg-muted">
                                预算时长：
                                <strong className="font-mono text-white">
                                  {currentSlide.budgetSeconds}s
                                </strong>
                              </span>
                              <span className="text-fg-muted">
                                预计口述：
                                <strong
                                  className={cn(
                                    "font-mono",
                                    defenseCompanion.pacingStatus === "overtime"
                                      ? "text-rose-300"
                                      : "text-emerald-300"
                                  )}
                                >
                                  约 {defenseCompanion.estimatedSeconds}s
                                </strong>
                              </span>
                              <Badge
                                variant={
                                  defenseCompanion.pacingStatus === "overtime"
                                    ? "default"
                                    : "sky"
                                }
                              >
                                {defenseCompanion.pacingStatus === "overtime"
                                  ? "略超预算，建议精简"
                                  : "语速节奏健康"}
                              </Badge>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleAiGenerateDefenseCompanion}
                              disabled={generatingCompanion}
                              className="h-7 px-2.5 text-[11px] gap-1 border-[#e8d5ce]/30 text-[#e8d5ce]"
                            >
                              {generatingCompanion ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Wand2 className="w-3 h-3" />
                              )}
                              <span>AI 深度重写讲稿与押题</span>
                            </Button>
                          </div>
                          <textarea
                            rows={3}
                            value={defenseCompanion.speakerScript}
                            onChange={(e) =>
                              updateCurrentSlide((s) => ({
                                ...s,
                                speakerScript: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl bg-white/[0.04] border border-white/12 px-3 py-2 text-xs leading-relaxed text-white outline-none focus:border-[#e8d5ce]/50 resize-none"
                          />
                        </div>
                      )}

                      {companionTab === "qa" && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {defenseCompanion.judgeQuestions.map((q, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-1.5"
                            >
                              <div className="text-xs font-semibold text-amber-200">
                                评委追问 0{idx + 1}：{q.question}
                              </div>
                              <div className="text-[11px] text-fg-muted">
                                考察意图：{q.intent}
                              </div>
                              <div className="text-[11.5px] text-white/85 pt-1 border-t border-white/10">
                                <span className="text-[#e8d5ce] font-medium">高分防守：</span>
                                {q.defenseTip}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {companionTab === "rag" && (
                        <div className="space-y-2">
                          {defenseCompanion.ragCitations.length > 0 ? (
                            defenseCompanion.ragCitations.map((c, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl bg-white/[0.03] border border-white/10 p-3"
                              >
                                <div className="text-[11px] font-mono text-[#e8d5ce]">
                                  {c.label}
                                </div>
                                <p className="mt-1 text-xs text-white/80 leading-relaxed">
                                  {c.snippet}
                                </p>
                              </div>
                            ))
                          ) : (
                            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 text-xs text-fg-muted">
                              当前账号的个人知识库暂无匹配片段。可在工作台「项目知识库 (RAG)」上传项目文档或实验报告，系统将自动为每一页 PPT 匹配真实数据佐证。
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              )}
            </div>

            {/* Right 4 Cols: Independent Scroll Conversational AI Co-Editor / Element Fine-Tuning */}
            <Card className="lg:col-span-4 p-3.5 flex flex-col lg:h-[calc(100vh-195px)] overscroll-contain no-print">
              {/* Right Panel Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/[0.04] border border-white/10 p-1 mb-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setRightMode("chat")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-all cursor-pointer",
                    rightMode === "chat"
                      ? "bg-white text-black font-semibold"
                      : "text-fg-secondary hover:text-white"
                  )}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>AI 对话改稿</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightMode("elements")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-all cursor-pointer",
                    rightMode === "elements"
                      ? "bg-white text-black font-semibold"
                      : "text-fg-secondary hover:text-white"
                  )}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>版式与元素微调</span>
                </button>
              </div>

              {rightMode === "chat" ? (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Chat Message Stream */}
                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                    {chatMessages.map((m) => (
                      <div
                        key={m.id}
                        className={cn(
                          "rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                          m.role === "user"
                            ? "ml-6 bg-[#e8d5ce] text-black font-medium"
                            : "mr-4 bg-white/[0.05] border border-white/10 text-white/90"
                        )}
                      >
                        {m.slideIndex !== undefined && m.role === "user" && (
                          <div className="text-[10px] font-mono opacity-65 mb-0.5">
                            针对第 {m.slideIndex + 1} 页
                          </div>
                        )}
                        {m.content}
                      </div>
                    ))}
                    {chatRunning && (
                      <div className="mr-4 rounded-2xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5 text-xs text-[#e8d5ce] flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>AI 正在实时重排与改写第 {safeIdx + 1} 页...</span>
                      </div>
                    )}
                  </div>

                  {/* Quick Instruction Chips */}
                  <div className="pt-2.5 mt-2 border-t border-white/10 space-y-2 shrink-0">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_CHAT_PROMPTS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void handleSendChatEdit(q)}
                          disabled={chatRunning}
                          className="rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 px-2.5 py-1 text-[10.5px] text-white/80 text-left transition-colors cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendChatEdit();
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={`对第 ${safeIdx + 1} 页哪里不满意？直接告诉 AI...`}
                        className="flex-1 min-w-0 rounded-xl bg-white/[0.06] border border-white/14 px-3 py-2 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#e8d5ce]/55"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={chatRunning || !chatInput.trim()}
                        className="shrink-0 px-3"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </Button>
                    </form>
                  </div>
                </div>
              ) : (
                /* Elements & Layout Fine-Tuning Mode */
                currentSlide && (
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                    {/* 12 Layouts 1-Click Switcher */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-white flex items-center justify-between">
                        <span>一键切换本页版式</span>
                        <span className="text-[10.5px] font-mono text-[#e8d5ce]">18 种</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {ALL_LAYOUTS.map((lid) => {
                          const active = currentSlide.layout === lid;
                          return (
                            <button
                              key={lid}
                              type="button"
                              onClick={() => handleSwitchSlideLayout(lid)}
                              className={cn(
                                "rounded-lg px-2 py-1.5 text-[11px] border transition-all cursor-pointer truncate",
                                active
                                  ? "bg-white text-black border-white font-semibold"
                                  : "bg-white/[0.04] text-white/75 border-white/10 hover:border-white/30"
                              )}
                            >
                              {PPT_LAYOUT_LABELS[lid]}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Per-Slide Visual & Image Switcher */}
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>本页配图 / 矢量信息图</span>
                        </span>
                        <input
                          ref={slideImageInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleUploadCurrentSlideImage}
                          className="hidden"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => slideImageInputRef.current?.click()}
                            className="rounded-lg border border-sky-400/35 bg-sky-500/12 hover:bg-sky-500/20 px-2 py-0.5 text-[11px] text-sky-200 cursor-pointer"
                          >
                            上传截图
                          </button>
                          <button
                            type="button"
                            onClick={() => setVisualPickerOpen((v) => !v)}
                            className="rounded-lg border border-white/15 bg-white/[0.05] hover:border-[#e8d5ce]/45 px-2 py-0.5 text-[11px] text-white/85 cursor-pointer"
                          >
                            {visualPickerOpen ? "收起图库" : "挑内置图/矢量"}
                          </button>
                        </div>
                      </div>

                      {currentSlide.layout === "split-visual" && (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <span className="text-fg-muted">配图位置：</span>
                          {(["right", "left"] as const).map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() =>
                                updateCurrentSlide((s) => ({
                                  ...s,
                                  visual: { ...(s.visual || { kind: "stock" }), position: pos },
                                }))
                              }
                              className={cn(
                                "rounded-md px-2 py-0.5 border cursor-pointer",
                                (currentSlide.visual?.position || "right") === pos
                                  ? "bg-[#e8d5ce] text-black border-[#e8d5ce] font-semibold"
                                  : "bg-white/[0.04] text-white/75 border-white/12"
                              )}
                            >
                              {pos === "right" ? "左文右图" : "左图右文"}
                            </button>
                          ))}
                        </div>
                      )}

                      {visualPickerOpen && (
                        <div className="space-y-2 rounded-xl border border-white/10 bg-black/35 p-2.5">
                          <div className="grid grid-cols-3 gap-1.5">
                            {PPT_VISUAL_ASSETS.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => {
                                  updateCurrentSlide((s) => ({
                                    ...s,
                                    layout:
                                      s.layout === "split-visual" ||
                                      s.layout === "hero-image" ||
                                      s.layout === "mockup-showcase" ||
                                      s.layout === "visual-gallery" ||
                                      s.layout === "cover"
                                        ? s.layout
                                        : "split-visual",
                                    visual: {
                                      kind: "stock",
                                      assetId: a.id,
                                      caption: a.title,
                                      position:
                                        s.layout === "hero-image"
                                          ? "background"
                                          : s.visual?.position || "right",
                                    },
                                  }));
                                  triggerToast(`已切换本页配图为「${a.title}」`);
                                }}
                                className={cn(
                                  "rounded-lg overflow-hidden border text-left cursor-pointer",
                                  currentSlide.visual?.assetId === a.id
                                    ? "border-[#e8d5ce]"
                                    : "border-white/10 hover:border-white/35"
                                )}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={a.src} alt={a.title} className="w-full aspect-[16/9] object-cover" />
                                <div className="px-1 py-0.5 text-[9.5px] text-white truncate bg-black/60">
                                  {a.title}
                                </div>
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-1 pt-1 border-t border-white/10">
                            {PPT_DIAGRAM_CATALOG.map((d) => (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => {
                                  updateCurrentSlide((s) => ({
                                    ...s,
                                    layout:
                                      s.layout === "split-visual" || s.layout === "mockup-showcase"
                                        ? s.layout
                                        : "split-visual",
                                    visual: {
                                      kind: "diagram",
                                      diagramType: d.id,
                                      caption: d.label,
                                      position: s.visual?.position || "right",
                                    },
                                  }));
                                  triggerToast(`已切换为矢量信息图「${d.label}」`);
                                }}
                                className="rounded-md border border-white/12 bg-white/[0.05] hover:border-[#e8d5ce]/50 px-2 py-0.5 text-[10.5px] text-white/90 cursor-pointer"
                              >
                                {d.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSlide((s) => ({
                                  ...s,
                                  visual: { kind: "none" },
                                }))
                              }
                              className="rounded-md border border-rose-400/25 bg-rose-500/10 px-2 py-0.5 text-[10.5px] text-rose-200 cursor-pointer"
                            >
                              移除配图
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Dynamic Data Controls for Chart / Comparison / Timeline / Arch */}
                    {(currentSlide.layout === "chart-bar" ||
                      currentSlide.layout === "chart-advanced") && (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#e8d5ce]">
                            <BarChart3 className="w-3.5 h-3.5" />
                            图表类型与数据项
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentSlide((s) => ({
                                ...s,
                                chartData: [
                                  ...(s.chartData || []),
                                  { label: "新指标", value: 85, unit: "%" },
                                ],
                              }))
                            }
                            className="text-[11px] text-[#e8d5ce] hover:underline cursor-pointer"
                          >
                            + 加一条
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {(
                            [
                              { id: "bar", label: "柱状图" },
                              { id: "line", label: "折线趋势" },
                              { id: "radar", label: "雷达图" },
                              { id: "donut", label: "环形占比" },
                            ] as { id: SlideChartType; label: string }[]
                          ).map((ct) => (
                            <button
                              key={ct.id}
                              type="button"
                              onClick={() =>
                                updateCurrentSlide((s) => ({
                                  ...s,
                                  layout: ct.id === "bar" ? "chart-bar" : "chart-advanced",
                                  chartType: ct.id,
                                }))
                              }
                              className={cn(
                                "rounded-md px-2 py-0.5 text-[10.5px] border cursor-pointer",
                                (currentSlide.chartType || (currentSlide.layout === "chart-bar" ? "bar" : "line")) === ct.id
                                  ? "bg-white text-black border-white font-semibold"
                                  : "bg-white/[0.04] text-white/75 border-white/12"
                              )}
                            >
                              {ct.label}
                            </button>
                          ))}
                        </div>
                        {(currentSlide.chartData || []).map((d, i) => (
                          <div key={i} className="grid grid-cols-12 gap-1.5 items-center">
                            <input
                              value={d.label}
                              onChange={(e) =>
                                updateCurrentSlide((s) => ({
                                  ...s,
                                  chartData: (s.chartData || []).map((x, idx) =>
                                    idx === i ? { ...x, label: e.target.value } : x
                                  ),
                                }))
                              }
                              className="col-span-5 rounded-lg bg-white/[0.05] border border-white/10 px-2 py-1 text-xs text-white outline-none"
                            />
                            <input
                              type="number"
                              value={d.value}
                              onChange={(e) =>
                                updateCurrentSlide((s) => ({
                                  ...s,
                                  chartData: (s.chartData || []).map((x, idx) =>
                                    idx === i ? { ...x, value: Number(e.target.value) || 0 } : x
                                  ),
                                }))
                              }
                              className="col-span-4 rounded-lg bg-white/[0.05] border border-white/10 px-2 py-1 text-xs font-mono text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSlide((s) => ({
                                  ...s,
                                  chartData: (s.chartData || []).filter((_, idx) => idx !== i),
                                }))
                              }
                              className="col-span-3 flex justify-center text-white/40 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {currentSlide.layout === "comparison" && (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#e8d5ce]">
                            <Table2 className="w-3.5 h-3.5" />
                            对比矩阵行（画布上可直接点格改字）
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentSlide((s) => ({
                                ...s,
                                tableRows: [
                                  ...(s.tableRows || []),
                                  { dimension: "新增维度", before: "传统做法", after: "本方案突破" },
                                ],
                              }))
                            }
                            className="text-[11px] text-[#e8d5ce] hover:underline cursor-pointer"
                          >
                            + 加一行
                          </button>
                        </div>
                      </div>
                    )}

                    {currentSlide.layout === "timeline" && (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#e8d5ce]">
                            <Clock className="w-3.5 h-3.5" />
                            时间轴节点（画布上可直接点改）
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentSlide((s) => ({
                                ...s,
                                timelineSteps: [
                                  ...(s.timelineSteps || []),
                                  { phase: "新阶段", title: "新节点", detail: "关键成果描述" },
                                ].slice(0, 4),
                              }))
                            }
                            className="text-[11px] text-[#e8d5ce] hover:underline cursor-pointer"
                          >
                            + 加节点
                          </button>
                        </div>
                      </div>
                    )}

                    {currentSlide.layout === "split-arch" && (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#e8d5ce]">
                            <GitBranch className="w-3.5 h-3.5" />
                            架构层级节点（画布上可直接点改）
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentSlide((s) => ({
                                ...s,
                                archNodes: [...(s.archNodes || []), "新增架构层"].slice(0, 4),
                              }))
                            }
                            className="text-[11px] text-[#e8d5ce] hover:underline cursor-pointer"
                          >
                            + 加层级
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Quick Add/Remove Bullets & Metrics */}
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">要点条数 ({currentSlide.bullets.length})</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              bullets: [...s.bullets, "点击画布直接编辑这条新增要点"],
                            }))
                          }
                          className="text-[11px] text-[#e8d5ce] hover:underline cursor-pointer"
                        >
                          + 加一条要点
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">指标卡数 ({currentSlide.metrics.length})</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              metrics: [...s.metrics, { value: "99%", label: "点击修改" }].slice(0, 4),
                            }))
                          }
                          className="text-[11px] text-[#e8d5ce] hover:underline cursor-pointer"
                        >
                          + 加一张指标卡
                        </button>
                      </div>
                      <div className="pt-2">
                        <label className="block text-[11px] text-fg-muted mb-1">
                          本页预算时长（秒，联动答辩伴生舱控时）
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={240}
                          value={currentSlide.budgetSeconds}
                          onChange={(e) =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              budgetSeconds: Math.max(10, Number(e.target.value) || 30),
                            }))
                          }
                          className="w-full rounded-lg bg-white/[0.05] border border-white/12 px-2.5 py-1.5 text-xs font-mono text-white outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: 10 DISTINCT 15-SLIDE STRUCTURAL TEMPLATES */}
      {activeTab === "templates" && (
        <div className="space-y-4 no-print">
          <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {templateCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTplCategory(cat)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs transition-all cursor-pointer border",
                    tplCategory === cat
                      ? "bg-white text-black border-white font-semibold"
                      : "bg-white/[0.04] text-white/75 border-white/10 hover:border-white/30"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-fg-muted mr-1">实时试换配色：</span>
              <button
                type="button"
                onClick={() => setPreviewThemeOverride(null)}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] border cursor-pointer",
                  previewThemeOverride === null
                    ? "bg-[#e8d5ce] text-black border-[#e8d5ce] font-semibold"
                    : "bg-white/[0.04] text-white/70 border-white/10"
                )}
              >
                模板原配
              </button>
              {ALL_THEMES.slice(0, 7).map((tid) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setPreviewThemeOverride(tid)}
                  title={PPT_THEMES[tid].label}
                  className={cn(
                    "h-5 w-5 rounded-full border-2 transition-transform cursor-pointer",
                    previewThemeOverride === tid
                      ? "border-white scale-110"
                      : "border-white/25 hover:scale-105"
                  )}
                  style={{ backgroundColor: `#${PPT_THEMES[tid].hex.accent}` }}
                />
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredPresets.map((tpl) => {
              const effectiveTheme = previewThemeOverride ?? tpl.theme;
              const styleMeta =
                DECK_VISUAL_STYLES[tpl.visualStyle ?? "bento-tech"];
              return (
                <Card
                  key={tpl.id}
                  className="p-3.5 flex flex-col justify-between gap-3 hover:border-white/25 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="overflow-hidden rounded-xl border border-white/10">
                      <PptSlideCanvas
                        slide={tpl.slides[0]}
                        themeId={effectiveTheme}
                        visualStyle={tpl.visualStyle}
                        slideIndex={0}
                        totalSlides={tpl.slides.length}
                        compact
                        deckTitle={tpl.name}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[tpl.slides[3], tpl.slides[6], tpl.slides[10]]
                        .filter(Boolean)
                        .map((innerSlide, idx) => (
                          <div
                            key={innerSlide.id}
                            className="overflow-hidden rounded-md border border-white/10"
                          >
                            <PptSlideCanvas
                              slide={innerSlide}
                              themeId={effectiveTheme}
                              visualStyle={tpl.visualStyle}
                              slideIndex={idx + 1}
                              totalSlides={tpl.slides.length}
                              compact
                              deckTitle={tpl.name}
                            />
                          </div>
                        ))}
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="sky">{tpl.category}</Badge>
                        <span className="text-[11px] font-mono text-[#e8d5ce]">
                          {styleMeta.label} · {tpl.slides.length} 页
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-white line-clamp-1">
                        {tpl.name}
                      </h3>
                      <p className="mt-1 text-xs text-fg-muted line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        const applied: PptDeckTemplate = {
                          ...JSON.parse(JSON.stringify(tpl)),
                          theme: effectiveTheme,
                        };
                        savePptToLibrary(applied);
                        setActiveSlideIdx(0);
                        setActiveTab("canvas");
                        triggerToast(`已套用「${tpl.name}」并进入共创画布`);
                      }}
                    >
                      使用此 15 页模板
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleExportNativePptx({
                          ...tpl,
                          theme: effectiveTheme,
                        })
                      }
                      title="直接导出原生 .pptx"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SAVED PPT LIBRARY */}
      {activeTab === "library" && (
        <div className="space-y-4 no-print">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">我的 PPT 库（当前账号独立保存）</h2>
              <p className="text-xs text-fg-secondary mt-0.5">
                所有保存的 PPT 均按账号隔离存储，选中任意一份即可同步至工作台与演练舞台。
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => handleSaveToLibrary(true)}>
                <Save className="w-3.5 h-3.5 mr-1.5" />
                将当前 PPT 存为新版本
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAiModalOpen(true)}
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                AI 新建 15 页 PPT
              </Button>
            </div>
          </Card>

          {savedPpts.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <FolderOpen className="w-10 h-10 mx-auto text-white/30" />
              <div className="text-sm font-semibold text-white">
                当前账号的 PPT 库暂无已保存文稿
              </div>
              <p className="text-xs text-fg-muted max-w-md mx-auto">
                保存当前课件或新建一份 PPT。
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {savedPpts.map((item) => {
                const isActive = item.id === activeLibraryPptId;
                return (
                  <Card
                    key={item.id}
                    className={cn(
                      "p-3.5 flex flex-col justify-between gap-3 transition-all",
                      isActive && "border-[#e8d5ce]/55 bg-[#e8d5ce]/[0.04]"
                    )}
                  >
                    <div className="space-y-2.5">
                      <div className="overflow-hidden rounded-xl border border-white/10">
                        <PptSlideCanvas
                          slide={item.deck.slides[0]}
                          themeId={item.deck.theme}
                          visualStyle={item.deck.visualStyle}
                          slideIndex={0}
                          totalSlides={item.deck.slides.length}
                          compact
                          deckTitle={item.name}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {isActive && <Badge variant="sky">当前编辑中</Badge>}
                          <Badge variant="default">{item.slideCount} 页</Badge>
                        </div>
                        <span className="text-[11px] font-mono text-fg-muted">
                          更新于 {item.updatedAt}
                        </span>
                      </div>

                      {renamingId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            className="flex-1 rounded-lg bg-white/10 border border-white/20 px-2.5 py-1 text-xs text-white outline-none"
                          />
                          <Button
                            size="sm"
                            onClick={() => {
                              renamePptInLibrary(item.id, renameDraft);
                              setRenamingId(null);
                              triggerToast("PPT 已重命名");
                            }}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="text-sm font-bold text-white truncate">
                          {item.name}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                      <Button
                        size="sm"
                        variant={isActive ? "outline" : "default"}
                        className="flex-1"
                        onClick={() => {
                          setActiveLibraryPpt(item.id);
                          setActiveSlideIdx(0);
                          setActiveTab("canvas");
                          triggerToast(`已切换至「${item.name}」`);
                        }}
                      >
                        {isActive ? "继续共创" : "设为当前并编辑"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        title="重命名"
                        onClick={() => {
                          setRenamingId(item.id);
                          setRenameDraft(item.name);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        title="复制副本"
                        onClick={() => {
                          duplicatePptInLibrary(item.id);
                          triggerToast("已复制 PPT 副本");
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        title="导出原生 .pptx"
                        onClick={() => handleExportNativePptx(item.deck)}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        title="删除"
                        onClick={() => {
                          deletePptFromLibrary(item.id);
                          triggerToast("已从我的 PPT 库删除");
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FOLDED LEGACY ORIGINAL .PPTX COMPATIBILITY LIBRARY */}
      {activeTab === "legacy-pptx" && (
        <div className="space-y-4 no-print">
          {selectedLegacyTpl ? (
            <OriginalPptEditor
              template={selectedLegacyTpl}
              onBack={() => setSelectedLegacyTpl(null)}
            />
          ) : (
            <>
              <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-white">
                    原版 .pptx 模板
                  </h2>
                  <p className="text-xs text-fg-muted mt-0.5">
                    选择模板，预览或编辑原文件。
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["全部", ...REAL_PPT_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLegacyCategory(cat)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs border cursor-pointer",
                        legacyCategory === cat
                          ? "bg-white text-black border-white font-semibold"
                          : "bg-white/[0.04] text-white/75 border-white/10"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </Card>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {filteredLegacyTemplates.slice(0, 16).map((tpl) => (
                  <Card
                    key={tpl.id}
                    className="p-3 flex flex-col justify-between gap-2.5 hover:border-white/25 transition-all"
                  >
                    <div>
                      <Badge variant="default">{tpl.category}</Badge>
                      <div className="mt-2 text-xs font-semibold text-white line-clamp-2">
                        {tpl.title}
                      </div>
                      <div className="mt-1 text-[11px] font-mono text-fg-muted">
                        {tpl.slideCount} 页 · {tpl.fileSize}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedLegacyTpl(tpl)}
                    >
                      打开原版改字编辑
                    </Button>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* VISUAL STYLE & PALETTE PICKER MODAL (LIVE MINIATURES - NEVER BLIND PILLS!) */}
      {stylePickerOpen && currentSlide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md no-print">
          <div className="w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-3xl bg-[#131117] border border-white/15 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">
                  可视化切换 10 套视觉骨架 & 10 套独立配色
                </h2>
                <p className="text-xs text-fg-muted mt-0.5">
                  预览版式并选择一个模板。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStylePickerOpen(false)}
                className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 10 Color Palettes */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-white mr-1">全局配色：</span>
              {ALL_THEMES.map((tid) => {
                const t = PPT_THEMES[tid];
                const active = pptDeck.theme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setPptDeck((prev) => ({ ...prev, theme: tid }))}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs border cursor-pointer transition-all",
                      active
                        ? "bg-white text-black border-white font-semibold"
                        : "bg-white/[0.04] text-white/80 border-white/12 hover:border-white/30"
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/20"
                      style={{ backgroundColor: `#${t.hex.accent}` }}
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 10 Live Miniature Visual Skeleton Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {ALL_STYLES.map((sid) => {
                const st = DECK_VISUAL_STYLES[sid];
                const active = currentStyle === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      setPptDeck((prev) => ({ ...prev, visualStyle: sid }));
                      triggerToast(`已切换视觉骨架为「${st.label}」`);
                    }}
                    className={cn(
                      "rounded-2xl p-2 border text-left transition-all cursor-pointer space-y-1.5",
                      active
                        ? "border-[#e8d5ce] bg-[#e8d5ce]/12"
                        : "border-white/10 bg-white/[0.02] hover:border-white/30"
                    )}
                  >
                    <div className="overflow-hidden rounded-lg border border-white/10">
                      <PptSlideCanvas
                        slide={currentSlide}
                        themeId={pptDeck.theme}
                        visualStyle={sid}
                        slideIndex={safeIdx}
                        totalSlides={pptDeck.slides.length}
                        compact
                        deckTitle={pptDeck.name}
                      />
                    </div>
                    <div className="text-xs font-semibold text-white truncate">
                      {st.label}
                    </div>
                    <div className="text-[10px] text-fg-muted line-clamp-1">
                      {st.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MERGED AI OUTLINE-FIRST GENERATOR MODAL (WITH LIVE VISUAL STYLE THUMBNAILS!) */}
      {aiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/78 backdrop-blur-md no-print">
          <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#131117] border border-white/15 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#e8d5ce]" />
                  AI 大纲先行 · 一键生成多版式 15 页 PPT
                </h2>
                <p className="text-xs text-fg-muted mt-0.5">
                  可视化挑选视觉骨架与配色，微调右侧逐页大纲，生成后直接进入共创画布点字编辑与对话精修
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Topic + Visual Style Thumbnails + Theme Dots */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <label className="block text-xs text-fg-muted mb-1.5">
                    演示主题 / 课题名称
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={aiTopic}
                      onChange={(e) => setAiTopic(e.target.value)}
                      placeholder="例如：基于多模态 AI 的高校求职与答辩实训平台"
                      className="flex-1 rounded-xl bg-white/[0.06] border border-white/12 px-3.5 py-2 text-sm text-white outline-none focus:border-[#e8d5ce]/50"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setOutlineDraft(buildDefaultOutline(aiTopic || "项目答辩", aiPageCount))
                      }
                    >
                      刷新大纲
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-fg-muted mb-1.5">
                    目标页数（{aiPageCount} 页）
                  </label>
                  <input
                    type="range"
                    min={8}
                    max={15}
                    value={aiPageCount}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      setAiPageCount(n);
                      setOutlineDraft(buildDefaultOutline(aiTopic || "项目答辩", n));
                    }}
                    className="w-full accent-[#e8d5ce]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-fg-muted mb-1.5">
                    选择全局配色主题
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_THEMES.map((tid) => (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => setAiTheme(tid)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] border cursor-pointer",
                          aiTheme === tid
                            ? "bg-white text-black border-white font-semibold"
                            : "bg-white/[0.04] text-white/75 border-white/10"
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: `#${PPT_THEMES[tid].hex.accent}` }}
                        />
                        <span>{PPT_THEMES[tid].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-fg-muted mb-1.5">
                    可视化挑选视觉骨架（点击缩略图即选）
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {ALL_STYLES.map((sid) => {
                      const st = DECK_VISUAL_STYLES[sid];
                      const active = aiStyle === sid;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => setAiStyle(sid)}
                          className={cn(
                            "rounded-xl p-1.5 border text-left cursor-pointer transition-all space-y-1",
                            active
                              ? "border-[#e8d5ce] bg-[#e8d5ce]/14"
                              : "border-white/10 bg-white/[0.02] hover:border-white/30"
                          )}
                        >
                          <div className="overflow-hidden rounded-md border border-white/10">
                            <PptSlideCanvas
                              slide={PRESET_PPT_TEMPLATES[0].slides[0]}
                              themeId={aiTheme}
                              visualStyle={sid}
                              slideIndex={0}
                              totalSlides={15}
                              compact
                              deckTitle={aiTopic || "演示预览"}
                            />
                          </div>
                          <div className="text-[10.5px] font-semibold text-white truncate">
                            {st.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Editable Outline */}
              <div className="lg:col-span-6 flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    逐页大纲规划（共 {outlineDraft.length} 页）
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setOutlineDraft((prev) => [
                        ...prev,
                        {
                          id: `outline-${Date.now()}`,
                          title: "新增自定义页",
                          layout: "bento-grid",
                          note: "自定义核心论点",
                        },
                      ])
                    }
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    加一页
                  </Button>
                </div>
                <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                  {outlineDraft.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-12 gap-1.5 items-center rounded-xl bg-white/[0.03] border border-white/10 p-2"
                    >
                      <span className="col-span-1 font-mono text-[11px] text-[#e8d5ce]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <input
                        value={item.title}
                        onChange={(e) =>
                          setOutlineDraft((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, title: e.target.value } : x
                            )
                          )
                        }
                        className="col-span-6 rounded-lg bg-white/[0.05] border border-white/10 px-2 py-1 text-xs text-white outline-none"
                      />
                      <select
                        value={item.layout}
                        onChange={(e) =>
                          setOutlineDraft((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, layout: e.target.value as SlideLayoutType }
                                : x
                            )
                          )
                        }
                        className="col-span-4 rounded-lg bg-[#1c1a20] border border-white/12 px-2 py-1 text-[11px] text-white outline-none"
                      >
                        {ALL_LAYOUTS.map((lid) => (
                          <option key={lid} value={lid} className="bg-[#0d1322] text-white">
                            {PPT_LAYOUT_LABELS[lid]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setOutlineDraft((prev) =>
                            prev.length > 4 ? prev.filter((_, i) => i !== idx) : prev
                          )
                        }
                        className="col-span-1 flex justify-center text-white/40 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <Button
                  className="w-full gap-2"
                  onClick={handleGenerateFromOutline}
                  disabled={generatingDeck}
                >
                  {generatingDeck ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {generatingDeck
                      ? `正在生成 ${outlineDraft.length} 页多版式 PPT...`
                      : `一键生成 ${outlineDraft.length} 页 PPT 并进入共创画布`}
                  </span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Presentation Overlay */}
      {fullscreen && currentSlide && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-[1440px]">
            <PptSlideCanvas
              slide={currentSlide}
              themeId={pptDeck.theme}
              visualStyle={currentStyle}
              slideIndex={safeIdx}
              totalSlides={pptDeck.slides.length}
              deckTitle={pptDeck.name}
            />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-xs font-mono text-white/80">
              {safeIdx + 1} / {pptDeck.slides.length}（方向键翻页 · Esc 退出）
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setActiveSlideIdx((i) => Math.min(pptDeck.slides.length - 1, i + 1))
              }
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setFullscreen(false)}
            >
              <Minimize2 className="w-4 h-4 mr-1" />
              退出全屏
            </Button>
          </div>
        </div>
      )}

      {/* Print-only Full Deck Export View */}
      <div className="hidden print:block space-y-6">
        {pptDeck.slides.map((s, idx) => (
          <div key={s.id} className="break-after-page">
            <PptSlideCanvas
              slide={s}
              themeId={pptDeck.theme}
              visualStyle={currentStyle}
              slideIndex={idx}
              totalSlides={pptDeck.slides.length}
              deckTitle={pptDeck.name}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
