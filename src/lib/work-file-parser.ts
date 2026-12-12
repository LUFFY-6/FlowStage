import type {
  PortfolioWork,
  WorkCategory,
  WorkSlidePreview,
} from "@/types/portfolio";
import type { StudioQuestion } from "@/data/mocks/studio-mock";

function formatToday(): string {
  return new Date().toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function stripXmlTags(xml: string): string {
  return xml
    .replace(/<a:p[^>]*>|<w:p[^>]*>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

/**
 * Lightweight browser-native ZIP entry extractor for .docx and .pptx
 * Uses native DecompressionStream("deflate-raw") with zero external packages.
 */
async function extractZipXmlEntries(
  buffer: ArrayBuffer,
  predicate: (name: string) => boolean
): Promise<{ name: string; text: string }[]> {
  const results: { name: string; text: string }[] = [];
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return results;

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");

  for (let i = 0; i < cdEntries; i++) {
    if (cdOffset + 46 > bytes.length) break;
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;

    const compression = view.getUint16(cdOffset + 10, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const name = decoder.decode(
      bytes.slice(cdOffset + 46, cdOffset + 46 + nameLen)
    );
    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (!predicate(name)) continue;

    try {
      const lNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
      const compressed = bytes.slice(dataStart, dataStart + compressedSize);

      if (compression === 0) {
        results.push({ name, text: decoder.decode(compressed) });
      } else if (
        compression === 8 &&
        typeof DecompressionStream !== "undefined"
      ) {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        writer.write(compressed);
        writer.close();
        const outBuf = await new Response(ds.readable).arrayBuffer();
        results.push({ name, text: decoder.decode(outBuf) });
      }
    } catch {
      // skip malformed entry
    }
  }

  return results;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("读取文件失败"));
    reader.readAsDataURL(file);
  });
}

function splitCleanLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4);
}

