export type PptThemeId =
  | "ceramic-minimal"
  | "tsinghua-indigo"
  | "aurora-obsidian"
  | "titanium-violet"
  | "emerald-glass"
  | "terracotta-warm"
  | "cyber-cyan"
  | "swiss-crimson"
  | "nordic-slate"
  | "champagne-ivory";

export type DeckVisualStyle =
  | "bento-tech"
  | "academic-twocol"
  | "apple-keynote"
  | "mckinsey-data"
  | "engineering-blueprint"
  | "timeline-narrative"
  | "editorial-magazine"
  | "swiss-grid"
  | "bauhaus-cards"
  | "gallery-spotlight";

export type SlideLayoutType =
  | "cover"
  | "section-divider"
  | "toc-roadmap"
  | "bento-grid"
  | "timeline"
  | "chart-bar"
  | "split-arch"
  | "comparison"
  | "three-cards"
  | "funnel-pyramid"
  | "metrics"
  | "quote-closing"
  | "split-visual"
  | "hero-image"
  | "mockup-showcase"
  | "visual-gallery"
  | "quadrant-matrix"
  | "chart-advanced";

export type SlideVisualKind = "stock" | "upload" | "diagram" | "none";

export type SlideDiagramType =
  | "architecture-layers"
  | "flywheel-loop"
  | "workflow-pipeline"
  | "neural-network"
  | "shield-security"
  | "growth-rocket";

export type SlideChartType = "bar" | "line" | "radar" | "donut";

export interface SlideVisualGalleryItem {
  assetId?: string;
  imageUrl?: string;
  caption: string;
  tag?: string;
}

export interface SlideVisualSlot {
  kind: SlideVisualKind;
  /** Curated stock asset ID from PPT_VISUAL_ASSETS (e.g. "ai-neural-core") */
  assetId?: string;
  /** Direct local path (/media/ppt/...) or compressed user data URL */
  imageUrl?: string;
  /** Vector concept infographic type when kind === "diagram" */
  diagramType?: SlideDiagramType;
  caption?: string;
  position?: "right" | "left" | "background" | "top";
  gallery?: SlideVisualGalleryItem[];
}

export interface SlideQuadrantPoint {
  label: string;
  /** 0..100 horizontal score */
  x: number;
  /** 0..100 vertical score */
  y: number;
  highlight?: boolean;
}

export interface SlideQuadrantConfig {
  xAxisLabel: string;
  yAxisLabel: string;
  quadrantLabels?: [string, string, string, string];
  points: SlideQuadrantPoint[];
}

export interface SlideChartDatum {
  label: string;
  value: number;
  unit?: string;
}

export interface SlideTableRow {
  dimension: string;
  before: string;
  after: string;
}

export interface SlideTimelineStep {
  phase: string;
  title: string;
  detail: string;
}

export interface SlideJudgeQuestion {
  question: string;
  intent: string;
  defenseTip: string;
}

export interface PptSlideItem {
  id: string;
  layout: SlideLayoutType;
  eyebrow: string;
  title: string;
  subtitle: string;
  bullets: string[];
  polishedBullets?: string[];
  metrics: { value: string; label: string }[];
  chartData?: SlideChartDatum[];
  chartType?: SlideChartType;
  tableRows?: SlideTableRow[];
  timelineSteps?: SlideTimelineStep[];
  archNodes?: string[];
  visual?: SlideVisualSlot;
  quadrant?: SlideQuadrantConfig;
  quoteAuthor?: string;
  speakerScript?: string;
  judgeQuestions?: SlideJudgeQuestion[];
  ragCitations?: string[];
  /** Document provenance citation when generated from uploaded file(s) */
  sourceCitation?: string;
  budgetSeconds: number;
}

export interface DeckRequirementCheckItem {
  id: string;
  requirement: string;
  weightOrHint?: string;
  sourceRef?: string;
  coveredByPages: number[];
  status: "covered" | "partial" | "missing";
}

export interface PptDeckTemplate {
  id: string;
  category: string;
  name: string;
  description?: string;
  visualStyle?: DeckVisualStyle;
  theme: PptThemeId;
  slides: PptSlideItem[];
  /** Uploaded source file names & live requirement coverage audit when created from documents */
  sourceDocNames?: string[];
  requirementChecklist?: DeckRequirementCheckItem[];
}

