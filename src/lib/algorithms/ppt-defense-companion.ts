import type { PptSlideItem, SlideJudgeQuestion } from "@/data/mocks/ppt-mock";
import {
  retrieveRagChunks,
  type RagDocument,
} from "@/lib/algorithms/personal-rag-engine";

export interface JudgeXrayPin {
  id: string;
  severity: "critical" | "warning" | "good";
  title: string;
  detail: string;
  /** Percentage position on the 16:9 canvas */
  xPct: number;
  yPct: number;
  fixHint: string;
}

export interface SlideDefenseCompanion {
  speakerScript: string;
  estimatedSeconds: number;
  pacingStatus: "ok" | "fast" | "overtime";
  judgeQuestions: SlideJudgeQuestion[];
  ragCitations: { label: string; snippet: string }[];
}

/**
 * Simulates a competition judge's 3-second eye-scan audit on a single slide,
 * placing actionable pins directly onto the 16:9 canvas.
 */
const PLACEHOLDER_TEXT_RE =
  /(新增页面|新增幻灯片|请输入|点击编辑|待补充|此处填写|核心要点\s*\d|要点\s*\d|示例数据|占位)/i;

export function analyzeSlideJudgeXray(slide: PptSlideItem): {
  clarityScore: number;
  pins: JudgeXrayPin[];
} {
  const pins: JudgeXrayPin[] = [];
  let score = 94;

  const titleTrimmed = (slide.title || "").trim();
  const titleLen = titleTrimmed.length;
  const realBullets = (slide.bullets || []).filter(
    (b) => b.trim().length > 0 && !PLACEHOLDER_TEXT_RE.test(b)
  );
  const totalBulletChars = (slide.bullets || []).reduce(
    (sum, b) => sum + b.trim().length,
    0
  );
  const nonPlaceholderText = [
    PLACEHOLDER_TEXT_RE.test(titleTrimmed) ? "" : titleTrimmed,
    PLACEHOLDER_TEXT_RE.test(slide.subtitle || "") ? "" : slide.subtitle || "",
    ...realBullets,
    ...(slide.metrics || [])
      .filter((m) => !PLACEHOLDER_TEXT_RE.test(`${m.value} ${m.label}`))
      .map((m) => `${m.value} ${m.label}`),
  ].join(" ");
  const fullText = [
    slide.title,
    slide.subtitle,
    ...(slide.bullets || []),
    ...(slide.metrics || []).map((m) => `${m.value} ${m.label}`),
  ].join(" ");
  const isPlaceholderSlide =
    PLACEHOLDER_TEXT_RE.test(titleTrimmed) ||
    (realBullets.length === 0 &&
      slide.layout !== "cover" &&
      slide.layout !== "section-divider" &&
      slide.layout !== "quote-closing");
  const hasQuant =
    !isPlaceholderSlide &&
    /\d+(?:\.\d+)?\s*(%|ms|s|倍|×|万|亿|分|帧|人|个|次|MB|KB|QPS|FPS)/i.test(
      nonPlaceholderText
    );

  if (isPlaceholderSlide) {
    score -= 36;
    pins.push({
      id: "pin-placeholder",
      severity: "critical",
      title: "包含默认占位文本 · 缺少真实内容",
      detail:
        "检测到本页仍为新建默认占位内容，尚未填入可核验的项目事实或数据来源，无法通过数据证据项评审。",
      xPct: 50,
      yPct: 48,
      fixHint: "点击画布文本直接替换为你的真实项目背景、方案与实测指标",
    });
  }

  // 1. Title punchiness check (3-second takeaway)
  if (titleLen > 24) {
    score -= 10;
    pins.push({
      id: "pin-title-long",
      severity: "warning",
      title: "主标题偏长，3 秒难抓结论",
      detail: `当前标题 ${titleLen} 字，建议压缩至 18 字内并采用「结论先行」句式。`,
      xPct: 26,
      yPct: 16,
      fixHint: "将主标题精简为 16 字以内的强结论句",
    });
  } else {
    pins.push({
      id: "pin-title-ok",
      severity: "good",
      title: "3 秒第一焦点清晰",
      detail: "主标题长度适中，评委抬头第一眼即可快速捕获本页主旨。",
      xPct: 22,
      yPct: 15,
      fixHint: "保持当前标题节奏",
    });
  }

  // 2. Wall-of-text density check
  if (totalBulletChars > 180 && slide.layout !== "comparison") {
    score -= 14;
    pins.push({
      id: "pin-density",
      severity: "critical",
      title: "正文密度偏高，有「念 PPT」风险",
      detail: `正文累计 ${totalBulletChars} 字，评委远距离难以通读，建议精简 30% 并提炼加粗关键词。`,
      xPct: 38,
      yPct: 54,
      fixHint: "精简正文 30%，每条控制在 28 字内并保留核心动词与结果",
    });
  } else if ((slide.bullets || []).length > 4) {
    score -= 8;
    pins.push({
      id: "pin-too-many-bullets",
      severity: "warning",
      title: "要点条数偏多",
      detail: `当前有 ${slide.bullets.length} 条要点，建议收敛至 3-4 条或改用「双栏对比矩阵 / Bento 网格」。`,
      xPct: 44,
      yPct: 56,
      fixHint: "将要点合并为 3 条核心支柱",
    });
  }

  // 3b. Visual anchor richness check (encourages images / diagrams / charts over pure text walls)
  const isVisualLayout =
    slide.layout === "split-visual" ||
    slide.layout === "hero-image" ||
    slide.layout === "mockup-showcase" ||
    slide.layout === "visual-gallery" ||
    slide.layout === "quadrant-matrix" ||
    slide.layout === "chart-advanced" ||
    slide.layout === "chart-bar" ||
    slide.layout === "split-arch" ||
    Boolean(slide.visual && slide.visual.kind !== "none");

  if (
    !isVisualLayout &&
    !isPlaceholderSlide &&
    totalBulletChars > 110 &&
    slide.layout !== "cover" &&
    slide.layout !== "section-divider" &&
    slide.layout !== "toc-roadmap" &&
    slide.layout !== "quote-closing"
  ) {
    score -= 6;
    pins.push({
      id: "pin-no-visual",
      severity: "warning",
      title: "纯文字页 · 建议补配图或图表",
      detail: "当前页缺少视觉配图、系统截图或数据图表，切换为「左右图文分屏」或「高阶多维图表」可显著提升评委 3 秒记忆度。",
      xPct: 76,
      yPct: 52,
      fixHint: "把本页改为左右图文分屏并配上贴合主题的矢量图或场景图",
    });
  }

  // 3. Quantification & evidence check (skip cover/divider/closing)
  if (
    !hasQuant &&
    slide.layout !== "section-divider" &&
    slide.layout !== "quote-closing" &&
    slide.layout !== "toc-roadmap"
  ) {
    score -= 12;
    pins.push({
      id: "pin-no-quant",
      severity: "critical",
      title: "缺少硬核量化锚点",
      detail: "本页未检测到百分比、耗时、并发量或实验对比数据，容易被评委质疑空泛。",
      xPct: 76,
      yPct: 44,
      fixHint: "补充 2-3 组可验证的量化指标或切换为柱状图版式",
    });
  } else if (
    hasQuant &&
    slide.layout !== "section-divider" &&
    slide.layout !== "quote-closing"
  ) {
    pins.push({
      id: "pin-quant-ok",
      severity: "good",
      title: "数据证据锚点扎实",
      detail: "包含明确量化数据，可有效增强评委对技术深度与落地效果的信任。",
      xPct: 78,
      yPct: 46,
      fixHint: "确保上台能脱口而出指标的测试方法",
    });
  }

  // 4. Visual diversity suggestion
  if (
    slide.layout === "three-cards" &&
    /对比|传统|痛点|vs|提升|降低/i.test(fullText)
  ) {
    score -= 6;
    pins.push({
      id: "pin-layout-upgrade",
      severity: "warning",
      title: "可升级为更直观的对比/图表版式",
      detail: "检测到本页包含对比或提升描述，切换为「双栏对比矩阵」或「柱状数据图表」冲击力更强。",
      xPct: 68,
      yPct: 76,
      fixHint: "将本页一键切换为双栏对比矩阵或柱状图版式",
    });
  }

  return {
    clarityScore: Math.max(58, Math.min(99, score)),
    pins: pins.slice(0, 4),
  };
}