export async function parseUploadedWorkFile(
  file: File,
  preferredCategory?: WorkCategory
): Promise<PortfolioWork> {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const baseName = file.name.replace(/\.[^.]+$/, "");

  const category: WorkCategory =
    preferredCategory ??
    (ext === "pptx" || ext === "ppt"
      ? "ppt"
      : ext === "md" || ext === "txt"
      ? "script"
      : /ppt|答辩|路演|课件|演示|slide/i.test(file.name)
      ? "ppt"
      : /稿|介绍|摘要|演讲|script/i.test(file.name)
      ? "script"
      : "resume");

  let extractedText = "";
  let slides: WorkSlidePreview[] | undefined;
  let pdfDataUrl: string | undefined;
  let originalObjectUrl: string | undefined;

  if (ext === "txt" || ext === "md" || ext === "json") {
    extractedText = await file.text();
  } else if (ext === "docx") {
    const buf = await file.arrayBuffer();
    const entries = await extractZipXmlEntries(
      buf,
      (name) => name === "word/document.xml"
    );
    extractedText = entries.map((e) => stripXmlTags(e.text)).join("\n");
  } else if (ext === "pptx") {
    const buf = await file.arrayBuffer();
    const entries = await extractZipXmlEntries(buf, (name) =>
      /^ppt\/slides\/slide\d+\.xml$/.test(name)
    );
    entries.sort((a, b) => {
      const na = Number(a.name.match(/\d+/)?.[0] || 0);
      const nb = Number(b.name.match(/\d+/)?.[0] || 0);
      return na - nb;
    });
    slides = entries.map((entry, idx) => {
      const lines = splitCleanLines(stripXmlTags(entry.text));
      return {
        title: lines[0]?.slice(0, 48) || `第 ${idx + 1} 页幻灯片`,
        bullets:
          lines.slice(1, 5).length > 0
            ? lines.slice(1, 5)
            : ["围绕本页核心观点进行阐述与量化数据佐证。"],
        budgetSeconds: idx === 0 ? 40 : 60,
      };
    });
    extractedText = slides
      .map((s) => `${s.title}\n${s.bullets.join("\n")}`)
      .join("\n\n");
  } else if (ext === "pdf") {
    // Always preserve original PDF via zero-limit ObjectURL for 100% pixel-identical rendering
    originalObjectUrl = URL.createObjectURL(file);
    if (file.size <= 3 * 1024 * 1024) {
      pdfDataUrl = await readFileAsDataUrl(file);
    }
    const buf = await file.arrayBuffer();
    const rawLatin = new TextDecoder("latin1").decode(buf);
    const readableChunks = rawLatin.match(/[\u4e00-\u9fa5A-Za-z0-9][A-Za-z0-9\s.,:;/()\-+%]{8,}/g);
    extractedText =
      readableChunks?.slice(0, 30).join("\n") ||
      `已完整保留原版 PDF 文档《${baseName}》，演练舞台将直接展示原版画面。`;

    if (category === "ppt") {
      slides = [
        {
          title: `${baseName} · 原版 PDF 完整呈现`,
          bullets: [
            "已完整保留原版 PDF 排版、图表与配色，可直接在舞台大屏翻页放映",
            "右侧同步计时与评委提问，兼顾原版观感与控时演练",
          ],
          budgetSeconds: 60,
        },
      ];
    }
  } else if (["png", "jpg", "jpeg", "webp"].includes(ext)) {
    const imgUrl = await readFileAsDataUrl(file);
    originalObjectUrl = URL.createObjectURL(file);
    extractedText = `原版图片作品《${baseName}》`;
    if (category === "ppt") {
      slides = [
        {
          title: baseName,
          bullets: ["已完整保留原版幻灯片画面，结合展示内容流畅讲解"],
          budgetSeconds: 55,
          imageUrl: imgUrl,
        },
      ];
    }
  }

  const lines = splitCleanLines(extractedText);
  const highlights =
    lines.length > 0
      ? lines.slice(0, 6)
      : [`围绕《${baseName}》的核心内容展开结构化陈述与深挖应答。`];

  if (category === "ppt" && (!slides || slides.length === 0)) {
    slides = [
      {
        title: baseName,
        bullets: highlights.slice(0, 3),
        budgetSeconds: 50,
      },
      {
        title: `${baseName} · 核心技术与落地成效`,
        bullets:
          highlights.slice(3, 6).length > 0
            ? highlights.slice(3, 6)
            : ["拆解核心方案架构与可验证量化指标", "总结工程亮点与后续演进方向"],
        budgetSeconds: 60,
      },
    ];
  }

  return {
    id: `work-up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    title: baseName,
    subtitle:
      category === "ppt"
        ? `本地上传 ${ext.toUpperCase()} · ${slides?.length ?? 1} 页`
        : category === "script"
        ? `本地上传 ${ext.toUpperCase()} · 约 ${Math.max(80, extractedText.length)} 字`
        : `本地上传 ${ext.toUpperCase()} 简历`,
    source: "uploaded",
    fileName: file.name,
    fileFormat: ext.toUpperCase() || "FILE",
    updatedAt: formatToday(),
    extractedText: extractedText || baseName,
    highlights,
    slides,
    pdfDataUrl,
    originalObjectUrl,
  };
}

/**
 * Generates tailored rehearsal questions strictly grounded in the chosen PortfolioWork.
 */
export function buildQuestionsForWork(
  work: PortfolioWork,
  style: "gentle" | "strict" | "judge"
): StudioQuestion[] {
  const toneTag =
    style === "gentle"
      ? "温和引导追问"
      : style === "judge"
      ? "答辩评委提问"
      : "大厂压力深挖";

  if (work.category === "ppt") {
    const slideTitles = (work.slides ?? []).map((s) => s.title);
    const s1 = slideTitles[0] || work.title;
    const s2 = slideTitles[1] || "核心架构与技术方案";
    const s3 = slideTitles[2] || "实测数据与落地价值";
    return [
      {
        id: `${work.id}-q1`,
        sourceRef: `源自课件《${work.title}》 · 整体立意`,
        tag: toneTag,
        title: `核心创新点与差异化价值`,
        question: `评委刚听完你关于「${s1}」的陈述——相比市面上或业内已有的成熟方案，你的作品最不可替代的 1 个核心创新点是什么？为什么不是简单套壳？`,
        coachKeywords: [
          { keyword: "痛点差异化切入", detail: "先用一句话界定竞品没解决的具体场景缺口" },
          { keyword: "底层机制创新", detail: "说明自研架构、端侧推理或闭环设计的真实壁垒" },
          { keyword: "实测对比数据", detail: "用耗时、准确率或成本对比佐证优势" },
        ],
        targetDurationSec: 75,
      },
      {
        id: `${work.id}-q2`,
        sourceRef: `源自课件《${work.title}》 · ${s2}`,
        tag: toneTag,
        title: `技术瓶颈与真实踩坑复盘`,
        question: `在「${s2}」这一页展示的方案里，你在开发过程中遇到过最棘手的性能或边界问题是什么？最后做了哪些架构权衡才解决的？`,
        coachKeywords: [
          { keyword: "复现具体故障现象", detail: "讲清当时报错、卡顿或指标不达标的真实数据" },
          { keyword: "多方案对比取舍", detail: "对比方案 A 与方案 B 的利弊，体现工程判断力" },
          { keyword: "上线后回归验证", detail: "给出优化前后的指标对比结果" },
        ],
        targetDurationSec: 80,
      },
      {
        id: `${work.id}-q3`,
        sourceRef: `源自课件《${work.title}》 · ${s3}`,
        tag: toneTag,
        title: `大规模落地与后续演进`,
        question: `如果把「${work.title}」推广到 10 倍以上的真实用户并发或更复杂的生产环境，「${s3}」里提到的能力最先会遇到什么瓶颈？你打算怎么演进？`,
        coachKeywords: [
          { keyword: "主动识别短板边界", detail: "坦诚说明当前版本的假设条件与极限阈值" },
          { keyword: "分阶段扩容路线", detail: "给出短期兜底与中长期架构演进方案" },
          { keyword: "商业/社会价值收口", detail: "回归项目对目标人群的长期价值" },
        ],
        targetDurationSec: 70,
      },
    ];
  }

  if (work.category === "script") {
    const excerpt = work.highlights[0]?.slice(0, 42) || work.title;
    return [
      {
        id: `${work.id}-q1`,
        sourceRef: `源自讲稿《${work.title}》`,
        tag: "脱稿流畅度演练",
        title: "完整脱稿陈述与重点强调",
        question: `请结合你的讲稿《${work.title}》（开篇：“${excerpt}…”），尝试尽量减少低头看稿，用清晰的停顿和重音完成一段 90 秒核心陈述。`,
        coachKeywords: [
          { keyword: "开场 15 秒抓注意力", detail: "直抛核心结论与个人亮点，避免流水账" },
          { keyword: "三段式结构停顿", detail: "每讲完一个要点停顿 0.8 秒并直视镜头" },
          { keyword: "结尾金句收口", detail: "用一句话总结你能为团队带来的价值" },
        ],
        targetDurationSec: 90,
      },
      {
        id: `${work.id}-q2`,
        sourceRef: `源自讲稿《${work.title}》`,
        tag: toneTag,
        title: "即兴延展与细节追问",
        question: `针对你刚才讲稿中最核心的那段经历，如果面试官突然打断并要求你只用 30 秒讲清「你个人最核心的贡献」，你会怎么压缩表达？`,
        coachKeywords: [
          { keyword: "剥离团队背景", detail: "聚焦“我主导/我设计/我解决”的具体动作" },
          { keyword: "锚定单一核心指标", detail: "只保留最有说服力的 1-2 个量化数字" },
          { keyword: "语速稳在 180 字/分", detail: "越是被打断越要稳住呼吸与语速" },
        ],
        targetDurationSec: 45,
      },
    ];
  }

  // Resume work
  const h1 = work.highlights[0]?.slice(0, 52) || work.title;
  const h2 = work.highlights[1]?.slice(0, 52) || "核心模块性能优化与稳定性保障";
  const h3 = work.highlights[2]?.slice(0, 52) || "工程化测试与边界异常处理";

  return [
    {
      id: `${work.id}-q1`,
      sourceRef: `源自简历《${work.title}》 · 核心经历 01`,
      tag: toneTag,
      title: "核心项目架构与量化口径核验",
      question:
        style === "gentle"
          ? `我看你在《${work.title}》里重点写了「${h1}」，能先用 STAR 结构带我了解一下这个项目的背景、你负责的部分以及最终效果吗？`
          : `你在简历《${work.title}》中写到「${h1}」——请直接拆解底层的核心实现原理，以及你这里提到的效果或指标具体是怎么压测验证出来的？`,
      coachKeywords: [
        { keyword: "一句话交代痛点与架构", detail: "先说清业务约束与整体模块划分" },
        { keyword: "拆解底层关键机制", detail: "点出核心数据结构、协议或调度原理" },
        { keyword: "坦诚说明实测口径", detail: "说明测试环境、并发规模与 P95 指标口径" },
      ],
      targetDurationSec: 90,
    },
    {
      id: `${work.id}-q2`,
      sourceRef: `源自简历《${work.title}》 · 核心经历 02`,
      tag: toneTag,
      title: "技术选型权衡与踩坑排查",
      question: `关于简历里的「${h2}」，当时有没有考虑过其他替代技术方案？落地过程中最难排查的一个线上或测试 Bug 是什么？`,
      coachKeywords: [
        { keyword: "选型对比维度", detail: "从性能、开发成本、生态成熟度三维度说明取舍" },
        { keyword: "定位排查工具链", detail: "说明如何用监控面板、日志或 Profiler 定位根因" },
        { keyword: "沉淀防复发机制", detail: "总结修复后的自动化测试或规范沉淀" },
      ],
      targetDurationSec: 80,
    },
    {
      id: `${work.id}-q3`,
      sourceRef: `源自简历《${work.title}》 · 边界与抗压`,
      tag: toneTag,
      title: "极端异常与 10 倍流量兜底",
      question: `结合你简历中的「${h3}」，如果遇到弱网超时、流量突增 10 倍或上游依赖不可用，你的兜底降级和监控告警是怎么设计的？`,
      coachKeywords: [
        { keyword: "分层降级策略", detail: "超时熔断、本地缓存兜底与队列重试" },
        { keyword: "可观测性指标", detail: "明确报警阈值与故障恢复 SLA" },
        { keyword: "反问深化交流", detail: "回答收口时可顺势询问团队当前的治理实践" },
      ],
      targetDurationSec: 75,
    },
  ];
}