export interface PptThemeStyle {
  id: PptThemeId;
  label: string;
  slideBg: string;
  isLight?: boolean;
  accentBar: string;
  accentText: string;
  pillBg: string;
  pillText: string;
  cardBg: string;
  titleColor: string;
  bodyColor: string;
  mutedColor: string;
  dividerColor: string;
  orbGlow: string;
  // Exact Hex palette for native PptxGenJS export & SVG charts
  hex: {
    bg: string;
    surface: string;
    accent: string;
    accentSoft: string;
    title: string;
    body: string;
    muted: string;
    border: string;
  };
}

export interface DeckVisualStyleMeta {
  id: DeckVisualStyle;
  label: string;
  tagline: string;
  badge: string;
  cardRadius: string;
  headingTracking: string;
  pattern: "none" | "dots" | "grid" | "diagonal" | "frame";
}

export const DECK_VISUAL_STYLES: Record<DeckVisualStyle, DeckVisualStyleMeta> = {
  "bento-tech": {
    id: "bento-tech",
    label: "Bento 科技网格",
    tagline: "大小卡片错落排布、强信息密度与现代感",
    badge: "BENTO",
    cardRadius: "rounded-2xl",
    headingTracking: "tracking-tight",
    pattern: "dots",
  },
  "academic-twocol": {
    id: "academic-twocol",
    label: "学术双栏严谨风",
    tagline: "顶部色带、章节编号与清晰双栏论证结构",
    badge: "ACADEMIC",
    cardRadius: "rounded-lg",
    headingTracking: "tracking-normal",
    pattern: "none",
  },
  "apple-keynote": {
    id: "apple-keynote",
    label: "Apple Keynote 极简",
    tagline: "大留白、大字号视觉焦点与电影级聚光层次",
    badge: "KEYNOTE",
    cardRadius: "rounded-3xl",
    headingTracking: "tracking-tight",
    pattern: "none",
  },
  "mckinsey-data": {
    id: "mckinsey-data",
    label: "麦肯锡咨询报表风",
    tagline: "结论先行标题、强数据图表与决策对比矩阵",
    badge: "CONSULTING",
    cardRadius: "rounded-md",
    headingTracking: "tracking-normal",
    pattern: "frame",
  },
  "engineering-blueprint": {
    id: "engineering-blueprint",
    label: "工程蓝图架构风",
    tagline: "精密网格底纹、模块流水线与等宽技术标签",
    badge: "BLUEPRINT",
    cardRadius: "rounded-xl",
    headingTracking: "tracking-tight",
    pattern: "grid",
  },
  "timeline-narrative": {
    id: "timeline-narrative",
    label: "时间轴叙事演进风",
    tagline: "强调阶段递进、成长轨迹与复盘节点串联",
    badge: "TIMELINE",
    cardRadius: "rounded-2xl",
    headingTracking: "tracking-normal",
    pattern: "dots",
  },
  "editorial-magazine": {
    id: "editorial-magazine",
    label: "杂志非对称分屏风",
    tagline: "左侧大标题锚定、右侧高质感内容流非对称构图",
    badge: "EDITORIAL",
    cardRadius: "rounded-xl",
    headingTracking: "tracking-tight",
    pattern: "diagonal",
  },
  "swiss-grid": {
    id: "swiss-grid",
    label: "瑞士国际网格极简",
    tagline: "克制留白、硬朗分割线与强烈比例秩序感",
    badge: "SWISS",
    cardRadius: "rounded-none",
    headingTracking: "tracking-tight",
    pattern: "frame",
  },
  "bauhaus-cards": {
    id: "bauhaus-cards",
    label: "包豪斯几何模块风",
    tagline: "高辨识度几何色块、编号徽章与活力校园视觉",
    badge: "BAUHAUS",
    cardRadius: "rounded-2xl",
    headingTracking: "tracking-normal",
    pattern: "diagonal",
  },
  "gallery-spotlight": {
    id: "gallery-spotlight",
    label: "画廊作品集焦点风",
    tagline: "作品展示优先、策展级边框与视觉故事感",
    badge: "GALLERY",
    cardRadius: "rounded-3xl",
    headingTracking: "tracking-tight",
    pattern: "none",
  },
};

