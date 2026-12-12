import fs from "node:fs";
import path from "node:path";
import PptxGenJS from "pptxgenjs";
import {
  PPT_THEMES,
  sanitizePptDeck,
  type PptDeckTemplate,
  type PptSlideItem,
} from "@/data/mocks/ppt-mock";
import {
  PPT_ASSET_BY_ID,
  PPT_VISUAL_ASSETS,
  resolveSlideVisual,
} from "@/data/ppt-visual-library";

const FONT_FACE = "Microsoft YaHei";
const PUBLIC_MEDIA_ROOT = path.resolve(process.cwd(), "public", "media");

/**
 * Safely resolves a slide image into a pptxgenjs-compatible base64 data URI.
 * Accepts client-uploaded `data:image/...` URIs or curated `/media/...` files strictly inside `public/media`.
 */
function resolveImageDataForPptx(params: {
  imageUrl?: string;
  assetId?: string;
}): string | null {
  const { imageUrl, assetId } = params;
  if (imageUrl && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(imageUrl)) {
    return imageUrl;
  }
  const relSrc =
    (assetId && PPT_ASSET_BY_ID[assetId]?.src) ||
    (imageUrl && imageUrl.startsWith("/media/") ? imageUrl : null);
  if (!relSrc) return null;

  const normalized = relSrc.replace(/^\/+/, "");
  const fullPath = path.resolve(process.cwd(), "public", normalized);
  if (!fullPath.startsWith(PUBLIC_MEDIA_ROOT) || !fs.existsSync(fullPath)) {
    return null;
  }
  const ext = path.extname(fullPath).toLowerCase();
  const mime =
    ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".webp"
      ? "image/webp"
      : "image/png";
  const b64 = fs.readFileSync(fullPath).toString("base64");
  return `data:${mime};base64,${b64}`;
}

function getTableRows(item: PptSlideItem) {
  if (item.tableRows && item.tableRows.length > 0) return item.tableRows;
  return (item.bullets || []).slice(0, 4).map((b, i) => ({
    dimension: `核心维度 0${i + 1}`,
    before: "传统方案效率较低",
    after: b,
  }));
}

function getChartData(item: PptSlideItem) {
  if (item.chartData && item.chartData.length > 0) return item.chartData;
  return (item.metrics || []).slice(0, 5).map((m, i) => {
    const n = parseFloat(m.value.replace(/[^\d.]/g, ""));
    return {
      label: m.label.slice(0, 14),
      value: Number.isFinite(n) && n > 0 ? n : 65 + i * 8,
    };
  });
}

function getTimelineSteps(item: PptSlideItem) {
  if (item.timelineSteps && item.timelineSteps.length > 0) {
    return item.timelineSteps;
  }
  return (item.bullets || []).slice(0, 4).map((b, i) => {
    const [head, ...rest] = b.split(/：|:/);
    return {
      phase: `阶段 0${i + 1}`,
      title: head.trim().slice(0, 16),
      detail: rest.join("：").trim() || head.trim(),
    };
  });
}

