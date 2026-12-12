/**
 * PPTEval-Inspired 3-Dimensional Presentation Quality Evaluator
 * Grounded in:
 *  - PPTAgent: Generating and Evaluating Presentations Beyond Text-to-Slides (Zheng et al., EMNLP 2025)
 *  - AutoPresent: Designing Structured Visuals from Scratch (Ge et al., CVPR 2025)
 *
 * Evaluates a presentation deck or blueprint edits across three structured dimensions:
 *  1) Content   (information density, quantitative evidence, conciseness)
 *  2) Design    (anti-overflow compliance, layout diversity, visual balance)
 *  3) Coherence (canonical narrative arc: cover -> agenda/problem -> architecture -> results -> closing)
 */

import type { PptDeckTemplate } from "@/data/mocks/ppt-mock";

export interface PptEvalIssue {
  slidePage: number;
  dimension: "content" | "design" | "coherence";
  severity: "warning" | "info";
  message: string;
}

export interface PptEvalReport {
  overallScore: number; // 0..100
  contentScore: number;
  designScore: number;
  coherenceScore: number;
  overflowSlideCount: number;
  quantifiedSlideCount: number;
  issues: PptEvalIssue[];
}

export interface BlueprintSlotEditCheck {
  slideIndex: number;
  shapePath: string;
  newText: string;
  maxChars: number;
}

const QUANT_REGEX = /\d+(?:\.\d+)?\s*(?:%|倍|ms|秒|万|千|人|次|页|套|QPS|fps|\+)/i;
const PLACEHOLDER_REGEX = /(新增页面|新增幻灯片|请输入|点击编辑|待补充|此处填写|核心要点\s*\d|示例数据|占位)/i;

export function evaluatePptDeck(deck: PptDeckTemplate): PptEvalReport {
  const slides = deck.slides || [];
  if (slides.length === 0) {
    return {
      overallScore: 0,
      contentScore: 0,
      designScore: 0,
      coherenceScore: 0,
      overflowSlideCount: 0,
      quantifiedSlideCount: 0,
      issues: [],
    };
  }

  const issues: PptEvalIssue[] = [];
  let overflowSlideCount = 0;
  let quantifiedSlideCount = 0;
  let totalBulletChars = 0;
  let totalBullets = 0;
  let repeatedLayoutPenalty = 0;

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const pageNum = i + 1;
    const isPlaceholder =
      PLACEHOLDER_REGEX.test(s.title || "") ||
      (s.bullets.length > 0 && s.bullets.every((b) => PLACEHOLDER_REGEX.test(b)));
    const slideAllText = isPlaceholder
      ? ""
      : [
          s.title,
          s.subtitle,
          ...s.bullets.filter((b) => !PLACEHOLDER_REGEX.test(b)),
          ...(s.metrics
            ?.filter((m) => !PLACEHOLDER_REGEX.test(`${m.value} ${m.label}`))
            .map((m) => m.value) ?? []),
        ].join(" ");

    if (isPlaceholder) {
      issues.push({
        slidePage: pageNum,
        dimension: "content",
        severity: "warning",
        message: `第 ${pageNum} 页仍包含默认占位文案，请替换为真实项目内容与数据来源`,
      });
    } else if (QUANT_REGEX.test(slideAllText)) {
      quantifiedSlideCount += 1;
    }

    // Design check: title length & per-bullet overflow risk
    const longBullets = s.bullets.filter((b) => b.trim().length > 48);
    const titleTooLong = s.title.trim().length > 26;
    if (longBullets.length > 0 || titleTooLong || s.bullets.length > 5) {
      overflowSlideCount += 1;
      issues.push({
        slidePage: pageNum,
        dimension: "design",
        severity: "warning",
        message: titleTooLong
          ? `第 ${pageNum} 页主标题偏长（${s.title.length} 字），建议精简至 22 字内防止折行`
          : `第 ${pageNum} 页有 ${longBullets.length} 条要点偏长，答辩大屏建议压缩至 42 字内`,
      });
    }

    // Consecutive identical layouts check (skip cover)
    if (i > 1 && s.layout === slides[i - 1].layout) {
      repeatedLayoutPenalty += 1;
    }

    for (const b of s.bullets) {
      totalBullets += 1;
      totalBulletChars += b.trim().length;
    }
  }

  // 1. Content score (concise density + quantitative backing)
  const avgBulletLen = totalBullets > 0 ? totalBulletChars / totalBullets : 24;
  const densityScore =
    avgBulletLen >= 14 && avgBulletLen <= 40
      ? 52
      : Math.max(28, 52 - Math.abs(avgBulletLen - 28) * 0.7);
  const quantRatio = quantifiedSlideCount / Math.max(1, slides.length);
  const contentScore = Math.max(
    45,
    Math.min(98, Math.round(densityScore + Math.min(44, quantRatio * 56)))
  );

  // 2. Design score (anti-overflow + visual variety)
  const overflowRatio = overflowSlideCount / Math.max(1, slides.length);
  const uniqueLayouts = new Set(slides.map((s) => s.layout)).size;
  const varietyBonus = Math.min(20, uniqueLayouts * 5);
  const designScore = Math.max(
    50,
    Math.min(
      98,
      Math.round(80 - overflowRatio * 36 - repeatedLayoutPenalty * 4 + varietyBonus * 0.9)
    )
  );

  // 3. Coherence score (narrative structure check)
  let coherenceScore = 62;
  const hasCover = slides[0]?.layout === "cover";
  const allTitles = slides.map((s) => `${s.title} ${s.eyebrow}`).join(" ");
  const hasProblem = /(背景|痛点|问题|现状|挑战|目录|路线|OVERVIEW|AGENDA)/i.test(allTitles);
  const hasSolution = /(方案|架构|创新|引擎|设计|实现|方法|ARCHITECTURE|SYSTEM)/i.test(allTitles);
  const hasResult = /(实验|数据|指标|对比|成果|落地|价值|复盘|METRICS|RESULT)/i.test(allTitles);

  if (hasCover) coherenceScore += 10;
  if (hasProblem) coherenceScore += 9;
  if (hasSolution) coherenceScore += 9;
  if (hasResult) coherenceScore += 8;
  else {
    issues.push({
      slidePage: slides.length,
      dimension: "coherence",
      severity: "info",
      message: "建议补充 1 页量化实验对比或落地价值页，让答辩逻辑闭环更具说服力",
    });
  }
  coherenceScore = Math.min(98, coherenceScore);

  const overallScore = Math.round(
    contentScore * 0.36 + designScore * 0.34 + coherenceScore * 0.3
  );

  return {
    overallScore,
    contentScore,
    designScore,
    coherenceScore,
    overflowSlideCount,
    quantifiedSlideCount,
    issues: issues.slice(0, 4),
  };
}