export const PPT_THEMES: Record<PptThemeId, PptThemeStyle> = {
  "ceramic-minimal": {
    id: "ceramic-minimal",
    label: "国金科技白",
    isLight: true,
    slideBg: "bg-gradient-to-br from-[#ffffff] via-[#f8fafc] to-[#eff4fb]",
    accentBar: "bg-[#1e3a8a]",
    accentText: "text-[#1e3a8a]",
    pillBg: "bg-[#1e3a8a]/[0.08] border border-[#1e3a8a]/20",
    pillText: "text-[#1e3a8a]",
    cardBg: "bg-white border border-slate-200/90 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.08)]",
    titleColor: "text-slate-950",
    bodyColor: "text-slate-700",
    mutedColor: "text-slate-500",
    dividerColor: "border-slate-200",
    orbGlow: "radial-gradient(circle at 90% 10%, rgba(30,58,138,0.08), transparent 55%)",
    hex: {
      bg: "F8FAFC",
      surface: "FFFFFF",
      accent: "1E3A8A",
      accentSoft: "DBEAFE",
      title: "0F172A",
      body: "334155",
      muted: "64748B",
      border: "E2E8F0",
    },
  },
  "tsinghua-indigo": {
    id: "tsinghua-indigo",
    label: "学术深蓝",
    slideBg: "bg-gradient-to-br from-[#0f172a] via-[#172554] to-[#0b132b]",
    accentBar: "bg-[#f59e0b]",
    accentText: "text-[#fbbf24]",
    pillBg: "bg-white/10 border border-white/20",
    pillText: "text-sky-200",
    cardBg: "bg-white/[0.07] border border-white/[0.14]",
    titleColor: "text-white",
    bodyColor: "text-slate-200",
    mutedColor: "text-slate-400",
    dividerColor: "border-white/15",
    orbGlow: "radial-gradient(circle at 86% 18%, rgba(56,189,248,0.16), transparent 55%)",
    hex: {
      bg: "0F172A",
      surface: "1E293B",
      accent: "F59E0B",
      accentSoft: "334155",
      title: "FFFFFF",
      body: "E2E8F0",
      muted: "94A3B8",
      border: "334155",
    },
  },
  "aurora-obsidian": {
    id: "aurora-obsidian",
    label: "曜石鎏金",
    slideBg: "bg-gradient-to-br from-[#141216] via-[#211b22] to-[#0d0b0e]",
    accentBar: "bg-[#e8d5ce]",
    accentText: "text-[#e8d5ce]",
    pillBg: "bg-white/10 border border-white/20",
    pillText: "text-[#f3e5df]",
    cardBg: "bg-white/[0.06] border border-white/[0.13]",
    titleColor: "text-white",
    bodyColor: "text-[#e4dee2]",
    mutedColor: "text-[#a49ca2]",
    dividerColor: "border-white/14",
    orbGlow: "radial-gradient(circle at 85% 18%, rgba(232,213,206,0.14), transparent 55%)",
    hex: {
      bg: "141216",
      surface: "211B22",
      accent: "E8D5CE",
      accentSoft: "332B34",
      title: "FFFFFF",
      body: "E4DEE2",
      muted: "A49CA2",
      border: "38313A",
    },
  },
  "titanium-violet": {
    id: "titanium-violet",
    label: "清华学术紫",
    isLight: true,
    slideBg: "bg-gradient-to-br from-[#ffffff] via-[#faf8ff] to-[#f3effa]",
    accentBar: "bg-[#660874]",
    accentText: "text-[#660874]",
    pillBg: "bg-[#660874]/[0.08] border border-[#660874]/20",
    pillText: "text-[#660874]",
    cardBg: "bg-white border border-purple-200/70 shadow-[0_6px_20px_-8px_rgba(102,8,116,0.08)]",
    titleColor: "text-zinc-950",
    bodyColor: "text-zinc-700",
    mutedColor: "text-zinc-500",
    dividerColor: "border-purple-200/70",
    orbGlow: "radial-gradient(circle at 88% 12%, rgba(102,8,116,0.07), transparent 55%)",
    hex: {
      bg: "FAF8FF",
      surface: "FFFFFF",
      accent: "660874",
      accentSoft: "F3E8FF",
      title: "18181B",
      body: "3F3F46",
      muted: "71717A",
      border: "E9D5FF",
    },
  },
  "emerald-glass": {
    id: "emerald-glass",
    label: "翡翠森境",
    slideBg: "bg-gradient-to-br from-[#06201b] via-[#0b3029] to-[#051613]",
    accentBar: "bg-[#34d399]",
    accentText: "text-[#6ee7b7]",
    pillBg: "bg-emerald-400/15 border border-emerald-300/25",
    pillText: "text-emerald-200",
    cardBg: "bg-white/[0.06] border border-emerald-200/15",
    titleColor: "text-white",
    bodyColor: "text-emerald-50/90",
    mutedColor: "text-emerald-200/65",
    dividerColor: "border-emerald-200/15",
    orbGlow: "radial-gradient(circle at 84% 16%, rgba(52,211,153,0.16), transparent 55%)",
    hex: {
      bg: "06201B",
      surface: "0E332B",
      accent: "34D399",
      accentSoft: "134E4A",
      title: "FFFFFF",
      body: "D1FAE5",
      muted: "6EE7B7",
      border: "1F4D42",
    },
  },
  "terracotta-warm": {
    id: "terracotta-warm",
    label: "暖阳陶土",
    isLight: true,
    slideBg: "bg-gradient-to-br from-[#fffaf5] via-[#fdf3e7] to-[#f8e7d6]",
    accentBar: "bg-[#c2410c]",
    accentText: "text-[#c2410c]",
    pillBg: "bg-[#c2410c]/10 border border-[#c2410c]/20",
    pillText: "text-[#9a3412]",
    cardBg: "bg-white/95 border border-orange-200/80 shadow-[0_6px_18px_-8px_rgba(194,65,12,0.12)]",
    titleColor: "text-stone-950",
    bodyColor: "text-stone-700",
    mutedColor: "text-stone-500",
    dividerColor: "border-orange-200/80",
    orbGlow: "radial-gradient(circle at 86% 14%, rgba(234,88,12,0.10), transparent 55%)",
    hex: {
      bg: "FFFAF5",
      surface: "FFFFFF",
      accent: "C2410C",
      accentSoft: "FFEDD5",
      title: "1C1917",
      body: "44403C",
      muted: "78716C",
      border: "FED7AA",
    },
  },
  "cyber-cyan": {
    id: "cyber-cyan",
    label: "赛博靛青",
    slideBg: "bg-gradient-to-br from-[#07111f] via-[#0b1f38] to-[#050c17]",
    accentBar: "bg-[#22d3ee]",
    accentText: "text-[#67e8f9]",
    pillBg: "bg-cyan-400/12 border border-cyan-300/25",
    pillText: "text-cyan-200",
    cardBg: "bg-white/[0.06] border border-cyan-300/18",
    titleColor: "text-white",
    bodyColor: "text-slate-200",
    mutedColor: "text-cyan-200/65",
    dividerColor: "border-cyan-300/18",
    orbGlow: "radial-gradient(circle at 85% 16%, rgba(34,211,238,0.18), transparent 55%)",
    hex: {
      bg: "07111F",
      surface: "0F2540",
      accent: "22D3EE",
      accentSoft: "164E63",
      title: "FFFFFF",
      body: "E2E8F0",
      muted: "67E8F9",
      border: "1E3A5F",
    },
  },
  "swiss-crimson": {
    id: "swiss-crimson",
    label: "瑞士红黑",
    isLight: true,
    slideBg: "bg-gradient-to-br from-[#ffffff] via-[#fafafa] to-[#f4f4f5]",
    accentBar: "bg-[#dc2626]",
    accentText: "text-[#dc2626]",
    pillBg: "bg-[#dc2626]/10 border border-[#dc2626]/25",
    pillText: "text-[#b91c1c]",
    cardBg: "bg-white border border-zinc-300/90",
    titleColor: "text-zinc-950",
    bodyColor: "text-zinc-800",
    mutedColor: "text-zinc-500",
    dividerColor: "border-zinc-300",
    orbGlow: "radial-gradient(circle at 90% 10%, rgba(220,38,38,0.06), transparent 55%)",
    hex: {
      bg: "FAFAFA",
      surface: "FFFFFF",
      accent: "DC2626",
      accentSoft: "FEE2E2",
      title: "09090B",
      body: "27272A",
      muted: "71717A",
      border: "D4D4D8",
    },
  },
  "nordic-slate": {
    id: "nordic-slate",
    label: "北欧岩灰",
    slideBg: "bg-gradient-to-br from-[#181b20] via-[#22272f] to-[#111418]",
    accentBar: "bg-[#93c5fd]",
    accentText: "text-[#bfdbfe]",
    pillBg: "bg-white/10 border border-white/15",
    pillText: "text-slate-200",
    cardBg: "bg-white/[0.06] border border-white/12",
    titleColor: "text-white",
    bodyColor: "text-slate-200",
    mutedColor: "text-slate-400",
    dividerColor: "border-white/12",
    orbGlow: "radial-gradient(circle at 82% 18%, rgba(147,197,253,0.14), transparent 55%)",
    hex: {
      bg: "181B20",
      surface: "242933",
      accent: "93C5FD",
      accentSoft: "1E3A5F",
      title: "FFFFFF",
      body: "E2E8F0",
      muted: "94A3B8",
      border: "333B48",
    },
  },
  "champagne-ivory": {
    id: "champagne-ivory",
    label: "香槟象牙白",
    isLight: true,
    slideBg: "bg-gradient-to-br from-[#fcfbf8] via-[#f7f3eb] to-[#efe8dc]",
    accentBar: "bg-[#92623a]",
    accentText: "text-[#85542d]",
    pillBg: "bg-[#92623a]/10 border border-[#92623a]/25",
    pillText: "text-[#784925]",
    cardBg: "bg-white/95 border border-amber-900/15 shadow-[0_6px_18px_-8px_rgba(120,73,37,0.1)]",
    titleColor: "text-stone-900",
    bodyColor: "text-stone-700",
    mutedColor: "text-stone-500",
    dividerColor: "border-amber-900/15",
    orbGlow: "radial-gradient(circle at 88% 12%, rgba(146,98,58,0.08), transparent 55%)",
    hex: {
      bg: "FAF7F2",
      surface: "FFFFFF",
      accent: "92623A",
      accentSoft: "F3E8DC",
      title: "1C1917",
      body: "44403C",
      muted: "78716C",
      border: "E7DCCD",
    },
  },
};