export async function generateNativePptxBuffer(params: {
  deck: PptDeckTemplate;
  speakerNotes?: Record<string, string>;
}): Promise<Buffer> {
  const { deck: rawDeck, speakerNotes = {} } = params;
  const deck = sanitizePptDeck(rawDeck);
  const theme = PPT_THEMES[deck.theme] ?? PPT_THEMES["ceramic-minimal"];
  const hex = theme.hex;
  const accentTextOnBar = theme.isLight ? "FFFFFF" : "0F172A";

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in (16:9)
  pptx.author = "FlowStage 心流演练场";
  pptx.title = deck.name || "答辩演示文稿";
  pptx.subject = deck.category || "竞赛答辩";

  const total = deck.slides.length;

  deck.slides.forEach((item, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: hex.bg };

    // Top subtle accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.08,
      fill: { color: hex.accent },
      line: { type: "none" },
    });

    // Speaker notes (prefer explicit speakerNotes map, fallback to slide's Defense Companion speakerScript)
    const note = speakerNotes[item.id] || item.speakerScript;
    if (note && note.trim()) {
      slide.addNotes(note.trim());
    }

    const addHeader = () => {
      slide.addText(item.eyebrow.toUpperCase(), {
        x: 0.65,
        y: 0.32,
        w: 9.5,
        h: 0.3,
        fontFace: FONT_FACE,
        fontSize: 10,
        bold: true,
        color: hex.accent,
      });
      slide.addText(item.title, {
        x: 0.65,
        y: 0.62,
        w: 10.6,
        h: 0.62,
        fontFace: FONT_FACE,
        fontSize: 22,
        bold: true,
        color: hex.title,
        fit: "shrink",
      });
      if (item.subtitle) {
        slide.addText(item.subtitle, {
          x: 0.65,
          y: 1.24,
          w: 11.4,
          h: 0.36,
          fontFace: FONT_FACE,
          fontSize: 11.5,
          color: hex.muted,
          fit: "shrink",
        });
      }
      slide.addText(
        `${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
        {
          x: 11.6,
          y: 0.35,
          w: 1.1,
          h: 0.35,
          align: "right",
          fontFace: FONT_FACE,
          fontSize: 11,
          bold: true,
          color: hex.accent,
        }
      );
    };

    const addFooter = () => {
      slide.addShape(pptx.ShapeType.line, {
        x: 0.65,
        y: 7.02,
        w: 12.03,
        h: 0,
        line: { color: hex.border, width: 0.75 },
      });
      slide.addText(deck.name || "FlowStage Deck", {
        x: 0.65,
        y: 7.08,
        w: 8.5,
        h: 0.28,
        fontFace: FONT_FACE,
        fontSize: 9,
        color: hex.muted,
      });
      slide.addText(`${idx + 1} / ${total}`, {
        x: 11.2,
        y: 7.08,
        w: 1.48,
        h: 0.28,
        align: "right",
        fontFace: FONT_FACE,
        fontSize: 9,
        color: hex.muted,
      });
    };

    switch (item.layout) {
      case "cover": {
        const coverResolved =
          item.visual && item.visual.kind !== "none" ? resolveSlideVisual(item) : null;
        const coverImgData = coverResolved
          ? resolveImageDataForPptx({
              imageUrl: coverResolved.imageUrl,
              assetId: coverResolved.assetId,
            })
          : null;
        const hasSideImg = Boolean(coverImgData && coverResolved?.position !== "background");
        if (coverImgData && coverResolved?.position === "background") {
          slide.addImage({
            data: coverImgData,
            x: 0,
            y: 0,
            w: 13.333,
            h: 7.5,
            sizing: { type: "cover", w: 13.333, h: 7.5 },
          });
          slide.addShape(pptx.ShapeType.rect, {
            x: 0,
            y: 0,
            w: 13.333,
            h: 7.5,
            fill: { color: hex.bg, transparency: 30 },
            line: { type: "none" },
          });
        }
        const titleW = hasSideImg ? 7.2 : 11.4;
        slide.addText(item.eyebrow.toUpperCase(), {
          x: 0.8,
          y: 0.95,
          w: titleW,
          h: 0.38,
          fontFace: FONT_FACE,
          fontSize: 11,
          bold: true,
          color: hex.accent,
        });
        slide.addText(item.title, {
          x: 0.8,
          y: 1.42,
          w: titleW,
          h: 1.55,
          fontFace: FONT_FACE,
          fontSize: hasSideImg ? 28 : 32,
          bold: true,
          color: hex.title,
          fit: "shrink",
        });
        slide.addText(item.subtitle, {
          x: 0.8,
          y: 3.08,
          w: titleW,
          h: 0.55,
          fontFace: FONT_FACE,
          fontSize: 13.5,
          color: hex.muted,
        });
        item.bullets.slice(0, 3).forEach((b, i) => {
          slide.addText(`•  ${b}`, {
            x: 0.85,
            y: 3.8 + i * 0.42,
            w: titleW,
            h: 0.38,
            fontFace: FONT_FACE,
            fontSize: 11.5,
            color: hex.body,
          });
        });
        if (hasSideImg && coverImgData) {
          slide.addImage({
            data: coverImgData,
            x: 8.35,
            y: 0.95,
            w: 4.35,
            h: 4.1,
            rounding: true,
            sizing: { type: "cover", w: 4.35, h: 4.1 },
          });
        }
        item.metrics.slice(0, 3).forEach((m, i) => {
          const mx = 0.8 + i * 3.95;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: mx,
            y: 5.45,
            w: 3.7,
            h: 1.25,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(m.value, {
            x: mx + 0.2,
            y: 5.58,
            w: 3.3,
            h: 0.58,
            fontFace: FONT_FACE,
            fontSize: 22,
            bold: true,
            color: hex.accent,
          });
          slide.addText(m.label, {
            x: mx + 0.2,
            y: 6.18,
            w: 3.3,
            h: 0.38,
            fontFace: FONT_FACE,
            fontSize: 11,
            color: hex.muted,
          });
        });
        break;
      }

      case "section-divider": {
        const num = item.metrics[0]?.value || String(idx + 1).padStart(2, "0");
        slide.addText(num, {
          x: 0.8,
          y: 2.0,
          w: 2.6,
          h: 2.4,
          fontFace: FONT_FACE,
          fontSize: 78,
          bold: true,
          color: hex.accent,
          transparency: 65,
        });
        slide.addText(item.eyebrow, {
          x: 3.4,
          y: 2.15,
          w: 8.5,
          h: 0.35,
          fontFace: FONT_FACE,
          fontSize: 12,
          bold: true,
          color: hex.accent,
        });
        slide.addText(item.title, {
          x: 3.4,
          y: 2.6,
          w: 9.0,
          h: 1.1,
          fontFace: FONT_FACE,
          fontSize: 32,
          bold: true,
          color: hex.title,
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: 3.4,
          y: 3.82,
          w: 1.4,
          h: 0.08,
          fill: { color: hex.accent },
          line: { type: "none" },
        });
        slide.addText(item.subtitle, {
          x: 3.4,
          y: 4.1,
          w: 8.6,
          h: 0.7,
          fontFace: FONT_FACE,
          fontSize: 14,
          color: hex.muted,
        });
        break;
      }

      case "toc-roadmap": {
        addHeader();
        item.bullets.slice(0, 4).forEach((b, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 0.65 + col * 6.15;
          const y = 1.85 + row * 2.35;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y,
            w: 5.85,
            h: 2.05,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: x + 0.25,
            y: y + 0.25,
            w: 0.62,
            h: 0.52,
            rectRadius: 0.08,
            fill: { color: hex.accent },
            line: { type: "none" },
          });
          slide.addText(`0${i + 1}`, {
            x: x + 0.25,
            y: y + 0.27,
            w: 0.62,
            h: 0.48,
            align: "center",
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 13,
            bold: true,
            color: accentTextOnBar,
          });
          slide.addText(b, {
            x: x + 1.05,
            y: y + 0.25,
            w: 4.55,
            h: 1.55,
            fontFace: FONT_FACE,
            fontSize: 13,
            color: hex.body,
            valign: "top",
          });
        });
        addFooter();
        break;
      }

      case "bento-grid": {
        addHeader();
        item.bullets.slice(0, 4).forEach((b, i) => {
          const y = 1.8 + i * 1.24;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.65,
            y,
            w: 7.2,
            h: 1.08,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(`0${i + 1}  ${b}`, {
            x: 0.85,
            y: y + 0.12,
            w: 6.8,
            h: 0.84,
            fontFace: FONT_FACE,
            fontSize: 12,
            color: hex.body,
            valign: "middle",
            fit: "shrink",
          });
        });
        item.metrics.slice(0, 4).forEach((m, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 8.15 + col * 2.35;
          const y = 1.8 + row * 2.48;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y,
            w: 2.18,
            h: 2.28,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(m.value, {
            x: x + 0.16,
            y: y + 0.45,
            w: 1.86,
            h: 0.75,
            fontFace: FONT_FACE,
            fontSize: 22,
            bold: true,
            color: hex.accent,
            fit: "shrink",
          });
          slide.addText(m.label, {
            x: x + 0.16,
            y: y + 1.32,
            w: 1.86,
            h: 0.65,
            fontFace: FONT_FACE,
            fontSize: 11,
            color: hex.muted,
          });
        });
        addFooter();
        break;
      }

      case "chart-bar": {
        addHeader();
        const chartData = getChartData(item);
        if (chartData.length > 0) {
          slide.addChart(
            pptx.ChartType.bar,
            [
              {
                name: item.title.slice(0, 18),
                labels: chartData.map((d) => d.label),
                values: chartData.map((d) => d.value),
              },
            ],
            {
              x: 0.65,
              y: 1.82,
              w: 7.3,
              h: 4.85,
              barDir: "bar",
              showLegend: false,
              showValue: true,
              dataLabelColor: hex.title,
              catAxisLabelColor: hex.body,
              valAxisLabelColor: hex.muted,
              chartColors: [hex.accent],
            }
          );
        }
        item.bullets.slice(0, 3).forEach((b, i) => {
          const y = 1.85 + i * 1.62;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 8.2,
            y,
            w: 4.48,
            h: 1.44,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(b, {
            x: 8.4,
            y: y + 0.14,
            w: 4.08,
            h: 1.16,
            fontFace: FONT_FACE,
            fontSize: 11.5,
            color: hex.body,
            valign: "middle",
            fit: "shrink",
          });
        });
        addFooter();
        break;
      }

      case "comparison": {
        addHeader();
        const rows = getTableRows(item);
        const tableData: PptxGenJS.TableRow[] = [
          [
            {
              text: "评估维度",
              options: { bold: true, fill: { color: hex.accentSoft }, color: hex.title },
            },
            {
              text: "传统 / 现有方案",
              options: { bold: true, fill: { color: hex.accentSoft }, color: hex.muted },
            },
            {
              text: "本方案核心突破",
              options: { bold: true, fill: { color: hex.accentSoft }, color: hex.accent },
            },
          ],
          ...rows.map((r) => [
            { text: r.dimension, options: { bold: true, color: hex.title } },
            { text: r.before, options: { color: hex.muted } },
            { text: r.after, options: { color: hex.body } },
          ]),
        ];
        slide.addTable(tableData, {
          x: 0.65,
          y: 1.82,
          w: 12.03,
          h: 4.85,
          colW: [2.6, 4.4, 5.03],
          fill: { color: hex.surface },
          border: { pt: 0.75, color: hex.border },
          fontFace: FONT_FACE,
          fontSize: 11.5,
          valign: "middle",
          margin: 8,
        });
        addFooter();
        break;
      }

      case "timeline": {
        addHeader();
        const steps = getTimelineSteps(item).slice(0, 4);
        const colW = 12.03 / Math.max(steps.length, 1);
        steps.forEach((st, i) => {
          const x = 0.65 + i * colW;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 1.95,
            w: 1.4,
            h: 0.42,
            rectRadius: 0.2,
            fill: { color: hex.accent },
            line: { type: "none" },
          });
          slide.addText(st.phase, {
            x,
            y: 1.97,
            w: 1.4,
            h: 0.38,
            align: "center",
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 10.5,
            bold: true,
            color: accentTextOnBar,
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.55,
            w: colW - 0.22,
            h: 3.95,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(st.title, {
            x: x + 0.18,
            y: 2.75,
            w: colW - 0.58,
            h: 0.6,
            fontFace: FONT_FACE,
            fontSize: 13.5,
            bold: true,
            color: hex.title,
          });
          slide.addText(st.detail, {
            x: x + 0.18,
            y: 3.45,
            w: colW - 0.58,
            h: 2.8,
            fontFace: FONT_FACE,
            fontSize: 11.5,
            color: hex.muted,
            valign: "top",
          });
        });
        addFooter();
        break;
      }

      case "split-arch": {
        addHeader();
        const nodes =
          item.archNodes && item.archNodes.length > 0
            ? item.archNodes.slice(0, 4)
            : ["交互层", "安全层", "算法层", "存储层"];
        nodes.forEach((node, i) => {
          const y = 1.85 + i * 1.24;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.65,
            y,
            w: 4.8,
            h: 0.96,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.accent, width: 1.2 },
          });
          slide.addText(`L${i + 1}  ${node}`, {
            x: 0.85,
            y: y + 0.12,
            w: 4.4,
            h: 0.72,
            fontFace: FONT_FACE,
            fontSize: 13,
            bold: true,
            color: hex.title,
            valign: "middle",
          });
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 5.8,
          y: 1.85,
          w: 6.88,
          h: 4.72,
          rectRadius: 0.12,
          fill: { color: hex.surface },
          line: { color: hex.border, width: 1 },
        });
        item.bullets.slice(0, 4).forEach((b, i) => {
          slide.addText(`✓  ${b}`, {
            x: 6.05,
            y: 2.1 + i * 1.05,
            w: 6.38,
            h: 0.9,
            fontFace: FONT_FACE,
            fontSize: 12.5,
            color: hex.body,
            valign: "top",
          });
        });
        addFooter();
        break;
      }

      case "funnel-pyramid": {
        addHeader();
        item.bullets.slice(0, 4).forEach((b, i) => {
          const y = 1.9 + i * 1.2;
          const barW = 3.8 - i * 0.45;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.65,
            y,
            w: barW,
            h: 0.92,
            rectRadius: 0.1,
            fill: { color: hex.accent },
            line: { type: "none" },
          });
          slide.addText(`层级 0${i + 1}`, {
            x: 0.65,
            y: y + 0.15,
            w: barW,
            h: 0.62,
            align: "center",
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 12.5,
            bold: true,
            color: accentTextOnBar,
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 4.75,
            y,
            w: 7.93,
            h: 0.92,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(b, {
            x: 4.95,
            y: y + 0.1,
            w: 7.53,
            h: 0.72,
            fontFace: FONT_FACE,
            fontSize: 12,
            color: hex.body,
            valign: "middle",
          });
        });
        addFooter();
        break;
      }

      case "three-cards": {
        addHeader();
        const cards = item.bullets.slice(0, 4);
        const w = (12.03 - (cards.length - 1) * 0.25) / Math.max(cards.length, 1);
        cards.forEach((b, i) => {
          const x = 0.65 + i * (w + 0.25);
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 1.85,
            w,
            h: 4.8,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(`0${i + 1}`, {
            x: x + 0.22,
            y: 2.05,
            w: 0.8,
            h: 0.4,
            fontFace: FONT_FACE,
            fontSize: 14,
            bold: true,
            color: hex.accent,
          });
          slide.addText(b, {
            x: x + 0.22,
            y: 2.55,
            w: w - 0.44,
            h: 3.8,
            fontFace: FONT_FACE,
            fontSize: 12.5,
            color: hex.body,
            valign: "top",
          });
        });
        addFooter();
        break;
      }

      case "metrics": {
        addHeader();
        const ms = item.metrics.slice(0, 4);
        const w = (12.03 - (ms.length - 1) * 0.25) / Math.max(ms.length, 1);
        ms.forEach((m, i) => {
          const x = 0.65 + i * (w + 0.25);
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 1.85,
            w,
            h: 2.25,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(m.value, {
            x: x + 0.2,
            y: 2.15,
            w: w - 0.4,
            h: 0.85,
            fontFace: FONT_FACE,
            fontSize: 28,
            bold: true,
            color: hex.accent,
            fit: "shrink",
          });
          slide.addText(m.label, {
            x: x + 0.2,
            y: 3.15,
            w: w - 0.4,
            h: 0.65,
            fontFace: FONT_FACE,
            fontSize: 12,
            color: hex.muted,
          });
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 4.35,
          w: 12.03,
          h: 2.35,
          rectRadius: 0.12,
          fill: { color: hex.surface },
          line: { color: hex.border, width: 1 },
        });
        item.bullets.slice(0, 4).forEach((b, i) => {
          slide.addText(`•  ${b}`, {
            x: 0.9,
            y: 4.55 + i * 0.5,
            w: 11.5,
            h: 0.45,
            fontFace: FONT_FACE,
            fontSize: 12,
            color: hex.body,
          });
        });
        addFooter();
        break;
      }

      case "split-visual": {
        addHeader();
        const visualOnLeft = item.visual?.position === "left";
        const textX = visualOnLeft ? 6.85 : 0.65;
        const visualX = visualOnLeft ? 0.65 : 6.85;
        const resolved = resolveSlideVisual(item);
        const imgData = resolveImageDataForPptx({
          imageUrl: resolved.imageUrl,
          assetId: resolved.assetId,
        });

        item.bullets.slice(0, 4).forEach((b, i) => {
          const y = 1.85 + i * 1.02;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: textX,
            y,
            w: 5.85,
            h: 0.88,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(`${i + 1}`, {
            x: textX + 0.14,
            y: y + 0.24,
            w: 0.36,
            h: 0.36,
            align: "center",
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 10,
            bold: true,
            color: accentTextOnBar,
            fill: { color: hex.accent },
          });
          slide.addText(b, {
            x: textX + 0.62,
            y: y + 0.1,
            w: 5.08,
            h: 0.68,
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 11.5,
            color: hex.body,
            fit: "shrink",
          });
        });

        item.metrics.slice(0, 2).forEach((m, i) => {
          const mx = textX + i * 3.0;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: mx,
            y: 5.98,
            w: 2.85,
            h: 0.82,
            rectRadius: 0.08,
            fill: { color: hex.surface },
            line: { color: hex.accent, width: 1 },
          });
          slide.addText(m.value, {
            x: mx + 0.14,
            y: 6.04,
            w: 2.55,
            h: 0.4,
            fontFace: FONT_FACE,
            fontSize: 16,
            bold: true,
            color: hex.accent,
            fit: "shrink",
          });
          slide.addText(m.label, {
            x: mx + 0.14,
            y: 6.44,
            w: 2.55,
            h: 0.28,
            fontFace: FONT_FACE,
            fontSize: 9.5,
            color: hex.muted,
          });
        });

        if (imgData) {
          slide.addImage({
            data: imgData,
            x: visualX,
            y: 1.85,
            w: 5.85,
            h: 4.55,
            rounding: true,
            sizing: { type: "cover", w: 5.85, h: 4.55 },
          });
          if (resolved.caption) {
            slide.addText(resolved.caption, {
              x: visualX,
              y: 6.45,
              w: 5.85,
              h: 0.35,
              align: "center",
              fontFace: FONT_FACE,
              fontSize: 10,
              color: hex.muted,
            });
          }
        } else {
          // Render clean layered diagram natively in PPTX when kind === "diagram"
          const nodes =
            item.archNodes && item.archNodes.length > 0
              ? item.archNodes.slice(0, 4)
              : item.bullets.slice(0, 4).map((b) => b.split(/：|:/)[0].slice(0, 18));
          slide.addShape(pptx.ShapeType.roundRect, {
            x: visualX,
            y: 1.85,
            w: 5.85,
            h: 4.95,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          nodes.forEach((lbl, i) => {
            const ny = 2.15 + i * 1.1;
            slide.addShape(pptx.ShapeType.roundRect, {
              x: visualX + 0.42,
              y: ny,
              w: 5.0,
              h: 0.78,
              rectRadius: 0.08,
              fill: { color: i === 1 || i === 2 ? hex.accentSoft : hex.bg },
              line: { color: hex.accent, width: i === 1 || i === 2 ? 1.5 : 1 },
            });
            slide.addText(`0${i + 1}  ${lbl}`, {
              x: visualX + 0.6,
              y: ny + 0.12,
              w: 4.65,
              h: 0.54,
              valign: "middle",
              fontFace: FONT_FACE,
              fontSize: 12.5,
              bold: true,
              color: hex.title,
            });
          });
        }
        addFooter();
        break;
      }

      case "hero-image": {
        const resolved = resolveSlideVisual(item);
        const imgData = resolveImageDataForPptx({
          imageUrl: resolved.imageUrl,
          assetId: resolved.assetId,
        });
        if (imgData) {
          slide.addImage({
            data: imgData,
            x: 0,
            y: 0,
            w: 13.333,
            h: 7.5,
            sizing: { type: "cover", w: 13.333, h: 7.5 },
          });
        }
        slide.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 0,
          w: 13.333,
          h: 7.5,
          fill: { color: "060A14", transparency: 34 },
          line: { type: "none" },
        });
        slide.addText(item.eyebrow.toUpperCase(), {
          x: 0.85,
          y: 1.15,
          w: 8.5,
          h: 0.35,
          fontFace: FONT_FACE,
          fontSize: 11,
          bold: true,
          color: "FDE68A",
        });
        slide.addText(item.title, {
          x: 0.85,
          y: 1.62,
          w: 10.6,
          h: 1.45,
          fontFace: FONT_FACE,
          fontSize: 32,
          bold: true,
          color: "FFFFFF",
          fit: "shrink",
        });
        slide.addText(item.subtitle, {
          x: 0.85,
          y: 3.12,
          w: 10.2,
          h: 0.55,
          fontFace: FONT_FACE,
          fontSize: 14,
          color: "E2E8F0",
        });
        item.bullets.slice(0, 3).forEach((b, i) => {
          slide.addText(`•  ${b}`, {
            x: 0.9,
            y: 3.85 + i * 0.42,
            w: 10.2,
            h: 0.36,
            fontFace: FONT_FACE,
            fontSize: 12,
            color: "F8FAFC",
          });
        });
        item.metrics.slice(0, 3).forEach((m, i) => {
          const mx = 0.85 + i * 3.95;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: mx,
            y: 5.55,
            w: 3.7,
            h: 1.2,
            rectRadius: 0.12,
            fill: { color: "0B1120", transparency: 25 },
            line: { color: "FFFFFF", width: 0.8, transparency: 70 },
          });
          slide.addText(m.value, {
            x: mx + 0.2,
            y: 5.66,
            w: 3.3,
            h: 0.54,
            fontFace: FONT_FACE,
            fontSize: 20,
            bold: true,
            color: "FDE68A",
          });
          slide.addText(m.label, {
            x: mx + 0.2,
            y: 6.24,
            w: 3.3,
            h: 0.36,
            fontFace: FONT_FACE,
            fontSize: 11,
            color: "CBD5E1",
          });
        });
        break;
      }

      case "mockup-showcase": {
        addHeader();
        const resolved = resolveSlideVisual(item);
        const imgData = resolveImageDataForPptx({
          imageUrl: resolved.imageUrl,
          assetId: resolved.assetId,
        });
        // Browser mockup frame on left 7.2 in
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 1.82,
          w: 7.3,
          h: 4.95,
          rectRadius: 0.12,
          fill: { color: "0E131F" },
          line: { color: hex.border, width: 1.2 },
        });
        // Window chrome bar
        ["F87171", "FBBF24", "34D399"].forEach((dotCol, i) => {
          slide.addShape(pptx.ShapeType.ellipse, {
            x: 0.85 + i * 0.22,
            y: 1.98,
            w: 0.13,
            h: 0.13,
            fill: { color: dotCol },
            line: { type: "none" },
          });
        });
        if (imgData) {
          slide.addImage({
            data: imgData,
            x: 0.78,
            y: 2.24,
            w: 7.04,
            h: 4.4,
            sizing: { type: "cover", w: 7.04, h: 4.4 },
          });
        }
        // Right callout cards
        item.bullets.slice(0, 3).forEach((b, i) => {
          const cy = 1.85 + i * 1.35;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 8.2,
            y: cy,
            w: 4.48,
            h: 1.2,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(`FEATURE 0${i + 1}`, {
            x: 8.38,
            y: cy + 0.12,
            w: 4.1,
            h: 0.24,
            fontFace: FONT_FACE,
            fontSize: 9,
            bold: true,
            color: hex.accent,
          });
          slide.addText(b, {
            x: 8.38,
            y: cy + 0.38,
            w: 4.1,
            h: 0.72,
            fontFace: FONT_FACE,
            fontSize: 11,
            color: hex.body,
            fit: "shrink",
          });
        });
        if (item.metrics[0]) {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 8.2,
            y: 5.92,
            w: 4.48,
            h: 0.84,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.accent, width: 1.2 },
          });
          slide.addText(`${item.metrics[0].label}：${item.metrics[0].value}`, {
            x: 8.38,
            y: 6.06,
            w: 4.12,
            h: 0.56,
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 13,
            bold: true,
            color: hex.accent,
            fit: "shrink",
          });
        }
        addFooter();
        break;
      }

      case "visual-gallery": {
        addHeader();
        const gallery =
          item.visual?.gallery && item.visual.gallery.length >= 2
            ? item.visual.gallery.slice(0, 3)
            : [
                {
                  assetId: item.visual?.assetId || PPT_VISUAL_ASSETS[0].id,
                  imageUrl: item.visual?.imageUrl,
                  caption: item.bullets[0] || "核心视图 01",
                  tag: "01",
                },
                {
                  assetId: PPT_VISUAL_ASSETS[2].id,
                  caption: item.bullets[1] || "实验/对比视图 02",
                  tag: "02",
                },
                {
                  assetId: PPT_VISUAL_ASSETS[5].id,
                  caption: item.bullets[2] || "落地成效视图 03",
                  tag: "03",
                },
              ];
        const cols = gallery.length;
        const gap = 0.28;
        const cardW = (12.03 - gap * (cols - 1)) / cols;
        gallery.forEach((g, i) => {
          const x = 0.65 + i * (cardW + gap);
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 1.85,
            w: cardW,
            h: 4.92,
            rectRadius: 0.12,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          const gImg = resolveImageDataForPptx({
            imageUrl: g.imageUrl,
            assetId: g.assetId,
          });
          if (gImg) {
            slide.addImage({
              data: gImg,
              x: x + 0.1,
              y: 1.95,
              w: cardW - 0.2,
              h: 3.55,
              rounding: true,
              sizing: { type: "cover", w: cardW - 0.2, h: 3.55 },
            });
          }
          slide.addText(g.caption, {
            x: x + 0.16,
            y: 5.62,
            w: cardW - 0.32,
            h: 1.0,
            fontFace: FONT_FACE,
            fontSize: 11.5,
            color: hex.body,
            fit: "shrink",
          });
        });
        addFooter();
        break;
      }

      case "quadrant-matrix": {
        addHeader();
        const q = item.quadrant || {
          xAxisLabel: "技术深度与工程落地度",
          yAxisLabel: "场景适配与用户价值",
          quadrantLabels: ["高价值领跑区", "潜力追赶区", "基础覆盖区", "单点效率区"] as [
            string,
            string,
            string,
            string,
          ],
          points: [
            { label: "本方案", x: 86, y: 88, highlight: true },
            { label: "传统人工", x: 24, y: 34 },
            { label: "通用工具", x: 56, y: 48 },
            { label: "开源基线", x: 46, y: 66 },
          ],
        };
        const bx = 0.65;
        const by = 1.85;
        const bw = 7.0;
        const bh = 4.65;
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bx,
          y: by,
          w: bw,
          h: bh,
          rectRadius: 0.1,
          fill: { color: hex.surface },
          line: { color: hex.border, width: 1 },
        });
        // Highlight top-right quadrant
        slide.addShape(pptx.ShapeType.rect, {
          x: bx + bw / 2,
          y: by + 0.08,
          w: bw / 2 - 0.08,
          h: bh / 2 - 0.08,
          fill: { color: hex.accent, transparency: 85 },
          line: { type: "none" },
        });
        // Axes
        slide.addShape(pptx.ShapeType.line, {
          x: bx + bw / 2,
          y: by,
          w: 0,
          h: bh,
          line: { color: hex.border, width: 1, dashType: "dash" },
        });
        slide.addShape(pptx.ShapeType.line, {
          x: bx,
          y: by + bh / 2,
          w: bw,
          h: 0,
          line: { color: hex.border, width: 1, dashType: "dash" },
        });
        q.points.forEach((pt) => {
          const px = bx + 0.35 + (Math.max(5, Math.min(95, pt.x)) / 100) * (bw - 0.7);
          const py = by + bh - 0.35 - (Math.max(5, Math.min(95, pt.y)) / 100) * (bh - 0.7);
          const sz = pt.highlight ? 0.34 : 0.22;
          slide.addShape(pptx.ShapeType.ellipse, {
            x: px - sz / 2,
            y: py - sz / 2,
            w: sz,
            h: sz,
            fill: { color: pt.highlight ? hex.accent : hex.muted },
            line: { color: hex.title, width: pt.highlight ? 1.5 : 0.8 },
          });
          slide.addText(pt.label, {
            x: px - 0.85,
            y: py - sz / 2 - 0.3,
            w: 1.7,
            h: 0.28,
            align: "center",
            fontFace: FONT_FACE,
            fontSize: pt.highlight ? 10.5 : 9,
            bold: Boolean(pt.highlight),
            color: pt.highlight ? hex.accent : hex.title,
          });
        });
        slide.addText(`${q.xAxisLabel} →`, {
          x: bx,
          y: by + bh + 0.06,
          w: bw,
          h: 0.28,
          align: "center",
          fontFace: FONT_FACE,
          fontSize: 9.5,
          color: hex.muted,
        });
        // Right insights
        item.bullets.slice(0, 3).forEach((b, i) => {
          const cy = 1.85 + i * 1.55;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 7.95,
            y: cy,
            w: 4.72,
            h: 1.38,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(`•  ${b}`, {
            x: 8.15,
            y: cy + 0.16,
            w: 4.32,
            h: 1.06,
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 11.5,
            color: hex.body,
            fit: "shrink",
          });
        });
        addFooter();
        break;
      }

      case "chart-advanced": {
        addHeader();
        const chartRows = getChartData(item);
        const cType = item.chartType || "line";
        const nativeChartType =
          cType === "radar"
            ? pptx.ChartType.radar
            : cType === "donut"
            ? pptx.ChartType.doughnut
            : cType === "bar"
            ? pptx.ChartType.bar
            : pptx.ChartType.line;

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 1.85,
          w: 7.2,
          h: 4.92,
          rectRadius: 0.12,
          fill: { color: hex.surface },
          line: { color: hex.border, width: 1 },
        });
        slide.addChart(
          nativeChartType,
          [
            {
              name: item.title.slice(0, 16),
              labels: chartRows.map((d) => d.label),
              values: chartRows.map((d) => d.value),
            },
          ],
          {
            x: 0.85,
            y: 2.02,
            w: 6.8,
            h: 4.58,
            showLegend: cType === "donut",
            legendPos: "r",
            showValue: cType !== "radar",
            chartColors: [hex.accent, "38BDF8", "34D399", "A78BFA", "FB923C", "F472B6"],
            valAxisLabelColor: hex.muted,
            catAxisLabelColor: hex.body,
            dataLabelColor: hex.title,
            lineSize: 3,
          }
        );

        item.bullets.slice(0, 3).forEach((b, i) => {
          const cy = 1.85 + i * 1.25;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 8.1,
            y: cy,
            w: 4.58,
            h: 1.12,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.border, width: 1 },
          });
          slide.addText(`•  ${b}`, {
            x: 8.28,
            y: cy + 0.12,
            w: 4.22,
            h: 0.88,
            valign: "middle",
            fontFace: FONT_FACE,
            fontSize: 11,
            color: hex.body,
            fit: "shrink",
          });
        });
        item.metrics.slice(0, 2).forEach((m, i) => {
          const mx = 8.1 + i * 2.36;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: mx,
            y: 5.75,
            w: 2.22,
            h: 1.0,
            rectRadius: 0.1,
            fill: { color: hex.surface },
            line: { color: hex.accent, width: 1 },
          });
          slide.addText(m.value, {
            x: mx + 0.12,
            y: 5.84,
            w: 1.98,
            h: 0.46,
            fontFace: FONT_FACE,
            fontSize: 16,
            bold: true,
            color: hex.accent,
            fit: "shrink",
          });
          slide.addText(m.label, {
            x: mx + 0.12,
            y: 6.34,
            w: 1.98,
            h: 0.3,
            fontFace: FONT_FACE,
            fontSize: 9.5,
            color: hex.muted,
          });
        });
        addFooter();
        break;
      }

      case "quote-closing":
      default: {
        slide.addText(item.title, {
          x: 1.1,
          y: 2.1,
          w: 11.1,
          h: 1.8,
          align: "center",
          valign: "middle",
          fontFace: FONT_FACE,
          fontSize: 28,
          bold: true,
          color: hex.title,
        });
        if (item.quoteAuthor) {
          slide.addText(`— ${item.quoteAuthor}`, {
            x: 1.5,
            y: 4.05,
            w: 10.3,
            h: 0.45,
            align: "center",
            fontFace: FONT_FACE,
            fontSize: 13,
            bold: true,
            color: hex.accent,
          });
        }
        slide.addText(item.subtitle, {
          x: 1.5,
          y: 4.65,
          w: 10.3,
          h: 0.55,
          align: "center",
          fontFace: FONT_FACE,
          fontSize: 13,
          color: hex.muted,
        });
        addFooter();
        break;
      }
    }
  });

  const arrayBuf = (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
  return Buffer.isBuffer(arrayBuf) ? arrayBuf : Buffer.from(arrayBuf);
}