/**
 * Evaluates slot-level text edits on an original .pptx blueprint (PPTAgent paradigm)
 * to detect any overflow risk against measured shape maxChars before exporting.
 */
export function evaluateBlueprintEdits(
  edits: BlueprintSlotEditCheck[],
  keptSlideCount: number
): PptEvalReport {
  if (edits.length === 0) {
    return {
      overallScore: 86,
      contentScore: 84,
      designScore: 88,
      coherenceScore: 86,
      overflowSlideCount: 0,
      quantifiedSlideCount: 0,
      issues: [],
    };
  }

  const overflowSlides = new Set<number>();
  const quantSlides = new Set<number>();
  const issues: PptEvalIssue[] = [];

  for (const e of edits) {
    const cleanLen = e.newText.trim().length;
    if (cleanLen === 0) continue;
    if (QUANT_REGEX.test(e.newText)) {
      quantSlides.add(e.slideIndex);
    }
    if (e.maxChars > 0 && cleanLen > Math.round(e.maxChars * 1.18)) {
      overflowSlides.add(e.slideIndex);
      if (issues.length < 4) {
        issues.push({
          slidePage: e.slideIndex,
          dimension: "design",
          severity: "warning",
          message: `原第 ${e.slideIndex} 页某文本框填入 ${cleanLen} 字（安全容量 ${e.maxChars} 字），导出时已自动启用防溢字缩排`,
        });
      }
    }
  }

  const pages = Math.max(1, keptSlideCount);
  const designScore = Math.max(
    65,
    Math.min(98, Math.round(96 - (overflowSlides.size / pages) * 28))
  );
  const contentScore = Math.max(
    72,
    Math.min(97, Math.round(78 + (quantSlides.size / pages) * 22))
  );
  const coherenceScore = Math.min(96, keptSlideCount >= 5 && keptSlideCount <= 12 ? 93 : 84);
  const overallScore = Math.round(
    contentScore * 0.35 + designScore * 0.35 + coherenceScore * 0.3
  );

  return {
    overallScore,
    contentScore,
    designScore,
    coherenceScore,
    overflowSlideCount: overflowSlides.size,
    quantifiedSlideCount: quantSlides.size,
    issues,
  };
}