export const PPT_LAYOUT_LABELS: Record<SlideLayoutType, string> = {
  cover: "封面主视觉",
  "section-divider": "章节过渡页",
  "toc-roadmap": "目录导航页",
  "bento-grid": "Bento 科技网格",
  timeline: "里程碑时间轴",
  "chart-bar": "柱状数据图表",
  "split-arch": "系统架构流图",
  comparison: "双栏对比矩阵",
  "three-cards": "三列核心卡片",
  "funnel-pyramid": "漏斗分层模型",
  metrics: "KPI 量化仪表",
  "quote-closing": "金句/致谢尾页",
  "split-visual": "左右图文分屏",
  "hero-image": "沉浸大图视界",
  "mockup-showcase": "产品界面样机",
  "visual-gallery": "多图画廊对比",
  "quadrant-matrix": "2×2 象限矩阵",
  "chart-advanced": "高阶多维图表",
};

/**
 * Safely coerces any LLM-emitted value (string, number, array, or object like `{layer, title, detail}`)
 * into a clean display string so React never throws Minified Error #31 ("Objects are not valid as a React child").
 */
export function coerceSlideText(val: unknown, fallback = ""): string {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (Array.isArray(val)) {
    const joined = val
      .map((item) => coerceSlideText(item, "").trim())
      .filter(Boolean)
      .join(" · ");
    return joined || fallback;
  }
  if (typeof val === "object") {
    const rec = val as Record<string, unknown>;
    const orderedKeys = [
      "layer",
      "phase",
      "name",
      "label",
      "title",
      "heading",
      "value",
      "detail",
      "summary",
      "description",
      "desc",
      "text",
      "content",
      "before",
      "after",
    ];
    const parts: string[] = [];
    const seen = new Set<string>();
    for (const k of orderedKeys) {
      if (k in rec && rec[k] !== undefined && rec[k] !== null) {
        const s = coerceSlideText(rec[k], "").trim();
        if (s && !seen.has(s)) {
          seen.add(s);
          parts.push(s);
        }
      }
    }
    if (parts.length > 0) {
      if (parts.length >= 2 && (rec.layer || rec.phase || rec.name || rec.title)) {
        const head = parts.slice(0, parts.length >= 3 ? 2 : 1).join(" · ");
        const tail = parts.slice(parts.length >= 3 ? 2 : 1).join("；");
        return tail ? `${head}：${tail}` : head;
      }
      return parts.join(" · ");
    }
    const rawVals = Object.values(rec)
      .map((v) => coerceSlideText(v, "").trim())
      .filter(Boolean);
    return rawVals.join(" · ") || fallback;
  }
  return fallback;
}

