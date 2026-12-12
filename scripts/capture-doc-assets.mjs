import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, ".doc-assets");
const DIAG_DIR = path.join(ASSETS_DIR, "diagrams");
const SHOT_DIR = path.join(ASSETS_DIR, "screenshots");
const MANIFEST_PATH = path.join(ASSETS_DIR, "manifest.json");
const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const FONT_STACK = `'Microsoft YaHei', 'PingFang SC', 'Segoe UI', sans-serif`;

function wrapSvgHtml(svg, bg = "transparent") {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: ${bg}; display: inline-block; font-family: ${FONT_STACK}; }
    svg { display: block; }
  </style></head><body>${svg}</body></html>`;
}

/**
 * Brand-New Publication-Grade Full-Bleed A4 Deep-Space Cover Background (794 x 1123 @2x)
 * Clean dark top (y=0..225) & bottom (y=755..1123) zones reserved for native editable Word typography;
 * center stage (y=230..745) showcases a balanced hexagonal 6-track constellation, brand emblem & 2026 KPI strip.
 */
function buildFullBleedCoverA4Svg() {
  const tracks = [
    { name: "求职冲刺", sub: "岗位雷达 · 防穿帮简历", x: 182, y: 318, color: "#60A5FA" },
    { name: "竞赛答辩", sub: "文档拆解PPT · 证据追问", x: 612, y: 318, color: "#A78BFA" },
    { name: "保研推免", sub: "简历同步 · 联网梯度定位", x: 136, y: 448, color: "#38BDF8" },
    { name: "考研择校", sub: "116校8,300+实查复试线", x: 658, y: 448, color: "#34D399" },
    { name: "考公考编", sub: "60真题·30金句·活题库", x: 182, y: 578, color: "#FBBF24" },
    { name: "出国留学", sub: "6地区对比 · 29所QS定校", x: 612, y: 578, color: "#F472B6" },
  ];
  return `<svg width="794" height="1123" viewBox="0 0 794 1123" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="cbg" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0%" stop-color="#050916"/>
        <stop offset="38%" stop-color="#0B1530"/>
        <stop offset="72%" stop-color="#0E1C3D"/>
        <stop offset="100%" stop-color="#060B18"/>
      </linearGradient>
      <radialGradient id="coreGlow" cx="50%" cy="40%" r="36%">
        <stop offset="0%" stop-color="#E6CF98" stop-opacity="0.28"/>
        <stop offset="42%" stop-color="#3B82F6" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#050916" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="topGlow" cx="50%" cy="8%" r="44%">
        <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#050916" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="goldLine" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#E6CF98" stop-opacity="0"/>
        <stop offset="50%" stop-color="#E6CF98" stop-opacity="0.82"/>
        <stop offset="100%" stop-color="#E6CF98" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="glassPill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.13"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
      </linearGradient>
    </defs>

    <!-- Deep space base -->
    <rect width="794" height="1123" fill="url(#cbg)"/>
    <rect width="794" height="1123" fill="url(#coreGlow)"/>
    <rect width="794" height="1123" fill="url(#topGlow)"/>

    <!-- Elegant outer publication frame -->
    <rect x="26" y="26" width="742" height="1071" rx="18" fill="none" stroke="#E6CF98" stroke-opacity="0.26" stroke-width="1.2"/>
    <rect x="34" y="34" width="726" height="1055" rx="14" fill="none" stroke="#93C5FD" stroke-opacity="0.14" stroke-width="0.8"/>

    <!-- Subtle starfield -->
    <g fill="#FFFFFF">
      <circle cx="92" cy="78" r="1.4" opacity="0.65"/><circle cx="215" cy="54" r="1.1" opacity="0.45"/>
      <circle cx="660" cy="72" r="1.5" opacity="0.65"/><circle cx="718" cy="146" r="1.2" opacity="0.5"/>
      <circle cx="74" cy="218" r="1.6" opacity="0.55"/><circle cx="728" cy="264" r="1.4" opacity="0.55"/>
      <circle cx="64" cy="640" r="1.3" opacity="0.5"/><circle cx="732" cy="665" r="1.5" opacity="0.6"/>
      <circle cx="110" cy="825" r="1.2" opacity="0.45"/><circle cx="688" cy="810" r="1.4" opacity="0.5"/>
      <circle cx="88" cy="968" r="1.4" opacity="0.45"/><circle cx="710" cy="990" r="1.3" opacity="0.45"/>
    </g>

    <!-- Divider below top competition title area -->
    <rect x="130" y="218" width="534" height="1.5" fill="url(#goldLine)"/>

    <!-- Central Orbital Neural Core (centered at 397, 448) -->
    <g transform="translate(397, 448)">
      <circle r="196" fill="none" stroke="#93C5FD" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="5 7"/>
      <circle r="142" fill="none" stroke="#E6CF98" stroke-opacity="0.26" stroke-width="1.2"/>
      <circle r="94" fill="none" stroke="#60A5FA" stroke-opacity="0.32" stroke-width="1.2"/>
      <ellipse rx="224" ry="74" transform="rotate(-22)" fill="none" stroke="#E6CF98" stroke-opacity="0.22" stroke-width="1.1"/>
      <ellipse rx="224" ry="74" transform="rotate(22)" fill="none" stroke="#60A5FA" stroke-opacity="0.18" stroke-width="1.1"/>
    </g>

    <!-- Constellation links from center (397,448) to the 6 track cards -->
    <g stroke-width="1.4" stroke-opacity="0.48">
      ${tracks
        .map(
          (t) =>
            `<line x1="397" y1="448" x2="${t.x}" y2="${t.y}" stroke="${t.color}" stroke-dasharray="4 4"/>`
        )
        .join("")}
    </g>

    <!-- Center FlowStage Gold V-Emblem -->
    <g transform="translate(345, 396)">
      <rect width="104" height="104" rx="28" fill="#070E20" fill-opacity="0.94" stroke="#E6CF98" stroke-opacity="0.72" stroke-width="2"/>
      <path d="M27 32 L52 74 L77 32" stroke="#FFFFFF" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="52" cy="38" r="8.2" fill="#E6CF98"/>
    </g>
    <text x="397" y="528" text-anchor="middle" fill="#E6CF98" font-size="13" font-weight="700" letter-spacing="2.5">MULTI-TRACK AI CORE</text>

    <!-- 6 Balanced Track Constellation Cards (100% inside viewport, zero clipping) -->
    ${tracks
      .map(
        (t) => `<g transform="translate(${t.x - 92}, ${t.y - 34})">
          <rect width="184" height="68" rx="14" fill="#0B142A" fill-opacity="0.90" stroke="${t.color}" stroke-opacity="0.58" stroke-width="1.3"/>
          <rect x="0" y="0" width="184" height="4" rx="2" fill="${t.color}" fill-opacity="0.88"/>
          <circle cx="18" cy="26" r="4.2" fill="${t.color}"/>
          <text x="30" y="31" fill="#FFFFFF" font-size="15.5" font-weight="700">${t.name}</text>
          <text x="16" y="53" fill="#CBD5E1" font-size="11.5">${t.sub}</text>
        </g>`
      )
      .join("")}

    <!-- Frosted Key Capability Strip (sits cleanly above bottom native Word title zone) -->
    <g transform="translate(68, 650)">
      <rect width="658" height="84" rx="16" fill="url(#glassPill)" stroke="#E6CF98" stroke-opacity="0.34" stroke-width="1.1"/>
      <g transform="translate(18, 18)">
        <text x="72" y="22" text-anchor="middle" fill="#FFFFFF" font-size="19" font-weight="800">44 路由 · 43 单测</text>
        <text x="72" y="46" text-anchor="middle" fill="#94A3B8" font-size="11.5">全栈构建 0 错 0 警</text>
      </g>
      <line x1="176" y1="16" x2="176" y2="68" stroke="#FFFFFF" stroke-opacity="0.14"/>
      <g transform="translate(184, 18)">
        <text x="74" y="22" text-anchor="middle" fill="#E6CF98" font-size="19" font-weight="800">文档拆解造 PPT</text>
        <text x="74" y="46" text-anchor="middle" fill="#94A3B8" font-size="11.5">18 版式 · 12 高清图</text>
      </g>
      <line x1="340" y1="16" x2="340" y2="68" stroke="#FFFFFF" stroke-opacity="0.14"/>
      <g transform="translate(348, 18)">
        <text x="74" y="22" text-anchor="middle" fill="#34D399" font-size="19" font-weight="800">13 工具 MCP</text>
        <text x="74" y="46" text-anchor="middle" fill="#94A3B8" font-size="11.5">混合 RAG · 0 幻觉引用</text>
      </g>
      <line x1="504" y1="16" x2="504" y2="68" stroke="#FFFFFF" stroke-opacity="0.14"/>
      <g transform="translate(510, 18)">
        <text x="66" y="22" text-anchor="middle" fill="#60A5FA" font-size="19" font-weight="800">6 赛道实时源</text>
        <text x="66" y="46" text-anchor="middle" fill="#94A3B8" font-size="11.5">0 帧上传端侧多模态</text>
      </g>
    </g>

    <!-- Clean dark bottom zone (y=755..1123) for native Word Work Title & Team Credits -->
    <rect x="130" y="756" width="534" height="1.5" fill="url(#goldLine)"/>
  </svg>`;
}

/**
 * Rich, Clearly Visible Soft Celestial Page Background for EVERY Body Page (A4 794 x 1123)
 * Compensates for Word/WPS Header dimming (~45%) while keeping high contrast for dark body text.
 */
function buildCelestialPageBgSvg() {
  return `<svg width="794" height="1123" viewBox="0 0 794 1123" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#D7E6FD"/>
        <stop offset="32%" stop-color="#E7EFFD"/>
        <stop offset="68%" stop-color="#E4ECFC"/>
        <stop offset="100%" stop-color="#D3E0FA"/>
      </linearGradient>
      <radialGradient id="nebulaTR" cx="90%" cy="7%" r="50%">
        <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.46"/>
        <stop offset="38%" stop-color="#818CF8" stop-opacity="0.34"/>
        <stop offset="72%" stop-color="#E6CF98" stop-opacity="0.20"/>
        <stop offset="100%" stop-color="#E7EFFD" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="nebulaBL" cx="10%" cy="93%" r="48%">
        <stop offset="0%" stop-color="#6366F1" stop-opacity="0.44"/>
        <stop offset="44%" stop-color="#38BDF8" stop-opacity="0.30"/>
        <stop offset="78%" stop-color="#C084FC" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#E7EFFD" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="nebulaSideL" cx="0%" cy="42%" r="32%">
        <stop offset="0%" stop-color="#60A5FA" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="#E7EFFD" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="nebulaSideR" cx="100%" cy="62%" r="34%">
        <stop offset="0%" stop-color="#818CF8" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="#E7EFFD" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="centerSoft" cx="50%" cy="50%" r="46%">
        <stop offset="0%" stop-color="#F7FAFF" stop-opacity="0.62"/>
        <stop offset="100%" stop-color="#F7FAFF" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="goldEdge" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#0F172A" stop-opacity="0.92"/>
        <stop offset="50%" stop-color="#C8A258" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#0F172A" stop-opacity="0.92"/>
      </linearGradient>
    </defs>

    <!-- Rich celestial twilight-mist base + corner & side nebula clouds -->
    <rect width="794" height="1123" fill="url(#pbg)"/>
    <rect width="794" height="1123" fill="url(#nebulaTR)"/>
    <rect width="794" height="1123" fill="url(#nebulaBL)"/>
    <rect width="794" height="1123" fill="url(#nebulaSideL)"/>
    <rect width="794" height="1123" fill="url(#nebulaSideR)"/>
    <rect width="794" height="1123" fill="url(#centerSoft)"/>

    <!-- Crisp celestial inner border frame -->
    <rect x="20" y="20" width="754" height="1083" rx="14" fill="none" stroke="#3B82F6" stroke-opacity="0.34" stroke-width="1.2"/>
    <rect x="26" y="26" width="742" height="1071" rx="11" fill="none" stroke="#C8A258" stroke-opacity="0.26" stroke-width="0.8"/>

    <!-- Top-right celestial orbital rings & constellation -->
    <g fill="none">
      <circle cx="764" cy="36" r="210" stroke="#2563EB" stroke-opacity="0.34" stroke-width="1.3" stroke-dasharray="6 6"/>
      <circle cx="764" cy="36" r="145" stroke="#B88E3E" stroke-opacity="0.42" stroke-width="1.3"/>
      <circle cx="764" cy="36" r="84" stroke="#4F46E5" stroke-opacity="0.38" stroke-width="1.1"/>
      <ellipse cx="715" cy="100" rx="185" ry="58" transform="rotate(-28 715 100)" stroke="#2563EB" stroke-opacity="0.28" stroke-width="1.2"/>
    </g>
    <g stroke="#1D4ED8" stroke-opacity="0.46" stroke-width="1.15">
      <line x1="608" y1="48" x2="665" y2="84"/>
      <line x1="665" y1="84" x2="732" y2="58"/>
      <line x1="665" y1="84" x2="704" y2="146"/>
      <line x1="704" y1="146" x2="762" y2="170"/>
      <line x1="608" y1="48" x2="572" y2="92"/>
    </g>

    <!-- Bottom-left celestial orbital rings & constellation -->
    <g fill="none">
      <circle cx="28" cy="1090" r="195" stroke="#4F46E5" stroke-opacity="0.34" stroke-width="1.3" stroke-dasharray="6 6"/>
      <circle cx="28" cy="1090" r="128" stroke="#B88E3E" stroke-opacity="0.42" stroke-width="1.3"/>
      <ellipse cx="82" cy="1028" rx="150" ry="48" transform="rotate(24 82 1028)" stroke="#4F46E5" stroke-opacity="0.26" stroke-width="1.1"/>
    </g>
    <g stroke="#4338CA" stroke-opacity="0.44" stroke-width="1.15">
      <line x1="42" y1="976" x2="96" y2="1024"/>
      <line x1="96" y1="1024" x2="168" y2="1004"/>
      <line x1="96" y1="1024" x2="128" y2="1082"/>
      <line x1="168" y1="1004" x2="215" y2="1048"/>
    </g>

    <!-- Clearly visible starfield dots & golden stars -->
    <g fill="#2563EB" opacity="0.62">
      <circle cx="608" cy="48" r="2.6"/><circle cx="665" cy="84" r="3.2"/><circle cx="732" cy="58" r="2.4"/>
      <circle cx="704" cy="146" r="2.6"/><circle cx="762" cy="170" r="2.2"/><circle cx="572" cy="92" r="2"/>
      <circle cx="42" cy="976" r="2.6"/><circle cx="96" cy="1024" r="3.2"/><circle cx="168" cy="1004" r="2.4"/>
      <circle cx="128" cy="1082" r="2.4"/><circle cx="215" cy="1048" r="2"/>
      <circle cx="38" cy="165" r="2.1"/><circle cx="756" cy="260" r="2.2"/>
      <circle cx="44" cy="360" r="1.9"/><circle cx="748" cy="460" r="2.1"/>
      <circle cx="36" cy="590" r="2.1"/><circle cx="754" cy="690" r="2.2"/>
      <circle cx="46" cy="820" r="2"/><circle cx="742" cy="920" r="2.1"/>
      <circle cx="68" cy="240" r="1.5"/><circle cx="728" cy="350" r="1.6"/>
      <circle cx="62" cy="710" r="1.5"/><circle cx="724" cy="780" r="1.6"/>
    </g>
    <g fill="#B88E3E" opacity="0.78">
      <circle cx="642" cy="38" r="2.2"/><circle cx="748" cy="112" r="2.8"/>
      <circle cx="552" cy="68" r="1.9"/><circle cx="762" cy="385" r="2.1"/>
      <circle cx="34" cy="485" r="2.2"/><circle cx="70" cy="1064" r="2.6"/>
      <circle cx="242" cy="1072" r="2.1"/><circle cx="718" cy="1046" r="2.4"/>
      <circle cx="48" cy="108" r="2.1"/><circle cx="744" cy="610" r="2"/>
    </g>
    <!-- Crisp 4-point sparkle stars -->
    <path d="M665 73 L667.2 81.8 L676 84 L667.2 86.2 L665 95 L662.8 86.2 L654 84 L662.8 81.8 Z" fill="#B88E3E" opacity="0.82"/>
    <path d="M96 1013 L98.2 1021.8 L107 1024 L98.2 1026.2 L96 1035 L93.8 1026.2 L85 1024 L93.8 1021.8 Z" fill="#4338CA" opacity="0.74"/>
    <path d="M748 560 L749.5 565.5 L755 567 L749.5 568.5 L748 574 L746.5 568.5 L741 567 L746.5 565.5 Z" fill="#2563EB" opacity="0.65"/>
    <path d="M44 420 L45.5 425.5 L51 427 L45.5 428.5 L44 434 L42.5 428.5 L37 427 L42.5 425.5 Z" fill="#B88E3E" opacity="0.7"/>

    <!-- Top & bottom crisp celestial trim bars -->
    <rect x="0" y="0" width="794" height="6" fill="#0F172A" fill-opacity="0.92"/>
    <rect x="0" y="6" width="794" height="2.5" fill="url(#goldEdge)"/>
    <rect x="0" y="1117" width="794" height="6" fill="url(#goldEdge)" fill-opacity="0.88"/>
  </svg>`;
}

function buildChapterBannerSvg(num, title, subtitle) {
  return `<svg width="1400" height="114" viewBox="0 0 1400 114" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="cb" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#0B132B"/>
        <stop offset="65%" stop-color="#152347"/>
        <stop offset="100%" stop-color="#1E335E"/>
      </linearGradient>
    </defs>
    <rect width="1400" height="114" rx="16" fill="url(#cb)"/>
    <circle cx="1290" cy="36" r="2.2" fill="#FFFFFF" opacity="0.8"/>
    <circle cx="1340" cy="76" r="1.8" fill="#E6CF98" opacity="0.9"/>
    <circle cx="1220" cy="80" r="1.5" fill="#93C5FD" opacity="0.7"/>
    <circle cx="1150" cy="30" r="2" fill="#FFFFFF" opacity="0.55"/>
    <rect x="24" y="21" width="68" height="68" rx="16" fill="#E6CF98" fill-opacity="0.16" stroke="#E6CF98" stroke-opacity="0.65" stroke-width="2"/>
    <text x="58" y="67" text-anchor="middle" fill="#E6CF98" font-size="31" font-weight="800">${num}</text>
    <text x="114" y="57" fill="#FFFFFF" font-size="30" font-weight="700">${title}</text>
    <text x="114" y="88" fill="#CBD5E1" font-size="16.5">${subtitle}</text>
    <rect x="0" y="109" width="1400" height="5" rx="2.5" fill="#C8A258" fill-opacity="0.88"/>
  </svg>`;
}

function buildArchitectureSvg() {
  return `<svg width="1280" height="680" viewBox="0 0 1280 680" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="sh" x="-5%" y="-5%" width="110%" height="118%">
        <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0F172A" flood-opacity="0.10"/>
      </filter>
    </defs>
    <text x="640" y="38" text-anchor="middle" fill="#0F172A" font-size="24" font-weight="800">FlowStage 三层全景技术架构（六大赛道场景 × 共享 AI 底座 × 隐私双写基础设施）</text>
    <rect x="24" y="64" width="1232" height="160" rx="16" fill="#FFFFFF" fill-opacity="0.72" stroke="#93C5FD" stroke-width="1.5" filter="url(#sh)"/>
    <rect x="24" y="64" width="1232" height="36" rx="16" fill="#1E3A8A"/>
    <text x="50" y="88" fill="#FFFFFF" font-size="16" font-weight="700">第一层 · 上层业务：高校六大发展赛道 + 全站 6 方向实时资讯频道 (/news)</text>
    ${[
      ["求职冲刺 /career", "JD采集 · RRF匹配", "#2563EB"],
      ["竞赛答辩 /defense-lab", "文档拆解PPT · 证据追问", "#7C3AED"],
      ["保研推免 /baoyan", "主简历同步 · 联网定位", "#0891B2"],
      ["考研择校 /kaoyan", "116校 · 8,300+实查线", "#059669"],
      ["考公考编 /kaogong", "60真题·30金句·活题库", "#D97706"],
      ["出国留学 /abroad", "6地区对比 · QS选校", "#DB2777"],
    ]
      .map(([t, sub, c], i) => {
        const x = 48 + i * 198;
        return `<g transform="translate(${x}, 118)">
          <rect width="184" height="88" rx="12" fill="#FFFFFF" fill-opacity="0.78" stroke="${c}" stroke-opacity="0.55" stroke-width="1.5"/>
          <rect width="184" height="6" rx="3" fill="${c}"/>
          <text x="92" y="39" text-anchor="middle" fill="#0F172A" font-size="15.5" font-weight="700">${t}</text>
          <text x="92" y="67" text-anchor="middle" fill="#334155" font-size="12.5">${sub}</text>
        </g>`;
      })
      .join("")}
    <path d="M640 226 L640 256 M630 246 L640 258 L650 246" stroke="#B88E3E" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="24" y="262" width="1232" height="178" rx="16" fill="#FFFFFF" fill-opacity="0.72" stroke="#D4B062" stroke-width="1.5" filter="url(#sh)"/>
    <rect x="24" y="262" width="1232" height="36" rx="16" fill="#0F172A"/>
    <text x="50" y="286" fill="#E6CF98" font-size="16" font-weight="700">第二层 · 中层底座：共享 AI 演练、文档深度拆解 PPT 与实时情报编排引擎</text>
    ${[
      ["文档引导 PPT /ppt", "传报告+评审要求先拆解反问", "18版式 · 12高清图 · 要求自检", "5层自愈防崩 · 原生.pptx导出"],
      ["高定简历工坊 /resume", "100套版式配色自由组合", "纯流式 .docx / 矢量PDF", "两阶段0.04ms防穿帮核验"],
      ["多模态舞台 /studio", "MediaPipe 478点端侧视觉", "Web Audio F0 声学韵律", "0字节视频上传 · 语音追问"],
      ["实时资讯引擎 /news", "6赛道24路权威源实时直连", "AI备考晨报 · 单条秒转考题", "公考今日时政活题/活金句"],
      ["有界 Agent + MCP", "13标准工具 + 4资源 + 3模板", "真 SSE 流式 + VLM 核图表", "单轮≤3步 · 白名单0幻觉"],
    ]
      .map(([t, l1, l2, l3], i) => {
        const x = 48 + i * 238;
        return `<g transform="translate(${x}, 312)">
          <rect width="224" height="112" rx="12" fill="#FFFDF7" fill-opacity="0.78" stroke="#C8A258" stroke-opacity="0.65" stroke-width="1.5"/>
          <text x="112" y="28" text-anchor="middle" fill="#0F172A" font-size="15" font-weight="700">${t}</text>
          <line x1="16" y1="38" x2="208" y2="38" stroke="#CBD5E1" stroke-opacity="0.7"/>
          <text x="16" y="58" fill="#334155" font-size="12.5">• ${l1}</text>
          <text x="16" y="79" fill="#334155" font-size="12.5">• ${l2}</text>
          <text x="16" y="100" fill="#334155" font-size="12.5">• ${l3}</text>
        </g>`;
      })
      .join("")}
    <path d="M640 440 L640 470 M630 460 L640 472 L650 460" stroke="#B88E3E" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="24" y="476" width="1232" height="174" rx="16" fill="#FFFFFF" fill-opacity="0.72" stroke="#6EE7B7" stroke-width="1.5" filter="url(#sh)"/>
    <rect x="24" y="476" width="1232" height="36" rx="16" fill="#065F46"/>
    <text x="50" y="500" fill="#ECFDF5" font-size="16" font-weight="700">第三层 · 底层基础设施：数据可信溯源、隐私安全与全栈双写存储</text>
    ${[
      ["权威实查与实时信源库", "116校8,300+考研线 · 0.46ms扫\n6赛道24路RSS/官媒实时抓取"],
      ["全语料混合 RAG 知识库", "Dense Embedding + BM25 RRF\n二阶重排 · 离线稀疏无感降级"],
      ["双向安全护栏 & 评委专线", "防注入+共享映射PII脱敏还原\n评委免配置托管密钥 · 沙盒隔离"],
      ["全栈双写与 5 层自愈层", "LocalStorage + IndexedDB 秒开\n服务端双写 · LLM畸形输出自愈"],
    ]
      .map(([t, desc], i) => {
        const x = 48 + i * 298;
        const [d1, d2] = desc.split("\n");
        return `<g transform="translate(${x}, 528)">
          <rect width="282" height="104" rx="12" fill="#F0FDF4" fill-opacity="0.80" stroke="#34D399" stroke-opacity="0.65" stroke-width="1.5"/>
          <text x="141" y="32" text-anchor="middle" fill="#064E3B" font-size="15.5" font-weight="700">${t}</text>
          <text x="141" y="60" text-anchor="middle" fill="#334155" font-size="13">${d1}</text>
          <text x="141" y="82" text-anchor="middle" fill="#334155" font-size="13">${d2}</text>
        </g>`;
      })
      .join("")}
  </svg>`;
}

function buildUserFlowSvg() {
  const steps = [
    ["01", "选定目标赛道", "首页星核/水母秒切 6 赛道\n评委登录即享免配置专线", "#1E3A8A"],
    ["02", "定标与刷活资讯", "查116校线/31省公考雷达\n刷本方向实时新闻与AI晨报", "#2563EB"],
    ["03", "拆文档造高定PPT", "传报告+评分要求先拆解反问\n18版式图文成片+覆盖率自检", "#0891B2"],
    ["04", "简历防穿帮精修", "100种组合 + 0.04ms防吹牛\n原生 Word / PDF 零错位导出", "#C8A258"],
    ["05", "证据追问+端侧演练", "VLM核图表 · 13工具MCP追问\n本地478点眼神 + F0语速监测", "#059669"],
    ["06", "三联动复盘与复练", "课件×回答×原文三处同步锁定\n60秒单点复练 + 活题库沉淀", "#7C3AED"],
  ];
  return `<svg width="1280" height="350" viewBox="0 0 1280 350" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="sh2" x="-6%" y="-6%" width="112%" height="120%">
        <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#0F172A" flood-opacity="0.09"/>
      </filter>
    </defs>
    <text x="640" y="38" text-anchor="middle" fill="#0F172A" font-size="22" font-weight="800">FlowStage 六步全链路备战使用闭环</text>
    ${steps
      .map(([no, t, desc, col], i) => {
        const x = 36 + i * 204;
        const [d1, d2] = desc.split("\n");
        const arrow =
          i < 5
            ? `<path d="M${x + 190} 160 L${x + 202} 160 M${x + 196} 154 L${x + 203} 160 L${x + 196} 166" stroke="#B88E3E" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
            : "";
        return `<g filter="url(#sh2)">
          <rect x="${x}" y="74" width="188" height="168" rx="16" fill="#FFFFFF" fill-opacity="0.74" stroke="${col}" stroke-opacity="0.62" stroke-width="1.8"/>
          <circle cx="${x + 94}" cy="110" r="22" fill="${col}"/>
          <text x="${x + 94}" y="117" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800">${no}</text>
          <text x="${x + 94}" y="156" text-anchor="middle" fill="#0F172A" font-size="16" font-weight="700">${t}</text>
          <text x="${x + 94}" y="188" text-anchor="middle" fill="#334155" font-size="13">${d1}</text>
          <text x="${x + 94}" y="210" text-anchor="middle" fill="#334155" font-size="13">${d2}</text>
          ${arrow}
        </g>`;
      })
      .join("")}
    <path d="M1150 246 L1150 298 L740 298 L740 250" stroke="#059669" stroke-width="2.4" stroke-dasharray="6 5" fill="none"/>
    <path d="M733 260 L740 248 L747 260" stroke="#059669" stroke-width="2.4" fill="none"/>
    <rect x="815" y="280" width="260" height="34" rx="17" fill="#ECFDF5" fill-opacity="0.86" stroke="#34D399" stroke-width="1.4"/>
    <text x="945" y="302" text-anchor="middle" fill="#065F46" font-size="13.5" font-weight="700">复盘薄弱项一键回流再精修与压测</text>
  </svg>`;
}

function buildTestingPyramidSvg() {
  return `<svg width="1280" height="520" viewBox="0 0 1280 520" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="sh3" x="-5%" y="-5%" width="110%" height="120%">
        <feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#0F172A" flood-opacity="0.09"/>
      </filter>
    </defs>
    <text x="640" y="38" text-anchor="middle" fill="#0F172A" font-size="22" font-weight="800">FlowStage 四层 AI 测试与自动化质量保障金字塔</text>
    ${[
      [300, 70, 680, 92, "#1E3A8A", "Layer 4 · 生产级全路由构建与无头浏览器实机门禁", "tsc (0 Error)  ·  ESLint (0 Warning)  ·  Next Build (44/44 Routes)  ·  Playwright E2E 全绿"],
      [210, 176, 860, 94, "#2563EB", "Layer 3 · 多维 AI 量化评测与在线真机端到端实测", "36 题 Agent (100%)  ·  80 题混合 RAG (Recall@5 83.3% / 护栏 100%)  ·  文档拆解PPT+6赛道实时新闻 E2E"],
      [130, 284, 1020, 94, "#0891B2", "Layer 2 · 13 工具标准 MCP 实机契约与 116 校 / 6 赛道实时源核验", "MCP (13 Tools + 4 Resources + 3 Prompts)  ·  8,300+ 考研线 0.46ms 全扫  ·  6 赛道 24 路权威源直连"],
      [56, 392, 1168, 94, "#059669", "Layer 1 · 核心算法、文档解析与安全容错单元测试 (Vitest · 43/43 全部通过)", "FactVerifier  ·  双模RAG  ·  ZIP抽图与原生PPTX导出  ·  LLM畸形结构5层自愈  ·  60题/30金句 & RSS/HTML解析"],
    ]
      .map(
        ([x, y, w, h, col, title, sub]) => `<g filter="url(#sh3)">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="#FFFFFF" fill-opacity="0.74" stroke="${col}" stroke-width="2"/>
          <rect x="${x}" y="${y}" width="12" height="${h}" rx="6" fill="${col}"/>
          <text x="${x + 34}" y="${y + 37}" fill="${col}" font-size="18" font-weight="800">${title}</text>
          <text x="${x + 34}" y="${y + 69}" fill="#1E293B" font-size="14.5">${sub}</text>
        </g>`
      )
      .join("")}
  </svg>`;
}

function buildBenchmarkChartSvg() {
  const bars = [
    ["Agent 36题", 100.0, "#059669"],
    ["RAG 检索@5", 83.3, "#2563EB"],
    ["RAG 护栏拦截", 100.0, "#0891B2"],
    ["PPT要求覆盖", 100.0, "#C8A258"],
    ["Vitest 43项", 100.0, "#7C3AED"],
  ];
  return `<svg width="1280" height="490" viewBox="0 0 1280 490" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="sh4" x="-5%" y="-5%" width="110%" height="118%">
        <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0F172A" flood-opacity="0.09"/>
      </filter>
    </defs>
    <text x="640" y="38" text-anchor="middle" fill="#0F172A" font-size="22" font-weight="800">FlowStage 核心 AI 引擎量化评测与性能实测基准（离线固化集 + 在线真调）</text>
    <rect x="28" y="64" width="768" height="398" rx="16" fill="#FFFFFF" fill-opacity="0.72" stroke="#93C5FD" stroke-opacity="0.65" stroke-width="1.5" filter="url(#sh4)"/>
    <text x="58" y="98" fill="#0F172A" font-size="17" font-weight="700">质量准确率、检索召回与护栏拦截率 (%)</text>
    ${[0, 25, 50, 75, 100]
      .map((v) => {
        const y = 385 - v * 2.45;
        return `<line x1="88" y1="${y}" x2="764" y2="${y}" stroke="#CBD5E1" stroke-opacity="0.8" stroke-dasharray="4 4"/>
                <text x="76" y="${y + 5}" text-anchor="end" fill="#475569" font-size="12">${v}%</text>`;
      })
      .join("")}
    ${bars
      .map(([lbl, val, col], i) => {
        const x = 118 + i * 128;
        const h = val * 2.45;
        const y = 385 - h;
        return `<g>
          <rect x="${x}" y="${y}" width="64" height="${h}" rx="10" fill="${col}"/>
          <text x="${x + 32}" y="${y - 10}" text-anchor="middle" fill="#0F172A" font-size="15" font-weight="800">${val.toFixed(1)}%</text>
          <text x="${x + 32}" y="415" text-anchor="middle" fill="#1E293B" font-size="13.5" font-weight="600">${lbl}</text>
        </g>`;
      })
      .join("")}
    <rect x="818" y="64" width="434" height="398" rx="16" fill="#FFFFFF" fill-opacity="0.72" stroke="#D4B062" stroke-opacity="0.65" stroke-width="1.5" filter="url(#sh4)"/>
    <text x="846" y="98" fill="#0F172A" font-size="17" font-weight="700">端侧性能、增益与隐私实测指标</text>
    ${[
      ["+45.0 pp", "混合 RAG 改写/跨页较稀疏增益", "#EFF6FF", "#2563EB"],
      ["3.16 ms", "Agent 本地护栏评测 p95 延迟", "#ECFDF5", "#059669"],
      ["0.46 ms", "8,285 条考研库全量扫描耗时", "#FFFBEB", "#D97706"],
      ["0 Byte", "演练视频帧上传 & 幻觉引用泄漏", "#F5F3FF", "#7C3AED"],
    ]
      .map(([val, lbl, bg, col], i) => {
        const y = 120 + i * 84;
        return `<g transform="translate(844, ${y})">
          <rect width="382" height="68" rx="12" fill="${bg}" fill-opacity="0.82" stroke="${col}" stroke-opacity="0.48" stroke-width="1.5"/>
          <text x="20" y="43" fill="${col}" font-size="25" font-weight="800">${val}</text>
          <text x="158" y="41" fill="#1E293B" font-size="13.5" font-weight="600">${lbl}</text>
        </g>`;
      })
      .join("")}
  </svg>`;
}

function buildEdgeMultimodalSvg() {
  return `<svg width="1280" height="490" viewBox="0 0 1280 490" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="sh5" x="-5%" y="-5%" width="110%" height="118%">
        <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0F172A" flood-opacity="0.10"/>
      </filter>
    </defs>
    <text x="640" y="38" text-anchor="middle" fill="#0F172A" font-size="22" font-weight="800">端侧 0 字节上传多模态视觉与声学分析流水线</text>
    <rect x="28" y="64" width="908" height="394" rx="18" fill="#FFFFFF" fill-opacity="0.66" stroke="#059669" stroke-width="2" stroke-dasharray="8 6" filter="url(#sh5)"/>
    <rect x="52" y="82" width="390" height="32" rx="16" fill="#ECFDF5" fill-opacity="0.88" stroke="#34D399"/>
    <text x="247" y="103" text-anchor="middle" fill="#065F46" font-size="14" font-weight="700">100% 浏览器本地沙箱推理（断网可用 · 0 帧上传）</text>
    <g transform="translate(58, 142)">
      <rect width="212" height="108" rx="14" fill="#EFF6FF" fill-opacity="0.84" stroke="#3B82F6" stroke-width="1.6"/>
      <text x="106" y="40" text-anchor="middle" fill="#1E3A8A" font-size="16" font-weight="700">本地摄像头视频流</text>
      <text x="106" y="68" text-anchor="middle" fill="#334155" font-size="13">WebRTC MediaStream</text>
      <text x="106" y="88" text-anchor="middle" fill="#475569" font-size="12.5">仅内存帧采样，不落盘</text>
    </g>
    <path d="M272 196 L312 196 M304 190 L313 196 L304 202" stroke="#2563EB" stroke-width="2.6" fill="none"/>
    <g transform="translate(316, 142)">
      <rect width="260" height="108" rx="14" fill="#FFFFFF" fill-opacity="0.84" stroke="#2563EB" stroke-width="1.8"/>
      <text x="130" y="38" text-anchor="middle" fill="#1E40AF" font-size="16" font-weight="700">MediaPipe WASM 本地模型</text>
      <text x="130" y="65" text-anchor="middle" fill="#1E293B" font-size="13">478 点 3D 人脸网格 + 虹膜追踪</text>
      <text x="130" y="86" text-anchor="middle" fill="#475569" font-size="12">/public/models/mediapipe/</text>
    </g>
    <path d="M578 196 L614 196 M606 190 L615 196 L606 202" stroke="#2563EB" stroke-width="2.6" fill="none"/>
    <g transform="translate(618, 142)">
      <rect width="290" height="108" rx="14" fill="#F0F9FF" fill-opacity="0.84" stroke="#0284C7" stroke-width="1.6"/>
      <text x="145" y="38" text-anchor="middle" fill="#0369A1" font-size="16" font-weight="700">视线与头姿遥测解算</text>
      <text x="145" y="65" text-anchor="middle" fill="#1E293B" font-size="13">Yaw / Pitch 偏航俯仰角解算</text>
      <text x="145" y="86" text-anchor="middle" fill="#1E293B" font-size="13">眼神专注度实时评分 (0–100)</text>
    </g>
    <g transform="translate(58, 298)">
      <rect width="212" height="108" rx="14" fill="#FFFBEB" fill-opacity="0.86" stroke="#D97706" stroke-width="1.6"/>
      <text x="106" y="40" text-anchor="middle" fill="#92400E" font-size="16" font-weight="700">本地麦克风音频流</text>
      <text x="106" y="68" text-anchor="middle" fill="#334155" font-size="13">Web Audio AnalyserNode</text>
      <text x="106" y="88" text-anchor="middle" fill="#475569" font-size="12.5">实时语音识别 + 波形采样</text>
    </g>
    <path d="M272 352 L312 352 M304 346 L313 352 L304 358" stroke="#D97706" stroke-width="2.6" fill="none"/>
    <g transform="translate(316, 298)">
      <rect width="260" height="108" rx="14" fill="#FFFFFF" fill-opacity="0.84" stroke="#D97706" stroke-width="1.8"/>
      <text x="130" y="38" text-anchor="middle" fill="#B45309" font-size="16" font-weight="700">自相关 F0 基频韵律 DSP</text>
      <text x="130" y="65" text-anchor="middle" fill="#1E293B" font-size="13">音高起伏 · 语速(字/分) · 停顿</text>
      <text x="130" y="86" text-anchor="middle" fill="#475569" font-size="12">edge-prosody-analyzer.ts</text>
    </g>
    <path d="M578 352 L614 352 M606 346 L615 352 L606 358" stroke="#D97706" stroke-width="2.6" fill="none"/>
    <g transform="translate(618, 298)">
      <rect width="290" height="108" rx="14" fill="#FEF3C7" fill-opacity="0.86" stroke="#D97706" stroke-width="1.6"/>
      <text x="145" y="38" text-anchor="middle" fill="#92400E" font-size="16" font-weight="700">表达流畅度与冗余词监测</text>
      <text x="145" y="65" text-anchor="middle" fill="#1E293B" font-size="13">口头禅（「然后/那个」）实时计数</text>
      <text x="145" y="86" text-anchor="middle" fill="#1E293B" font-size="13">配合 Edge Neural TTS 考官追问</text>
    </g>
    <path d="M908 196 L970 244 M908 352 L970 302" stroke="#0F172A" stroke-width="2.6" fill="none"/>
    <g transform="translate(972, 130)" filter="url(#sh5)">
      <rect width="278" height="288" rx="18" fill="#0F172A" fill-opacity="0.94" stroke="#E6CF98" stroke-opacity="0.55" stroke-width="1.5"/>
      <text x="139" y="44" text-anchor="middle" fill="#E6CF98" font-size="18" font-weight="800">广电级 HUD &amp; 量化复盘</text>
      <line x1="24" y1="60" x2="254" y2="60" stroke="#334155"/>
      <text x="24" y="96" fill="#F8FAFC" font-size="14">✓ 16 关键锚点 3D 人脸叠层</text>
      <text x="24" y="130" fill="#F8FAFC" font-size="14">✓ 实时视线/语速双轨波形</text>
      <text x="24" y="164" fill="#F8FAFC" font-size="14">✓ 多轮动态语音追问压测</text>
      <text x="24" y="198" fill="#F8FAFC" font-size="14">✓ G-Eval 多维雷达综合评分</text>
      <text x="24" y="232" fill="#34D399" font-size="14" font-weight="700">✓ 仅脱敏文本特征入档复盘</text>
      <text x="24" y="264" fill="#94A3B8" font-size="12.5">支持一键导出 Markdown 复盘报告</text>
    </g>
  </svg>`;
}

function buildMcpSequenceSvg() {
  const actors = [
    ["高校学生", 110, "#1E3A8A"],
    ["AI 领航抽屉", 320, "#2563EB"],
    ["PII 本地脱敏", 530, "#059669"],
    ["SSE 编排 API", 740, "#C8A258"],
    ["MCP 协议服务", 950, "#7C3AED"],
    ["双模 RAG 引擎", 1160, "#0891B2"],
  ];
  const msgs = [
    [110, 320, 142, "1. 输入目标或点击当前赛道专属快捷指令"],
    [320, 530, 192, "2. 本地正则扫描：掩码手机 / 邮箱 / 身份证"],
    [530, 320, 240, "3. 返回脱敏文本 + 本地 restoreMap 还原表", true],
    [320, 740, 288, "4. POST /api/agent-stream 发起 SSE 流式请求"],
    [740, 950, 336, "5. JSON-RPC 2.0 tools/call 调度 13 项站内标准工具"],
    [950, 1160, 384, "6. 在线 Dense Embedding+BM25 RRF 或 离线稀疏检索"],
    [1160, 950, 432, "7. 返回带页码与片段号溯源的 Top-K 证据", true],
    [950, 740, 480, "8. 结构化结果（考研查分直出零截断）", true],
    [740, 320, 528, "9. 逐帧 SSE 推送思维链、工具徽章与可点击动作", true],
    [320, 110, 576, "10. 本地还原敏感信息并展示一键落地修改按钮", true],
  ];
  return `<svg width="1280" height="624" viewBox="0 0 1280 624" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="sh6" x="-5%" y="-5%" width="110%" height="120%">
        <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#0F172A" flood-opacity="0.12"/>
      </filter>
    </defs>
    <text x="640" y="36" text-anchor="middle" fill="#0F172A" font-size="22" font-weight="800">AI 领航官：MCP 协议 + SSE 流式编排 + 双模 RAG + PII 脱敏交互时序图</text>
    ${actors
      .map(
        ([name, x, col]) => `<g>
          <rect x="${x - 84}" y="60" width="168" height="44" rx="10" fill="${col}" filter="url(#sh6)"/>
          <text x="${x}" y="88" text-anchor="middle" fill="#FFFFFF" font-size="14.5" font-weight="700">${name}</text>
          <line x1="${x}" y1="104" x2="${x}" y2="604" stroke="#64748B" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="6 5"/>
        </g>`
      )
      .join("")}
    ${msgs
      .map(([x1, x2, y, text, dashed]) => {
        const dir = x2 > x1 ? 1 : -1;
        const mid = (x1 + x2) / 2;
        const strokeCol = dashed ? "#059669" : "#1E3A8A";
        return `<g>
          <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${strokeCol}" stroke-width="2.2" ${dashed ? 'stroke-dasharray="5 4"' : ""}/>
          <path d="M${x2 - dir * 9} ${y - 5} L${x2} ${y} L${x2 - dir * 9} ${y + 5}" stroke="${strokeCol}" stroke-width="2.2" fill="none"/>
          <rect x="${mid - 168}" y="${y - 23}" width="336" height="21" rx="8" fill="#FFFFFF" fill-opacity="0.80" stroke="${strokeCol}" stroke-opacity="0.28" stroke-width="0.9"/>
          <text x="${mid}" y="${y - 8}" text-anchor="middle" fill="#0F172A" font-size="12.5" font-weight="700">${text}</text>
        </g>`;
      })
      .join("")}
  </svg>`;
}

function buildFactAndGlassSvg() {
  return `<svg width="1280" height="510" viewBox="0 0 1280 510" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="sh7" x="-5%" y="-5%" width="110%" height="118%">
        <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0F172A" flood-opacity="0.09"/>
      </filter>
    </defs>
    <text x="640" y="38" text-anchor="middle" fill="#0F172A" font-size="22" font-weight="800">核心特色技术：两阶段简历防穿帮核验（左）与 VisionOS 液态玻璃光学分层（右）</text>
    <rect x="28" y="64" width="598" height="420" rx="16" fill="#FFFFFF" fill-opacity="0.72" stroke="#93C5FD" stroke-width="1.5" filter="url(#sh7)"/>
    <rect x="28" y="64" width="598" height="40" rx="16" fill="#1E3A8A"/>
    <text x="54" y="90" fill="#FFFFFF" font-size="16" font-weight="700">A. 两阶段简历防穿帮核验引擎 (FactVerifier)</text>
    ${[
      [122, "原始经历输入 + AI 润色建议 (Self-Refine 约束)", "保留原始项目事实边界，生成结构化 STAR 改写对比", "#F8FAFC", "#64748B"],
      [206, "Phase 1 · 端侧毫秒级原子核验 (0.039 ms / 次)", "拆句 → 正则抽取量化指标(QPS/F1/%)与技术实体 → 原稿差集比对", "#EFF6FF", "#2563EB"],
      [290, "风险分级标记 (verified / expanded / unverified_metric)", "新增未提及数字立即标红预警，防面试追问露馅（召回率 100%）", "#FEF3C7", "#D97706"],
      [374, "Phase 2 · 可选云端大模型语义忠实度复核 + 原生导出", "确认真实口径后一键导出纯流式 .docx / 矢量 PDF", "#ECFDF5", "#059669"],
    ]
      .map(
        ([y, t, sub, bg, col], idx) => `<g>
          <rect x="58" y="${y}" width="538" height="66" rx="12" fill="${bg}" fill-opacity="0.86" stroke="${col}" stroke-width="1.5"/>
          <text x="78" y="${y + 27}" fill="#0F172A" font-size="14.5" font-weight="700">${t}</text>
          <text x="78" y="${y + 50}" fill="#334155" font-size="12.5">${sub}</text>
          ${idx < 3 ? `<path d="M327 ${y + 66} L327 ${y + 82} M321 ${y + 76} L327 ${y + 83} L333 ${y + 76}" stroke="${col}" stroke-width="2" fill="none"/>` : ""}
        </g>`
      )
      .join("")}
    <rect x="654" y="64" width="598" height="420" rx="16" fill="#FFFFFF" fill-opacity="0.72" stroke="#D4B062" stroke-width="1.5" filter="url(#sh7)"/>
    <rect x="654" y="64" width="598" height="40" rx="16" fill="#0F172A"/>
    <text x="680" y="90" fill="#E6CF98" font-size="16" font-weight="700">B. VisionOS 轻奢液态玻璃四层光学合成架构</text>
    ${[
      [122, "Layer 4 · 光标跟随 1px 棱镜边缘流转折射", "radial-gradient + mask-composite: exclude 局部点亮外边框（GPU 零重排）", "#FFFBEB", "#C8A258"],
      [206, "Layer 3 · 常驻 135° 对角线棱镜色散描边 (::before)", "左上冷白 (0.52) → 香槟金 (0.34) → 微弱冰蓝/玫瑰色散", "#F5F3FF", "#7C3AED"],
      [290, "Layer 2 · 立体厚玻璃内折射光影", "顶部 1px 纯白高光边 + 顶部弧面柔光带 + 底部微暖香槟内折射", "#F0F9FF", "#0284C7"],
      [374, "Layer 1 · 深空高饱和通透液态玻璃本体", "backdrop-filter: blur(26px) saturate(185%) brightness(1.05)", "#F1F5F9", "#334155"],
    ]
      .map(
        ([y, t, sub, bg, col]) => `<g>
          <rect x="684" y="${y}" width="538" height="68" rx="14" fill="${bg}" fill-opacity="0.86" stroke="${col}" stroke-width="1.6"/>
          <text x="704" y="${y + 27}" fill="#0F172A" font-size="14.5" font-weight="700">${t}</text>
          <text x="704" y="${y + 50}" fill="#334155" font-size="12.5">${sub}</text>
        </g>`
      )
      .join("")}
  </svg>`;
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server at ${url} did not start within ${timeoutMs}ms`);
}

async function renderSvgToPng(browser, svg, outPath, width, height, scale = 2) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
  });
  await page.setContent(wrapSvgHtml(svg, "transparent"), { waitUntil: "load" });
  await page.screenshot({ path: outPath, omitBackground: true });
  await page.close();
  return { width, height };
}

/**
 * Wraps a raw UI screenshot buffer into a VisionOS Liquid Glass rounded frame
 * with 20px rounded corners, champagne-gold/cool-white prism border, specular top line,
 * and soft multi-layer floating shadow on transparent canvas.
 */
async function frameAsLiquidGlass(browser, rawPngBuf, rawW, rawH, outPath) {
  const pad = 26;
  const outW = rawW + pad * 2;
  const outH = rawH + pad * 2;
  const b64 = rawPngBuf.toString("base64");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; width: ${outW}px; height: ${outH}px; overflow: hidden; }
    .stage {
      width: ${outW}px;
      height: ${outH}px;
      padding: ${pad}px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
    }
    .frame {
      position: relative;
      width: ${rawW}px;
      height: ${rawH}px;
      border-radius: 20px;
      overflow: hidden;
      box-shadow:
        0 18px 36px -8px rgba(15, 23, 42, 0.36),
        0 6px 14px -4px rgba(15, 23, 42, 0.22),
        0 0 0 1px rgba(200, 162, 88, 0.28);
    }
    .frame img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .frame::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 20px;
      padding: 2px;
      background: linear-gradient(
        135deg,
        rgba(255, 255, 255, 0.78) 0%,
        rgba(230, 207, 152, 0.62) 28%,
        rgba(147, 197, 253, 0.42) 56%,
        rgba(244, 114, 182, 0.28) 80%,
        rgba(255, 255, 255, 0.45) 100%
      );
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      mask-composite: exclude;
      pointer-events: none;
    }
    .frame::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 20px;
      box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.5), inset 0 -1px 0 rgba(230, 207, 152, 0.32);
      pointer-events: none;
    }
  </style></head><body>
    <div class="stage"><div class="frame"><img src="data:image/png;base64,${b64}" /></div></div>
  </body></html>`;

  const p = await browser.newPage({
    viewport: { width: outW, height: outH },
    deviceScaleFactor: 1.5,
  });
  await p.setContent(html, { waitUntil: "load" });
  await p.screenshot({ path: outPath, omitBackground: true });
  await p.close();
  return { width: outW, height: outH };
}

async function captureFramedClip(browser, page, clip, outName, manifest) {
  const buf = await page.screenshot({ clip });
  const dims = await frameAsLiquidGlass(
    browser,
    buf,
    Math.round(clip.width),
    Math.round(clip.height),
    path.join(SHOT_DIR, outName)
  );
  manifest[outName] = dims;
}

async function captureRealHomepageCoverBg(browser, baseUrl, outPath) {
  const ctx = await browser.newContext({
    viewport: { width: 794, height: 1123 },
    deviceScaleFactor: 2,
  });
  const p = await ctx.newPage();
  await p.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
  await p.addStyleTag({
    content: `
      header, .hub-copy, .hub-dock, .controls, .module-cta, .crumbs {
        display: none !important;
      }
      /* Keep real glowing starfield, neural orb, and 6 luminous jellyfish unobstructed */
      .home-stage {
        position: fixed !important;
        inset: 0 !important;
        width: 794px !important;
        height: 1123px !important;
      }
      /* Subtle top & bottom dark vignette scrim for native Word typography contrast */
      body::after {
        content: "";
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 9999;
        background: linear-gradient(
          to bottom,
          rgba(4, 7, 18, 0.80) 0%,
          rgba(4, 7, 18, 0.34) 18%,
          rgba(4, 7, 18, 0.0) 32%,
          rgba(4, 7, 18, 0.0) 62%,
          rgba(4, 7, 18, 0.48) 78%,
          rgba(4, 7, 18, 0.90) 100%
        );
      }
    `,
  });
  // Wait for spring physics & WebGL starfield + jellyfish to settle into full bloom
  await p.waitForTimeout(2600);
  await p.screenshot({ path: outPath });
  await ctx.close();
  return { width: 794, height: 1123 };
}

async function main() {
  const coverBgOnly = process.argv.includes("--cover-bg-only");
  const bgOnly = process.argv.includes("--bg-only");
  const vectorsOnly = process.argv.includes("--vectors-only");
  const refreshLatest = process.argv.includes("--refresh-latest");
  const refreshKaoyan = process.argv.includes("--refresh-kaoyan");
  const refreshAllLatest = process.argv.includes("--refresh-all-latest");
  const coverVectorOnly = process.argv.includes("--cover-vector-only");
  await fs.mkdir(DIAG_DIR, { recursive: true });
  await fs.mkdir(SHOT_DIR, { recursive: true });
  let manifest = {};
  if (coverBgOnly || bgOnly || vectorsOnly || refreshLatest || refreshKaoyan || refreshAllLatest || coverVectorOnly) {
    try {
      manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, "utf8"));
    } catch {
      manifest = {};
    }
  }

  console.log("Launching local Edge via playwright-core...");
  const browser = await chromium.launch({ channel: "msedge", headless: true });

  try {
    if (coverVectorOnly) {
      console.log("Rendering brand-new formal A4 full-bleed cover & updated chapter banners...");
      manifest["cover-a4.png"] = await renderSvgToPng(
        browser,
        buildFullBleedCoverA4Svg(),
        path.join(DIAG_DIR, "cover-a4.png"),
        794,
        1123,
        2
      );
      const formalChapters = [
        ["01", "痛点剖析与项目全景介绍", "Problem Analysis, Six-Track Matrix & Real-Time Information Architecture"],
        ["02", "核心优势与差异化创新亮点", "Document-Driven PPT, Evidence Lab, Anti-Bluff Resume & Edge Stage"],
        ["03", "AI 测试体系与多维量化实测", "43 Unit Tests, 36 Agent Benchmark, 80 Hybrid RAG & Live Verification"],
        ["04", "系统关键技术与安全架构", "Edge MediaPipe, 13-Tool MCP, Hybrid RAG, Guardrails & Self-Healing"],
        ["05", "系统核心交互与功能实景图集", "USTC Dual-School Drawer, AI Copilot Orchestration & Resource Hub"],
        ["06", "社会价值、商业潜力与首发声明", "Social Value, Sustainable SaaS Model & Original First-Release Statement"],
        ["07", "原创性声明、开源合规与成本审计", "Original Architecture, License Compliance & Unit Cost Audit"],
      ];
      for (let i = 0; i < formalChapters.length; i++) {
        const [num, title, sub] = formalChapters[i];
        manifest[`chapter-banner-${i + 1}.png`] = await renderSvgToPng(
          browser,
          buildChapterBannerSvg(num, title, sub),
          path.join(DIAG_DIR, `chapter-banner-${i + 1}.png`),
          1400,
          114,
          1.5
        );
      }
      await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
      console.log("Rendered brand-new cover-a4.png & 7 formal chapter banners!");
      return;
    }
    if (refreshAllLatest) {
      console.log("Re-rendering ALL 7 chapter banners + ALL 7 transparent vector diagrams...");
      const chapters = [
        ["01", "痛点洞察与项目全景介绍", "Real Student Pain Points, Six-Track Matrix & Live News Channel"],
        ["02", "核心优势与独家差异化壁垒", "Document-Driven PPT, Evidence Lab, Anti-Bluff Resume & Edge Stage"],
        ["03", "如何把 AI 做稳做实：全量实测体系", "43 Unit Tests, 36 Agent, 80 Hybrid RAG & Live Online E2E"],
        ["04", "支撑体验背后的硬核关键技术", "Edge MediaPipe, 13-Tool MCP, Hybrid RAG, Guardrails & Self-Healing"],
        ["05", "全站细节实机补充图集", "USTC Dual-School Drawer, AI Copilot Orchestration & Resource Hub"],
        ["06", "社会价值、商业潜力与原创首发声明", "Educational Equity, Sustainable SaaS Model & Originality Statement"],
        ["07", "原创边界、开源合规与成本审计", "100% Original Architecture, License Compliance & Unit Cost Audit"],
      ];
      for (let i = 0; i < chapters.length; i++) {
        const [num, title, sub] = chapters[i];
        manifest[`chapter-banner-${i + 1}.png`] = await renderSvgToPng(
          browser,
          buildChapterBannerSvg(num, title, sub),
          path.join(DIAG_DIR, `chapter-banner-${i + 1}.png`),
          1400,
          114,
          1.5
        );
      }
      manifest["vec-1-architecture.png"] = await renderSvgToPng(browser, buildArchitectureSvg(), path.join(DIAG_DIR, "vec-1-architecture.png"), 1280, 680, 1.5);
      manifest["vec-2-user-flow.png"] = await renderSvgToPng(browser, buildUserFlowSvg(), path.join(DIAG_DIR, "vec-2-user-flow.png"), 1280, 350, 1.5);
      manifest["vec-3-ai-testing-pyramid.png"] = await renderSvgToPng(browser, buildTestingPyramidSvg(), path.join(DIAG_DIR, "vec-3-ai-testing-pyramid.png"), 1280, 520, 1.5);
      manifest["vec-4-benchmark-chart.png"] = await renderSvgToPng(browser, buildBenchmarkChartSvg(), path.join(DIAG_DIR, "vec-4-benchmark-chart.png"), 1280, 490, 1.5);
      manifest["vec-5-edge-multimodal.png"] = await renderSvgToPng(browser, buildEdgeMultimodalSvg(), path.join(DIAG_DIR, "vec-5-edge-multimodal.png"), 1280, 490, 1.5);
      manifest["vec-6-mcp-rag-sequence.png"] = await renderSvgToPng(browser, buildMcpSequenceSvg(), path.join(DIAG_DIR, "vec-6-mcp-rag-sequence.png"), 1280, 624, 1.5);
      manifest["vec-7-fact-and-glass.png"] = await renderSvgToPng(browser, buildFactAndGlassSvg(), path.join(DIAG_DIR, "vec-7-fact-and-glass.png"), 1280, 510, 1.5);

      console.log(`Starting temporary Next.js server on port ${PORT} to capture ALL latest Liquid-Glass framed screenshots...`);
      const server = spawn("cmd.exe", ["/c", `npx next start -p ${PORT}`], {
        cwd: ROOT,
        stdio: "ignore",
      });
      try {
        await waitForServer(BASE_URL, 30000);
        const context = await browser.newContext({
          viewport: { width: 1440, height: 960 },
          deviceScaleFactor: 1.5,
        });
        const page = await context.newPage();

        // 1. Homepage & Login
        await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1600);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 840 }, "shot-01-home-hero.png", manifest);

        await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
        await page.waitForTimeout(800);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 840 }, "shot-17-login-page.png", manifest);

        // 2. Login as real reviewer (judge1@review.local) so every screenshot shows managed AI ready + real reviewer UX
        const idInput = page.locator('input[type="text"], input[type="email"]').first();
        const pwInput = page.locator('input[type="password"]').first();
        await idInput.fill("judge1@review.local");
        await pwInput.fill("Judge1@FlowStage2026");
        await page.locator('button[type="submit"]').click();
        await page.waitForURL("**/judge**", { timeout: 15000 });
        await page.waitForTimeout(1000);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 860 }, "shot-18-judge-workbench.png", manifest);

        // 3. Defense Lab (fixed 3-col scrollable layout!) + Tri-Linked Replay + Interview Lab
        await page.goto(`${BASE_URL}/defense-lab?reviewerSample=defense`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1200);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 880 }, "shot-19-defense-lab-audit.png", manifest);

        const replayTab = page.getByText(/原文联动复盘与复练/).first();
        if (await replayTab.count()) {
          await replayTab.click();
          await page.waitForTimeout(900);
          await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 880 }, "shot-20-defense-lab-replay.png", manifest);
        }

        await page.goto(`${BASE_URL}/defense-lab?reviewerSample=interview`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1200);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 880 }, "shot-21-interview-lab.png", manifest);

        // 4. Workspace Dashboard (top cards + scrolled live 3-item news widget!)
        await page.goto(`${BASE_URL}/workspace`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1200);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 860 }, "shot-03-workspace-cards.png", manifest);
        await page.evaluate(() => window.scrollTo(0, 760));
        await page.waitForTimeout(1200);
        await captureFramedClip(browser, page, { x: 0, y: 80, width: 1440, height: 760 }, "shot-25-workspace-news-widget.png", manifest);

        // 5. NEW Flagship: /ppt AI Guided Document-Deconstruction Wizard + Solid Visual-Rich Canvas!
        await page.goto(`${BASE_URL}/ppt`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1000);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 880 }, "shot-13-ppt-studio.png", manifest);

        const wizardTab = page.getByRole("button", { name: /AI 引导创作/ }).first();
        if (await wizardTab.count()) {
          await wizardTab.click();
          await page.waitForTimeout(900);
          await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 880 }, "shot-22-ppt-doc-wizard.png", manifest);
        }

        // 6. NEW Flagship: /news?track=kaogong (Real-time 6-Track Live News Channel!)
        await page.goto(`${BASE_URL}/news?track=kaogong`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector('a[target="_blank"]', { timeout: 15000 });
        await page.waitForTimeout(900);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 880 }, "shot-23-live-news-hub.png", manifest);

        // 7. Updated Kaogong (60 questions live drill + 30 topics live quote bank + radar!)
        await page.goto(`${BASE_URL}/kaogong`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 860 }, "shot-08-kaogong-radar.png", manifest);

        const drillTab = page.getByRole("button", { name: /面试真题专项刷题/ }).first();
        if (await drillTab.count()) {
          await drillTab.click();
          await page.waitForTimeout(700);
          await captureFramedClip(browser, page, { x: 0, y: 76, width: 1440, height: 840 }, "shot-09-kaogong-drill.png", manifest);
        }

        const topicsTab = page.getByRole("button", { name: /时政热点与金句库/ }).first();
        if (await topicsTab.count()) {
          await topicsTab.click();
          await page.waitForTimeout(700);
          await captureFramedClip(browser, page, { x: 0, y: 76, width: 1440, height: 840 }, "shot-24-kaogong-live-topics.png", manifest);
        }

        // 8. Refresh Career, Baoyan, Kaoyan, Abroad, Resume, Studio, Replay, Resources, Copilot with updated Navbar!
        await page.goto(`${BASE_URL}/career`, { waitUntil: "networkidle" });
        await page.waitForTimeout(800);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 860 }, "shot-04-career-radar.png", manifest);

        await page.goto(`${BASE_URL}/baoyan`, { waitUntil: "networkidle" });
        await page.waitForTimeout(800);
        const syncBtn = page.getByRole("button", { name: /一键同步主简历背景/ });
        if (await syncBtn.count()) {
          await syncBtn.click();
          await page.waitForTimeout(400);
        }
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 860 }, "shot-05-baoyan-hub.png", manifest);

        await page.goto(`${BASE_URL}/kaoyan`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        const byMajorTab = page.getByRole("tab", { name: /按专业查学校/ }).first();
        if (await byMajorTab.count()) {
          await byMajorTab.click();
          await page.waitForTimeout(700);
        }
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 860 }, "shot-06-kaoyan-filter.png", manifest);

        const bySchoolTab = page.getByRole("tab", { name: /按学校查专业/ }).first();
        if (await bySchoolTab.count()) {
          await bySchoolTab.click();
          await page.waitForTimeout(500);
        }
        const ustcCard = page.locator("h3", { hasText: "中国科学技术大学" }).first();
        if (await ustcCard.count()) {
          await ustcCard.click();
          await page.waitForTimeout(700);
          await captureFramedClip(browser, page, { x: 860, y: 0, width: 580, height: 960 }, "shot-07-kaoyan-drawer.png", manifest);
        }

        await page.goto(`${BASE_URL}/abroad`, { waitUntil: "networkidle" });
        await page.waitForTimeout(800);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 860 }, "shot-10-abroad-hub.png", manifest);

        await page.goto(`${BASE_URL}/resume`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 870 }, "shot-11-resume-workshop.png", manifest);

        await page.goto(`${BASE_URL}/studio`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 870 }, "shot-14-studio-stage.png", manifest);

        await page.goto(`${BASE_URL}/replay`, { waitUntil: "networkidle" });
        await page.waitForTimeout(800);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 840 }, "shot-15-replay-dashboard.png", manifest);

        await page.goto(`${BASE_URL}/resources`, { waitUntil: "networkidle" });
        await page.waitForTimeout(700);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 840 }, "shot-16b-resources.png", manifest);

        const aiBtn = page.getByRole("button", { name: /AI 领航/ }).first();
        if (await aiBtn.count()) {
          await aiBtn.click();
          await page.waitForTimeout(500);
          await captureFramedClip(browser, page, { x: 860, y: 0, width: 580, height: 960 }, "shot-16-copilot-drawer.png", manifest);
        }

        await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
        await context.close();
        console.log("SUCCESS! Refreshed ALL 7 banners, ALL 7 vector diagrams & ALL 24+ Liquid-Glass framed screenshots!");
        return;
      } finally {
        spawn("taskkill", ["/pid", String(server.pid), "/f", "/t"], { stdio: "ignore" });
      }
    }
    if (refreshKaoyan) {
      console.log("Re-rendering updated vector diagrams (Pyramid 28/28 & Benchmark)...");
      manifest["vec-3-ai-testing-pyramid.png"] = await renderSvgToPng(browser, buildTestingPyramidSvg(), path.join(DIAG_DIR, "vec-3-ai-testing-pyramid.png"), 1280, 520, 1.5);
      manifest["vec-4-benchmark-chart.png"] = await renderSvgToPng(browser, buildBenchmarkChartSvg(), path.join(DIAG_DIR, "vec-4-benchmark-chart.png"), 1280, 490, 1.5);

      console.log(`Starting temporary Next.js server on port ${PORT} for updated Kaoyan bidirectional UI...`);
      const server = spawn("cmd.exe", ["/c", `npx next start -p ${PORT}`], {
        cwd: ROOT,
        stdio: "ignore",
      });
      try {
        await waitForServer(BASE_URL, 30000);
        const context = await browser.newContext({
          viewport: { width: 1440, height: 960 },
          deviceScaleFactor: 1.5,
        });
        const page = await context.newPage();

        // 1. Kaoyan Reverse Major-to-Schools Mode (shot-06-kaoyan-filter.png)
        await page.goto(`${BASE_URL}/kaoyan`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        const byMajorTab = page.getByRole("tab", { name: /按专业查学校/ }).first();
        if (await byMajorTab.count()) {
          await byMajorTab.click();
          await page.waitForTimeout(700);
        }
        await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 830 }, "shot-06-kaoyan-filter.png", manifest);

        // 2. Switch back to By-School Mode -> Open USTC Drawer showing new dark grouped Department->Major->学硕/专硕 Picker (shot-07-kaoyan-drawer.png)
        const bySchoolTab = page.getByRole("tab", { name: /按学校查专业/ }).first();
        if (await bySchoolTab.count()) {
          await bySchoolTab.click();
          await page.waitForTimeout(500);
        }
        const ustcCard = page.locator("h3", { hasText: "中国科学技术大学" }).first();
        if (await ustcCard.count()) {
          await ustcCard.click();
          await page.waitForTimeout(700);
          await captureFramedClip(browser, page, { x: 860, y: 0, width: 580, height: 960 }, "shot-07-kaoyan-drawer.png", manifest);
        }

        await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
        await context.close();
        console.log("SUCCESS! Refreshed Kaoyan bidirectional screenshots & 28/28 vector charts!");
        return;
      } finally {
        spawn("taskkill", ["/pid", String(server.pid), "/f", "/t"], { stdio: "ignore" });
      }
    }
    if (refreshLatest) {
      console.log("Re-rendering updated vector diagrams (Pyramid & Benchmark)...");
      manifest["vec-3-ai-testing-pyramid.png"] = await renderSvgToPng(browser, buildTestingPyramidSvg(), path.join(DIAG_DIR, "vec-3-ai-testing-pyramid.png"), 1280, 520, 1.5);
      manifest["vec-4-benchmark-chart.png"] = await renderSvgToPng(browser, buildBenchmarkChartSvg(), path.join(DIAG_DIR, "vec-4-benchmark-chart.png"), 1280, 490, 1.5);

      console.log(`Starting temporary Next.js server on port ${PORT} for latest UI screenshots...`);
      const server = spawn("cmd.exe", ["/c", `npx next start -p ${PORT}`], {
        cwd: ROOT,
        stdio: "ignore",
      });

      try {
        await waitForServer(BASE_URL, 30000);
        const context = await browser.newContext({
          viewport: { width: 1440, height: 960 },
          deviceScaleFactor: 1.5,
        });
        const page = await context.newPage();

        // 1. Fresh Homepage (with updated topbar: 登录 / 注册 + 进入工作台)
        await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1800);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 840 }, "shot-01-home-hero.png", manifest);

        // 2. Fresh Server-Verified Login Page (/login)
        await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 840 }, "shot-17-login-page.png", manifest);

        // 3. Real Server-Side Reviewer Login -> /judge Reviewer Workbench
        const idInput = page.locator('input[type="text"], input[type="email"]').first();
        const pwInput = page.locator('input[type="password"]').first();
        await idInput.fill("judge1@review.local");
        await pwInput.fill("Judge1@FlowStage2026");
        await page.locator('button[type="submit"]').click();
        await page.waitForURL("**/judge**", { timeout: 15000 });
        await page.waitForTimeout(1000);
        await captureFramedClip(browser, page, { x: 0, y: 64, width: 1440, height: 830 }, "shot-18-judge-workbench.png", manifest);

        // 4. Flagship /defense-lab (Defense Reviewer Sample: Material Audit & Tri-Linked Replay)
        await page.goto(`${BASE_URL}/defense-lab?reviewerSample=defense`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1400);
        await captureFramedClip(browser, page, { x: 0, y: 64, width: 1440, height: 850 }, "shot-19-defense-lab-audit.png", manifest);

        // Click into Tri-Linked Replay tab
        const replayTab = page.getByText(/原文联动复盘与复练/).first();
        if (await replayTab.count()) {
          await replayTab.click();
          await page.waitForTimeout(1000);
          await captureFramedClip(browser, page, { x: 0, y: 64, width: 1440, height: 850 }, "shot-20-defense-lab-replay.png", manifest);
        }

        // 5. Flagship /defense-lab?reviewerSample=interview (Job Interview Second Core Loop)
        await page.goto(`${BASE_URL}/defense-lab?reviewerSample=interview`, { waitUntil: "networkidle" });
        await page.waitForTimeout(1400);
        await captureFramedClip(browser, page, { x: 0, y: 64, width: 1440, height: 850 }, "shot-21-interview-lab.png", manifest);

        // 6. Refresh Workspace Dashboard (/workspace) as logged-in reviewer
        await page.goto(`${BASE_URL}/workspace`, { waitUntil: "networkidle" });
        await page.waitForTimeout(900);
        await captureFramedClip(browser, page, { x: 0, y: 66, width: 1440, height: 760 }, "shot-03-workspace-cards.png", manifest);

        await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
        await context.close();
        console.log("SUCCESS! Refreshed vector charts & captured 7 latest production screenshots!");
        return;
      } finally {
        spawn("taskkill", ["/pid", String(server.pid), "/f", "/t"], { stdio: "ignore" });
      }
    }
    if (vectorsOnly) {
      console.log("Re-rendering all 7 transparent cutout vector diagrams...");
      manifest["vec-1-architecture.png"] = await renderSvgToPng(browser, buildArchitectureSvg(), path.join(DIAG_DIR, "vec-1-architecture.png"), 1280, 680, 1.5);
      manifest["vec-2-user-flow.png"] = await renderSvgToPng(browser, buildUserFlowSvg(), path.join(DIAG_DIR, "vec-2-user-flow.png"), 1280, 350, 1.5);
      manifest["vec-3-ai-testing-pyramid.png"] = await renderSvgToPng(browser, buildTestingPyramidSvg(), path.join(DIAG_DIR, "vec-3-ai-testing-pyramid.png"), 1280, 520, 1.5);
      manifest["vec-4-benchmark-chart.png"] = await renderSvgToPng(browser, buildBenchmarkChartSvg(), path.join(DIAG_DIR, "vec-4-benchmark-chart.png"), 1280, 490, 1.5);
      manifest["vec-5-edge-multimodal.png"] = await renderSvgToPng(browser, buildEdgeMultimodalSvg(), path.join(DIAG_DIR, "vec-5-edge-multimodal.png"), 1280, 490, 1.5);
      manifest["vec-6-mcp-rag-sequence.png"] = await renderSvgToPng(browser, buildMcpSequenceSvg(), path.join(DIAG_DIR, "vec-6-mcp-rag-sequence.png"), 1280, 624, 1.5);
      manifest["vec-7-fact-and-glass.png"] = await renderSvgToPng(browser, buildFactAndGlassSvg(), path.join(DIAG_DIR, "vec-7-fact-and-glass.png"), 1280, 510, 1.5);
      await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
      console.log("Updated all 7 transparent vector diagrams successfully!");
      return;
    }
    console.log("Rendering enhanced light celestial body page background...");
    manifest["page-bg-celestial.png"] = await renderSvgToPng(
      browser,
      buildCelestialPageBgSvg(),
      path.join(DIAG_DIR, "page-bg-celestial.png"),
      794,
      1123,
      1.5
    );
    if (bgOnly) {
      await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
      console.log("Updated page-bg-celestial.png successfully!");
      return;
    }

    if (!coverBgOnly) {
      const chapters = [
        ["01", "项目详情及使用方式", "Project Overview, Six-Track Matrix & Quickstart Guide"],
        ["02", "项目核心亮点", "Core Innovations, Anti-Hallucination & Liquid Glass UX"],
        ["03", "AI 测试技术落地使用情况概述", "Automated Testing, Benchmark Metrics & Quality Gates"],
        ["04", "项目中涉及的关键技术", "Edge MediaPipe, Web Audio DSP, MCP, Dual-Mode RAG & Optical CSS"],
        ["05", "项目核心实机功能图集", "Live Application Feature Showcase & Interaction Gallery"],
        ["06", "项目既往发表与获奖情况说明", "Originality & First-Release Declaration"],
        ["07", "原创性与第三方素材/开源说明", "Original Architecture & Third-Party License Compliance"],
      ];
      for (let i = 0; i < chapters.length; i++) {
        const [num, title, sub] = chapters[i];
        manifest[`chapter-banner-${i + 1}.png`] = await renderSvgToPng(
          browser,
          buildChapterBannerSvg(num, title, sub),
          path.join(DIAG_DIR, `chapter-banner-${i + 1}.png`),
          1400,
          114,
          1.5
        );
      }

      manifest["vec-1-architecture.png"] = await renderSvgToPng(browser, buildArchitectureSvg(), path.join(DIAG_DIR, "vec-1-architecture.png"), 1280, 680, 1.5);
      manifest["vec-2-user-flow.png"] = await renderSvgToPng(browser, buildUserFlowSvg(), path.join(DIAG_DIR, "vec-2-user-flow.png"), 1280, 350, 1.5);
      manifest["vec-3-ai-testing-pyramid.png"] = await renderSvgToPng(browser, buildTestingPyramidSvg(), path.join(DIAG_DIR, "vec-3-ai-testing-pyramid.png"), 1280, 520, 1.5);
      manifest["vec-4-benchmark-chart.png"] = await renderSvgToPng(browser, buildBenchmarkChartSvg(), path.join(DIAG_DIR, "vec-4-benchmark-chart.png"), 1280, 490, 1.5);
      manifest["vec-5-edge-multimodal.png"] = await renderSvgToPng(browser, buildEdgeMultimodalSvg(), path.join(DIAG_DIR, "vec-5-edge-multimodal.png"), 1280, 490, 1.5);
      manifest["vec-6-mcp-rag-sequence.png"] = await renderSvgToPng(browser, buildMcpSequenceSvg(), path.join(DIAG_DIR, "vec-6-mcp-rag-sequence.png"), 1280, 624, 1.5);
      manifest["vec-7-fact-and-glass.png"] = await renderSvgToPng(browser, buildFactAndGlassSvg(), path.join(DIAG_DIR, "vec-7-fact-and-glass.png"), 1280, 510, 1.5);
    }

    console.log(`Starting temporary Next.js server on port ${PORT}...`);
    const server = spawn("cmd.exe", ["/c", `npx next start -p ${PORT}`], {
      cwd: ROOT,
      stdio: "ignore",
    });

    try {
      await waitForServer(BASE_URL, 30000);
      console.log("Server ready. Capturing REAL live homepage WebGL starfield & jellyfish cover background...");
      manifest["cover-a4.png"] = await captureRealHomepageCoverBg(
        browser,
        BASE_URL,
        path.join(DIAG_DIR, "cover-a4.png")
      );

      if (coverBgOnly) {
        await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
        console.log("Updated cover-a4.png & page-bg-celestial.png successfully!");
        return;
      }

      console.log("Capturing complete, unbroken UI blocks with Liquid Glass framing...");

      const context = await browser.newContext({
        viewport: { width: 1440, height: 960 },
        deviceScaleFactor: 1.5,
      });
      const page = await context.newPage();

      // Shot 01: Homepage complete hero & glowing jellyfish
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1600);
      await captureFramedClip(browser, page, { x: 0, y: 0, width: 1440, height: 840 }, "shot-01-home-hero.png", manifest);

      // Seed Demo session + sample collected jobs (for screenshot completeness only)
      await page.evaluate(() => {
        const demoUser = {
          id: "judge-demo",
          name: "大赛评委",
          identifier: "judge@flowstage.demo",
          mode: "demo",
        };
        window.localStorage.setItem("flowstage-session", JSON.stringify(demoUser));
        window.localStorage.setItem("flowstage-workflow-track-v1", "career");
        window.localStorage.setItem("fs-u:demo:workflowTrack", "career");
        window.localStorage.setItem("fs-u:demo:trackChosen", "1");
        window.localStorage.setItem("fs-u:judge-demo:workflowTrack", "career");
        window.localStorage.setItem("fs-u:judge-demo:trackChosen", "1");

        const sampleJobs = [
          {
            id: "demo-job-1",
            title: "前端与 AI 应用研发实习生",
            company: "字节跳动 · Seed / 飞书",
            salary: "400-500元/天",
            city: "上海 / 杭州",
            source: "BOSS直聘",
            jd: "负责 Next.js / React / TypeScript 与 AI Agent 交互界面开发，熟悉 SSE 流式输出、前端性能优化与端侧 WebAssembly 集成。",
            collectedAt: "2026-12-08",
          },
          {
            id: "demo-job-2",
            title: "AI 全栈开发工程师（校招）",
            company: "阿里云 · 通义实验室",
            salary: "25-35K·16薪",
            city: "杭州",
            source: "牛客网校招",
            jd: "参与大模型应用平台、MCP 工具编排与 RAG 知识库全栈研发，精通 TypeScript、Node.js、向量检索与工程化测试。",
            collectedAt: "2026-12-08",
          },
        ];
        window.localStorage.setItem("fs-u:demo:collectedJobs", JSON.stringify(sampleJobs));
        window.localStorage.setItem("fs-u:judge-demo:collectedJobs", JSON.stringify(sampleJobs));
        window.localStorage.setItem("flowstage-collected-jobs-v1", JSON.stringify(sampleJobs));
      });

      // Shot 03: Workspace complete 6-track cards or dashboard (full width 1440, complete card height)
      await page.goto(`${BASE_URL}/workspace`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await captureFramedClip(browser, page, { x: 0, y: 66, width: 1440, height: 760 }, "shot-03-workspace-cards.png", manifest);

      // Shot 02: Compact Navbar + Dropdown Menu (complete)
      const acctBtn = page.locator('button[aria-label="账号与快捷设置菜单"]');
      if (await acctBtn.count()) {
        await acctBtn.click();
        await page.waitForTimeout(350);
        await captureFramedClip(browser, page, { x: 860, y: 0, width: 580, height: 390 }, "shot-02-navbar-menu.png", manifest);
      }

      // Shot 04: Career job radar (complete top radar + seeded comparison pool, zero cut-off)
      await page.goto(`${BASE_URL}/career`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 820 }, "shot-04-career-radar.png", manifest);

      // Shot 05: Baoyan hub with synced resume
      await page.goto(`${BASE_URL}/baoyan`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      const syncBtn = page.getByRole("button", { name: /一键同步主简历背景/ });
      if (await syncBtn.count()) {
        await syncBtn.click();
        await page.waitForTimeout(400);
      }
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 820 }, "shot-05-baoyan-hub.png", manifest);

      // Shot 06: Kaoyan filter bar (with year selector) & 2 complete rows of cards
      await page.goto(`${BASE_URL}/kaoyan`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 830 }, "shot-06-kaoyan-filter.png", manifest);

      // Shot 07: Kaoyan detail drawer for 中国科学技术大学 (complete right drawer)
      const ustcCard = page.locator("h3", { hasText: "中国科学技术大学" }).first();
      if (await ustcCard.count()) {
        await ustcCard.click();
        await page.waitForTimeout(600);
        await captureFramedClip(browser, page, { x: 860, y: 0, width: 580, height: 960 }, "shot-07-kaoyan-drawer.png", manifest);
      }

      // Shot 08 & 09: Kaogong radar & 36-question drill (complete)
      await page.goto(`${BASE_URL}/kaogong`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 810 }, "shot-08-kaogong-radar.png", manifest);
      const drillTab = page.getByRole("button", { name: /面试刷题|真题/ }).first();
      if (await drillTab.count()) {
        await drillTab.click();
        await page.waitForTimeout(500);
      }
      await captureFramedClip(browser, page, { x: 0, y: 180, width: 1440, height: 740 }, "shot-09-kaogong-drill.png", manifest);

      // Shot 10: Abroad 6-region comparison (complete)
      await page.goto(`${BASE_URL}/abroad`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 830 }, "shot-10-abroad-hub.png", manifest);

      // Shot 11 & 12: Resume workshop + academic alignment (complete)
      await page.goto(`${BASE_URL}/resume`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 850 }, "shot-11-resume-workshop.png", manifest);

      await page.evaluate(() => {
        window.localStorage.setItem("flowstage-workflow-track-v1", "baoyan");
        window.localStorage.setItem("fs-u:demo:workflowTrack", "baoyan");
        window.localStorage.setItem("fs-u:judge-demo:workflowTrack", "baoyan");
      });
      await page.goto(`${BASE_URL}/resume`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      const alignBtn = page.getByRole("button", { name: /院校|导师|对齐/ }).first();
      if (await alignBtn.count()) {
        await alignBtn.click();
        await page.waitForTimeout(500);
      }
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 830 }, "shot-12-resume-alignment.png", manifest);

      // Shot 13: PPT Studio (complete canvas + toolbar)
      await page.goto(`${BASE_URL}/ppt`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 860 }, "shot-13-ppt-studio.png", manifest);

      // Shot 14: Studio stage (complete cockpit)
      await page.goto(`${BASE_URL}/studio`, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 860 }, "shot-14-studio-stage.png", manifest);

      // Shot 15: Replay dashboard (complete)
      await page.goto(`${BASE_URL}/replay`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 790 }, "shot-15-replay-dashboard.png", manifest);

      // Shot 16 & 16b: Resources & AI Copilot Drawer
      await page.goto(`${BASE_URL}/resources`, { waitUntil: "networkidle" });
      await page.waitForTimeout(700);
      await captureFramedClip(browser, page, { x: 0, y: 68, width: 1440, height: 790 }, "shot-16b-resources.png", manifest);

      const aiBtn = page.getByRole("button", { name: /AI 领航/ }).first();
      if (await aiBtn.count()) {
        await aiBtn.click();
        await page.waitForTimeout(500);
      }
      await captureFramedClip(browser, page, { x: 860, y: 0, width: 580, height: 960 }, "shot-16-copilot-drawer.png", manifest);

      await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
      await context.close();
      console.log("All v2 A4 cover, celestial bg, diagrams & liquid-glass framed screenshots saved!");
    } finally {
      spawn("taskkill", ["/pid", String(server.pid), "/f", "/t"], { stdio: "ignore" });
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