/**
 * Generates instant Defense-Native Companion data for a slide:
 * timed speaker script + 2 tough judge Q&As + Personal RAG evidence citations.
 */
export function buildSlideDefenseCompanion(
  slide: PptSlideItem,
  ragDocs: RagDocument[] = []
): SlideDefenseCompanion {
  // 1. Timed Speaker Script (use custom if already edited/AI generated)
  const defaultScript = (() => {
    if (slide.layout === "cover") {
      return `各位评委老师好！今天我汇报的主题是「${slide.title}」。${slide.subtitle ? slide.subtitle + "。" : ""}接下来我将围绕背景痛点、核心技术创新、实测数据与落地价值四个部分，为大家呈现我们的完整成果。`;
    }
    if (slide.layout === "section-divider") {
      return `接下来进入「${slide.title}」部分。${slide.subtitle || "我们来看这一阶段最核心的突破点。"}`;
    }
    if (slide.layout === "quote-closing") {
      return `以上就是我们全部的汇报内容。${slide.title}。感谢各位评委老师的耐心聆听，接下来欢迎老师们提问，我们也随时可以进行实机功能演示！`;
    }
    const bulletSummary = (slide.bullets || [])
      .slice(0, 3)
      .map((b, i) => `第${["一", "二", "三"][i] || i + 1}，${b.replace(/^[•·\-\d.、\s]+/, "")}`)
      .join("；");
    const metricHook =
      slide.metrics && slide.metrics.length > 0
        ? `从右侧数据可以看到，我们实现了 ${slide.metrics
            .slice(0, 2)
            .map((m) => `${m.label}达到 ${m.value}`)
            .join("、")}。`
        : "";
    return `这一页我们聚焦「${slide.title}」。${bulletSummary ? bulletSummary + "。" : ""}${metricHook}`;
  })();

  const speakerScript = slide.speakerScript?.trim() || defaultScript;
  // Chinese defense speech averages ~3.8 characters per second (~228 chars/min)
  const estimatedSeconds = Math.max(8, Math.round(speakerScript.length / 3.8));
  const budget = slide.budgetSeconds || 40;
  const pacingStatus: "ok" | "fast" | "overtime" =
    estimatedSeconds > budget + 10
      ? "overtime"
      : estimatedSeconds < Math.max(10, budget * 0.45)
      ? "fast"
      : "ok";

  // 2. RAG Knowledge Base Evidence Recall
  const query = `${slide.title} ${slide.subtitle} ${(slide.bullets || []).slice(0, 2).join(" ")}`;
  const ragHits =
    ragDocs.length > 0 ? retrieveRagChunks(ragDocs, query, 2) : [];
  const ragCitations = ragHits.map((h) => ({
    label: h.citation,
    snippet: h.content.slice(0, 110) + (h.content.length > 110 ? "..." : ""),
  }));

  // 3. Two Tough Judge Follow-Up Questions
  const defaultQuestions: SlideJudgeQuestion[] = [
    {
      question: `针对「${slide.title.slice(0, 18)}」，如果去掉大模型或处于弱网/断网环境，你们的方案还能稳定工作吗？`,
      intent: "考察工程鲁棒性与是否过度依赖单一云端 API",
      defenseTip:
        "先肯定核心链路具备本地确定性算法兜底与端侧计算能力，再说明云端大模型负责深度增强，二者解耦确保 100% 可用。",
    },
    {
      question:
        slide.metrics && slide.metrics.length > 0
          ? `你们这里展示的「${slide.metrics[0].label} ${slide.metrics[0].value}」是在什么测试集和硬件条件下测出来的？`
          : `相比市面上已有的成熟工具（如 Kimi/Gamma/通用聊天机器人），这一页体现的不可替代壁垒是什么？`,
      intent: "核验数据真实性（防穿帮）与创新壁垒深度",
      defenseTip:
        "直接报出测试样本规模、对照基线与端到端闭环优势，切忌含糊其辞；如有知识库实验记录可直接引用佐证。",
    },
  ];

  return {
    speakerScript,
    estimatedSeconds,
    pacingStatus,
    judgeQuestions:
      slide.judgeQuestions && slide.judgeQuestions.length > 0
        ? slide.judgeQuestions
        : defaultQuestions,
    ragCitations,
  };
}