/**
 * Normalizes a PptSlideItem so every rendered text/array/table/chart/visual field is strictly
 * primitive-safe, healing both fresh LLM responses and previously persisted localStorage decks.
 */
export function sanitizePptSlide(slide: PptSlideItem): PptSlideItem {
  const safeBullets = Array.isArray(slide.bullets)
    ? slide.bullets.map((b) => coerceSlideText(b, "").trim()).filter(Boolean)
    : [];
  const safePolished = Array.isArray(slide.polishedBullets)
    ? slide.polishedBullets.map((b) => coerceSlideText(b, "").trim()).filter(Boolean)
    : undefined;
  const safeMetrics = Array.isArray(slide.metrics)
    ? (slide.metrics as unknown[])
        .map((m) => {
          if (typeof m === "string") {
            return { value: m, label: "核心指标" };
          }
          const rec = (m || {}) as Record<string, unknown>;
          return {
            value: coerceSlideText(rec.value ?? rec.metric ?? rec.number, "—"),
            label: coerceSlideText(rec.label ?? rec.name ?? rec.title, "核心指标"),
          };
        })
        .filter((m) => m.value || m.label)
    : [];

  const safeArchNodes = Array.isArray(slide.archNodes)
    ? (slide.archNodes as unknown[]).map((n) => coerceSlideText(n, "").trim()).filter(Boolean)
    : undefined;

  const safeTimelineSteps = Array.isArray(slide.timelineSteps)
    ? (slide.timelineSteps as unknown[]).map((st, idx) => {
        if (typeof st === "string") {
          return { phase: `阶段 0${idx + 1}`, title: st.slice(0, 16), detail: st };
        }
        const rec = (st || {}) as Record<string, unknown>;
        return {
          phase: coerceSlideText(rec.phase ?? rec.step ?? rec.stage, `阶段 0${idx + 1}`),
          title: coerceSlideText(rec.title ?? rec.name ?? rec.heading, `里程碑 ${idx + 1}`),
          detail: coerceSlideText(rec.detail ?? rec.description ?? rec.summary ?? rec.content, ""),
        };
      })
    : undefined;

  const safeTableRows = Array.isArray(slide.tableRows)
    ? (slide.tableRows as unknown[]).map((row, idx) => {
        if (typeof row === "string") {
          return { dimension: `维度 0${idx + 1}`, before: "传统方案", after: row };
        }
        const rec = (row || {}) as Record<string, unknown>;
        return {
          dimension: coerceSlideText(rec.dimension ?? rec.metric ?? rec.item ?? rec.name, `维度 0${idx + 1}`),
          before: coerceSlideText(rec.before ?? rec.baseline ?? rec.old, "传统方案"),
          after: coerceSlideText(rec.after ?? rec.ours ?? rec.current, ""),
        };
      })
    : undefined;

  const safeChartData = Array.isArray(slide.chartData)
    ? slide.chartData.map((d, idx) => {
        const rec = (d || {}) as unknown as Record<string, unknown>;
        const rawNum =
          typeof rec.value === "number"
            ? rec.value
            : parseFloat(coerceSlideText(rec.value, "").replace(/[^\d.-]/g, ""));
        return {
          label: coerceSlideText(rec.label ?? rec.name ?? rec.x, `指标 ${idx + 1}`),
          value: Number.isFinite(rawNum) ? rawNum : 60 + idx * 10,
          unit: rec.unit !== undefined ? coerceSlideText(rec.unit, "") : undefined,
        };
      })
    : undefined;

  const safeQuadrant =
    slide.quadrant && Array.isArray(slide.quadrant.points)
      ? {
          xAxisLabel: coerceSlideText(slide.quadrant.xAxisLabel, "技术深度"),
          yAxisLabel: coerceSlideText(slide.quadrant.yAxisLabel, "体验闭环"),
          quadrantLabels: Array.isArray(slide.quadrant.quadrantLabels) &&
            slide.quadrant.quadrantLabels.length === 4
            ? ([
                coerceSlideText(slide.quadrant.quadrantLabels[0], "高价值区"),
                coerceSlideText(slide.quadrant.quadrantLabels[1], "潜力区"),
                coerceSlideText(slide.quadrant.quadrantLabels[2], "基础区"),
                coerceSlideText(slide.quadrant.quadrantLabels[3], "单点区"),
              ] as [string, string, string, string])
            : undefined,
          points: slide.quadrant.points.map((pt, idx) => {
            const rec = (pt || {}) as unknown as Record<string, unknown>;
            const xNum = Number(rec.x);
            const yNum = Number(rec.y);
            return {
              label: coerceSlideText(rec.label ?? rec.name, `方案 ${idx + 1}`),
              x: Number.isFinite(xNum) ? Math.max(0, Math.min(100, xNum)) : 50,
              y: Number.isFinite(yNum) ? Math.max(0, Math.min(100, yNum)) : 50,
              highlight: Boolean(rec.highlight),
            };
          }),
        }
      : undefined;

  const safeVisual = slide.visual
    ? {
        ...slide.visual,
        caption:
          slide.visual.caption !== undefined
            ? coerceSlideText(slide.visual.caption, "")
            : undefined,
        gallery: Array.isArray(slide.visual.gallery)
          ? slide.visual.gallery.map((g) => ({
              ...g,
              caption: coerceSlideText(g.caption, ""),
            }))
          : undefined,
      }
    : undefined;

  const safeJudgeQuestions = Array.isArray(slide.judgeQuestions)
    ? slide.judgeQuestions.map((jq) => {
        const rec = (jq || {}) as unknown as Record<string, unknown>;
        return {
          question: coerceSlideText(rec.question, ""),
          intent: coerceSlideText(rec.intent, ""),
          defenseTip: coerceSlideText(rec.defenseTip, ""),
        };
      })
    : undefined;

  return {
    ...slide,
    id: coerceSlideText(slide.id, `slide-${Date.now()}`),
    eyebrow: coerceSlideText(slide.eyebrow, ""),
    title: coerceSlideText(slide.title, "未命名幻灯片"),
    subtitle: coerceSlideText(slide.subtitle, ""),
    bullets: safeBullets,
    polishedBullets: safePolished,
    metrics: safeMetrics,
    chartData: safeChartData,
    tableRows: safeTableRows,
    timelineSteps: safeTimelineSteps,
    archNodes: safeArchNodes,
    quadrant: safeQuadrant,
    visual: safeVisual,
    quoteAuthor:
      slide.quoteAuthor !== undefined ? coerceSlideText(slide.quoteAuthor, "") : undefined,
    speakerScript:
      slide.speakerScript !== undefined ? coerceSlideText(slide.speakerScript, "") : undefined,
    sourceCitation:
      slide.sourceCitation !== undefined ? coerceSlideText(slide.sourceCitation, "") : undefined,
    judgeQuestions: safeJudgeQuestions,
    budgetSeconds:
      Number.isFinite(Number(slide.budgetSeconds)) && Number(slide.budgetSeconds) > 0
        ? Number(slide.budgetSeconds)
        : 45,
  };
}

export function sanitizePptDeck(deck: PptDeckTemplate): PptDeckTemplate {
  return {
    ...deck,
    id: coerceSlideText(deck.id, `deck-${Date.now()}`),
    category: coerceSlideText(deck.category, "演示汇报"),
    name: coerceSlideText(deck.name, "未命名演示文稿"),
    description:
      deck.description !== undefined ? coerceSlideText(deck.description, "") : undefined,
    slides: Array.isArray(deck.slides) ? deck.slides.map(sanitizePptSlide) : [],
    sourceDocNames: Array.isArray(deck.sourceDocNames)
      ? deck.sourceDocNames.map((n) => coerceSlideText(n, "")).filter(Boolean)
      : undefined,
    requirementChecklist: Array.isArray(deck.requirementChecklist)
      ? deck.requirementChecklist.map((r, i) => ({
          id: coerceSlideText(r.id, `req-${i + 1}`),
          requirement: coerceSlideText(r.requirement, ""),
          weightOrHint:
            r.weightOrHint !== undefined ? coerceSlideText(r.weightOrHint, "") : undefined,
          sourceRef: r.sourceRef !== undefined ? coerceSlideText(r.sourceRef, "") : undefined,
          coveredByPages: Array.isArray(r.coveredByPages)
            ? r.coveredByPages.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
            : [],
          status:
            r.status === "covered" || r.status === "partial" || r.status === "missing"
              ? r.status
              : "missing",
        }))
      : undefined,
  };
}


export { PRESET_PPT_TEMPLATES } from "@/data/ppt-templates-library";
