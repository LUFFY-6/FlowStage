import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  HorizontalPositionRelativeFrom,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  SectionType,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  TextWrappingType,
  VerticalAlign,
  VerticalPositionRelativeFrom,
  WidthType,
} from "docx";
import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, ".doc-assets");
const DIAG_DIR = path.join(ASSETS_DIR, "diagrams");
const SHOT_DIR = path.join(ASSETS_DIR, "screenshots");
const MANIFEST_PATH = path.join(ASSETS_DIR, "manifest.json");
const OUT_FILE = path.join(ROOT, "FlowStage_传智杯参赛技术文稿_终版.docx");

const NAVY = "0F172A";
const NAVY_MID = "1E3A8A";
const GOLD = "C8A258";
const SLATE = "334155";
const MUTED = "64748B";
const BORDER = "CBD5E1";
const SURFACE = "F8FAFC";
const FONT = "Microsoft YaHei";

type Manifest = Record<string, { width: number; height: number }>;

let manifest: Manifest = {};

async function loadInlineImage(filePath: string, targetWidth: number) {
  const data = await fs.readFile(filePath);
  const key = path.basename(filePath);
  const dims = manifest[key];
  if (!dims) {
    throw new Error(`Missing manifest entry for ${key}`);
  }
  const height = Math.round((targetWidth * dims.height) / dims.width);
  return new ImageRun({
    data,
    type: "png",
    transformation: { width: targetWidth, height },
  });
}

async function loadFullPageImage(filePath: string) {
  const data = await fs.readFile(filePath);
  return new ImageRun({
    data,
    type: "png",
    transformation: { width: 794, height: 1123 },
    floating: {
      horizontalPosition: {
        relative: HorizontalPositionRelativeFrom.PAGE,
        offset: 0,
      },
      verticalPosition: {
        relative: VerticalPositionRelativeFrom.PAGE,
        offset: 0,
      },
      wrap: {
        type: TextWrappingType.NONE,
      },
      behindDocument: true,
    },
  });
}

function pBody(text: string, spaceAfter = 115) {
  return new Paragraph({
    spacing: { line: 325, after: spaceAfter },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: 20, // 10pt crisp publication typography
        color: SLATE,
      }),
    ],
  });
}

function pBullet(lead: string, detail: string) {
  return new Paragraph({
    spacing: { line: 310, after: 85 },
    indent: { left: 300, hanging: 170 },
    children: [
      new TextRun({ text: "◆  ", font: FONT, size: 18, color: GOLD, bold: true }),
      new TextRun({ text: `${lead}：`, font: FONT, size: 20, color: NAVY, bold: true }),
      new TextRun({ text: detail, font: FONT, size: 20, color: SLATE }),
    ],
  });
}

function h2(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: true,
    spacing: { before: 210, after: 110 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 6, color: GOLD },
    },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: 25, // 12.5pt
        bold: true,
        color: NAVY,
      }),
    ],
  });
}

function h3(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    keepNext: true,
    spacing: { before: 150, after: 80 },
    children: [
      new TextRun({ text: "▎ ", font: FONT, size: 21, color: GOLD, bold: true }),
      new TextRun({ text, font: FONT, size: 21, bold: true, color: NAVY_MID }),
    ],
  });
}

function kpiStrip(items: { value: string; label: string; sub: string }[]) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: items.map(
          (item) =>
            new TableCell({
              width: { size: Math.floor(100 / items.length), type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: NAVY },
              verticalAlign: VerticalAlign.CENTER,
              borders: {
                top: { style: BorderStyle.SINGLE, size: 10, color: GOLD },
                bottom: { style: BorderStyle.SINGLE, size: 6, color: "1E293B" },
                left: { style: BorderStyle.SINGLE, size: 6, color: "FFFFFF" },
                right: { style: BorderStyle.SINGLE, size: 6, color: "FFFFFF" },
              },
              margins: { top: 110, bottom: 110, left: 95, right: 95 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 35 },
                  children: [
                    new TextRun({
                      text: item.value,
                      font: FONT,
                      size: 28,
                      bold: true,
                      color: "F5D78E",
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 25 },
                  children: [
                    new TextRun({
                      text: item.label,
                      font: FONT,
                      size: 17,
                      bold: true,
                      color: "FFFFFF",
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                  children: [
                    new TextRun({
                      text: item.sub,
                      font: FONT,
                      size: 14,
                      color: "CBD5E1",
                    }),
                  ],
                }),
              ],
            })
        ),
      }),
    ],
  });
}

function calloutBox(title: string, lines: string[], accent = NAVY_MID, fill = "F1F5F9") {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
              right: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
              left: { style: BorderStyle.SINGLE, size: 24, color: accent },
            },
            margins: { top: 120, bottom: 120, left: 180, right: 160 },
            children: [
              new Paragraph({
                keepNext: true,
                spacing: { after: 60 },
                children: [
                  new TextRun({ text: title, font: FONT, size: 20, bold: true, color: NAVY }),
                ],
              }),
              ...lines.map(
                (line, idx) =>
                  new Paragraph({
                    spacing: { line: 300, after: idx === lines.length - 1 ? 0 : 45 },
                    children: [
                      new TextRun({ text: line, font: FONT, size: 19, color: SLATE }),
                    ],
                  })
              ),
            ],
          }),
        ],
      }),
    ],
  });
}

function styledTable(headers: string[], rows: string[][], colWidths?: number[]) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: headers.map(
          (h, idx) =>
            new TableCell({
              width: colWidths ? { size: colWidths[idx], type: WidthType.PERCENTAGE } : undefined,
              shading: { type: ShadingType.CLEAR, fill: NAVY },
              verticalAlign: VerticalAlign.CENTER,
              borders: {
                top: { style: BorderStyle.SINGLE, size: 6, color: GOLD },
                bottom: { style: BorderStyle.SINGLE, size: 8, color: GOLD },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE },
              },
              margins: { top: 95, bottom: 95, left: 115, right: 115 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: h, font: FONT, size: 18, bold: true, color: "FFFFFF" }),
                  ],
                }),
              ],
            })
        ),
      }),
      ...rows.map(
        (r, rIdx) =>
          new TableRow({
            cantSplit: true,
            children: r.map(
              (cell, idx) =>
                new TableCell({
                  width: colWidths ? { size: colWidths[idx], type: WidthType.PERCENTAGE } : undefined,
                  shading:
                    rIdx % 2 === 0
                      ? undefined // 100% transparent — lets celestial page background shine through seamlessly
                      : {
                          type: ShadingType.CLEAR,
                          fill: "EAF1FE",
                        },
                  verticalAlign: VerticalAlign.CENTER,
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
                    bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE },
                  },
                  margins: { top: 80, bottom: 80, left: 115, right: 115 },
                  children: [
                    new Paragraph({
                      spacing: { line: 265 },
                      children: [
                        new TextRun({
                          text: cell,
                          font: FONT,
                          size: 18,
                          bold: idx === 0,
                          color: idx === 0 ? NAVY : SLATE,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          })
      ),
    ],
  });
}

async function figureBlock(imgPath: string, caption: string, width = 585) {
  const img = await loadInlineImage(imgPath, width);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 90, after: 45 },
      children: [img],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: caption,
          font: FONT,
          size: 17,
          italics: true,
          color: MUTED,
        }),
      ],
    }),
  ];
}

async function sideBySideFigures(
  leftPath: string,
  leftCaption: string,
  rightPath: string,
  rightCaption: string,
  colImgWidth = 278
) {
  const [leftImg, rightImg] = await Promise.all([
    loadInlineImage(leftPath, colImgWidth),
    loadInlineImage(rightPath, colImgWidth),
  ]);
  const noBorders = {
    top: { style: BorderStyle.NONE },
    bottom: { style: BorderStyle.NONE },
    left: { style: BorderStyle.NONE },
    right: { style: BorderStyle.NONE },
  };
  return [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: noBorders,
              margins: { top: 40, bottom: 40, left: 20, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  keepNext: true,
                  spacing: { after: 55 },
                  children: [leftImg],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [
                    new TextRun({ text: leftCaption, font: FONT, size: 16, italics: true, color: MUTED }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: noBorders,
              margins: { top: 40, bottom: 40, left: 60, right: 20 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  keepNext: true,
                  spacing: { after: 55 },
                  children: [rightImg],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [
                    new TextRun({ text: rightCaption, font: FONT, size: 16, italics: true, color: MUTED }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
  ];
}

async function chapterBanner(num: number, headingText: string, pageBreakBefore = false) {
  const banner = await loadInlineImage(path.join(DIAG_DIR, `chapter-banner-${num}.png`), 615);
  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      pageBreakBefore,
      keepNext: true,
      spacing: { before: pageBreakBefore ? 0 : 220, after: 100 },
      children: [
        banner,
        new TextRun({
          text: ` ${headingText}`,
          font: FONT,
          size: 2,
          color: "FFFFFF",
        }),
      ],
    }),
  ];
}

async function main() {
  console.log("Building v2 National-First-Prize FlowStage Competition Word Document...");
  manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, "utf8")) as Manifest;

  const coverImg = await loadFullPageImage(path.join(DIAG_DIR, "cover-a4.png"));
  const pageBgImg = await loadFullPageImage(path.join(DIAG_DIR, "page-bg-celestial.png"));

  const bodyChildren: (Paragraph | Table)[] = [
    // ==================== PAGE 2: EXECUTIVE SUMMARY & CONTESTANT VISION ====================
    h2("项目导言：立足高校真实痛点，打造全链路智能备战平台"),
    pBody(
      "在高校人才培养与青年成长的关键阶段，大学生普遍需要面对求职冲刺、竞赛与毕业答辩、保研推免、考研择校与复试、考公考编以及出国留学六大高频选拔场景。作为长期置身高校一线并多次参与学科竞赛与升学求职实践的参赛团队，我们深刻体会到：当前通用大模型与传统单点工具虽已普及，却难以真正满足高校学子对「数据真实可靠、材料高质量产出、临场多模态压测、隐私安全合规以及考情实时演进」的综合诉求。"
    ),
    pBody(
      "基于上述现实需求，本团队自主设计与全栈研发了 FlowStage（心流演练场）——面向高校六大发展赛道的一体化 AI 智能备战与端侧多模态演练平台。作品以「先解决真实痛点，再构建完整闭环」为研发主线，系统融合文档深度拆解反问式 PPT 生成、证据驱动双核心模拟演练实验室、两阶段防穿帮高定简历工坊、端侧零上传多模态舞台、6 大赛道实时权威资讯频道及公考活题库引擎，致力于让每一位高校学子在关键登台时刻真正做到有据可依、胸有成竹。"
    ),
    kpiStrip([
      { value: "43 / 43", label: "自动化单测全绿", sub: "44 全栈路由 · 0 错 0 警" },
      { value: "13 工具", label: "标准 MCP 协议", sub: "+4 资源 +3 模板 · 真机闭环" },
      { value: "18 版式", label: "文档拆解造 PPT", sub: "12 原创高清图 · 要求覆盖 100%" },
      { value: "6 赛道", label: "实时资讯 + 活题库", sub: "公考 60 题/30 金句实时更新" },
    ]),
    new Paragraph({ spacing: { before: 120, after: 40 }, children: [] }),
    styledTable(
      ["章节", "核心主题", "主要技术亮点与实证内容"],
      [
        ["第一章", "痛点剖析与项目全景介绍", "剖析五大核心痛点，全面呈现三层架构、六大赛道矩阵、6 方向实时资讯与评审工作台"],
        ["第二章", "核心优势与差异化创新亮点", "文档深度拆解 PPT、证据驱动双闭环实验室、防穿帮简历、端侧零上传舞台与六维横评"],
        ["第三章", "AI 测试体系与多维量化实测", "四层测试金字塔、43 项单测、36 题 Agent、80 题混合 RAG 与在线真机实测结果"],
        ["第四章", "系统关键技术与安全架构", "端侧 MediaPipe、13 工具 MCP、全语料混合 RAG、双向安全护栏与 5 层容错自愈"],
        ["第五章", "系统核心交互与功能实景图集", "中科大双院分列抽屉、AI 领航官实时编排、全赛道资源导航与 25 张实机图索引"],
        ["第六章", "社会价值、商业潜力与首发声明", "教育资源普惠与高校实训舱可持续模式，附本届传智杯原创首发与无既往获奖声明"],
        ["第七章", "原创性声明、开源合规与成本审计", "100% 自主研发边界清单、开源协议透明披露与单次演练 ¥0.02–0.08 成本核算"],
      ],
      [13, 29, 58]
    ),
    new Paragraph({ spacing: { before: 120, after: 40 }, children: [] }),
    h3("核心引擎多维量化实测总览（均提供自动化复现脚本）"),
    styledTable(
      ["评测与验证维度", "实测量化结果（严格区分离线/在线与检索/护栏口径）", "复现方式"],
      [
        ["有界 Agent 评测集（36 题）", "36/36（100.0%）通过 · JSON Schema 100% · 未验证引用泄漏 0.0% · 本地 p95 3.16 ms", "npm run eval:agent"],
        ["中文混合 RAG 评测（80 题）", "检索 Recall@5 = 83.3%（改写+跨页 75.0%，较稀疏检索提升 +45.0 pp）；拒答 20/20、引用拦截 80/80", "npm run eval:rag"],
        ["文档拆解 PPT 端到端实测", "双传项目报告与评分细则 → 精准识别 4 条要求/8 组真实指标 → 12 页大纲要求覆盖率 100%、逐页溯源", "verify-doc-ppt-e2e"],
        ["6 赛道实时资讯与公考活题库", "6 方向 24 路权威信源并发直连（0 乱码）；公考 60 题 + 30 金句且支持当日时政动态衍生新题与新金句", "GET /api/news"],
        ["116 校考研实查与在线 LLM", "39 所 985 + 77 所 211 共 8,300+ 条结构化记录（全扫 0.46 ms）；在线模型 6/6 自主调用 MCP 真工具", "npm run bench"],
        ["全栈工程与实机浏览器门禁", "44/44 路由生产构建通过 · 13 工具 MCP 全绿 · Vitest 43/43 · Playwright 实机验证 0 页面报错", "npm test && npm run build"],
      ],
      [25, 51, 24]
    ),
    new Paragraph({ spacing: { before: 120, after: 40 }, children: [] }),
    calloutBox(
      "评审专家专属验收指引（服务端托管在线专线，登录即可免配置全站体验）",
      [
        "1. 评委免填密钥专线体验：为便利评审专家高效验收全部 AI 深度能力，我们在服务端安全托管了评审专属在线大模型专线（FLOWSTAGE_SERVER_KEY_SCOPE=reviewer_only）。登录下方任意独立评委账号后，全站多 Agent 证据追问、文档深度拆解 PPT 生成、6 方向 AI 备考晨报、公考今日时政实时出题、AI 保研/选岗诊断及 VLM 图表核验均可直接运行，无需手动填写任何个人 API Key。",
        "2. 服务端签名鉴权与独立沙盒：访问平台后点击右上角「登录 / 注册」（/login），输入独立评委账号与密码，经服务端 HMAC-SHA256 校验后自动跳转至专属评审工作台（/judge）。每位评委均享有答辩、求职、考研三套只读样例的独立练习副本与一键重置能力，账号间严格隔离、互不影响。",
        "3. 本地部署与一键启动：在 Node.js >= 18.18 环境下执行 npm install && npm run build && npm run start，或双击根目录「start-flowstage.bat」即可快速启动完整生产服务（开发调试可使用「start-flowstage-dev.bat」）。",
      ],
      GOLD,
      "FFFDF5"
    ),
    new Paragraph({ spacing: { before: 100, after: 40 }, children: [] }),
    styledTable(
      ["交付与评审配置项", "内容 / 操作指引（提交前可直接在 Word 中编辑替换）"],
      [
        ["GitHub 开源仓库地址", "【请填写：https://github.com/your-username/flowstage】"],
        ["在线演示地址（公网可直连）", "http://119.13.88.44（中国香港 BGP 公网服务器，80 端口免备案直连）"],
        ["评委登录入口路由", "/login（验证通过后自动跳转 /judge 评审工作台，全站在线 AI 自动免填密钥解锁）"],
        ["独立评委账号 A（已绑定专线）", "账号：judge1@review.local（或 reviewer-1）   |   密码：Judge1@FlowStage2026"],
        ["独立评委账号 B（隔离对照）", "账号：judge2@review.local（或 reviewer-2）   |   密码：Judge2@FlowStage2026"],
        ["评审邀请码登录（可选方式）", "任意评委标识（如 judge03） + 邀请码：FS-JUDGE-2026-INVITE（服务端 .env.local 动态配置）"],
      ],
      [29, 71]
    ),

    // ==================== CHAPTER 1 ====================
    ...(await chapterBanner(1, "一、痛点剖析与项目全景介绍", true)),
    h2("1.1 现实痛点剖析：高校学子全周期备战面临的五大瓶颈"),
    pBody(
      "通过对本校多学科毕业生及参赛同学的深度调研，结合团队成员在求职、竞赛答辩、保研、考研与考公过程中的切身实践，我们系统梳理出当前高校备战场景中最具代表性的五大核心痛点："
    ),
    pBullet("痛点一：权威考情高度碎片化，通用大模型幻觉频发", "全国重点高校考研院系复试线分散于数百个官方页面，公考招录公告体量庞大且常混杂商业引流信息；而直接向通用大模型咨询时，模型极易凭过时记忆编造虚假分数线或不存在的招录岗位，难以直接作为决策依据。"),
    pBullet("痛点二：答辩 PPT 制作成本高，传统 AI 工具缺乏“先拆解、再确认”能力", "高校学生在答辩或汇报前通常已拥有论文初稿、项目技术报告与明确的评分细则，但现有 AI PPT 工具普遍仅支持单句主题生成，产出页数偏少、缺乏贴题配图且版式单调，更无法先深度解析用户原始文档、主动征询偏好并核验评分要求覆盖度。"),
    pBullet("痛点三：AI 简历润色易过度包装，真实面试追问下风险突出", "常规大模型改写简历时常擅自引入原稿未提及的“QPS 提升 300%”“延迟降低 80%”等夸大指标；一旦面试官深入追问改造前基线与测试条件，候选人极易陷入被动。"),
    pBullet("痛点四：缺乏多模态临场压测手段，云端视频分析存在隐私顾虑", "纯文本模拟问答难以训练真实登台时的眼神专注度、语速节奏与冗余词控制；而将高清面试视频上传至云端服务器分析，不仅网络延迟显著，更引发人脸生物特征隐私安全担忧。"),
    pBullet("痛点五：传统备考题库与资讯静态滞后，难以紧跟实时政策与行业趋势", "公考面试与申论高度聚焦近期权威时政，大厂技术面紧扣前沿 AI 与工程演进，保研与留学需及时关注学科与签证政策变化；静态写死的题库与素材库往往迅速过时，缺乏持续更新机制。"),
    pBody(
      "针对上述五大痛点，我们自主研发了 FlowStage（心流演练场），以「可信数据底座 + 深度文档创作 + 证据驱动演练 + 端侧隐私保护 + 实时资讯活水」为设计准则，帮助高校学子实现从定位规划、材料精修到实战演练的全链路提质增效。"
    ),

    h2("1.2 项目全景架构：六大赛道场景 × 共享 AI 底座 × 隐私自愈基础设施"),
    pBody(
      "为避免系统沦为彼此割裂的功能拼盘，FlowStage 采用清晰的三层解耦架构：业务层聚焦求职、答辩、保研、考研、考公、留学六大高校发展赛道及跨赛道「实时资讯」频道；能力层沉淀文档深度拆解 PPT、两阶段防穿帮简历、端侧零上传多模态舞台、实时资讯情报与有界 Agent（13 工具 MCP）五大共享引擎；底层通过权威实查与实时信源库、全语料混合 RAG、双向安全护栏及双写自愈存储提供高可靠支撑，并按（账号 × 赛道）实现严格的数据隔离。"
    ),
    ...(await figureBlock(
      path.join(DIAG_DIR, "vec-1-architecture.png"),
      "图 1-1  FlowStage 三层全景技术架构图（六大赛道 + 实时资讯 × 五大共享 AI 底座 × 隐私自愈基础设施）",
      595
    )),

    h3("六大赛道与实时资讯频道能力全景矩阵"),
    styledTable(
      ["发展赛道 / 频道", "核心入口", "针对痛点的核心业务与 AI 能力", "全链路实战闭环"],
      [
        ["竞赛 / 毕业答辩", "/ppt + /defense-lab", "双文档深度拆解反问式 PPT（18 版式+12 原创图）+ 材料体检 + VLM 核图表 + 有界 Agent 追问", "拆文档造 PPT → 体检 → 追问 → 60s 复练"],
        ["求职冲刺", "/career + /resume", "多平台 JD 采集清洗 + RRF 人岗匹配 + 100 种防穿帮简历 +「首屏提速 45%」级基线深挖", "岗位雷达 → 防穿帮简历 → 证据面试"],
        ["保研推免", "/baoyan", "一键同步主简历 + 站内 985/211 学科库与联网证据梯度定位 + 学术简历导师方向对齐", "简历同步 → 梯队定位 → 导师复试"],
        ["考研择校复试", "/kaoyan", "39 所 985 + 77 所 211 共 8,300+ 实查线 + 按校/按专业双向检索 + 学硕/专硕分院系核对", "核对原公告 → 带专业进复试舞台"],
        ["考公考编", "/kaogong", "31 省市零虚构实时选岗雷达（广告硬拦截）+ 60 题精选真题 + 30 专题金句 + 今日时政活题库", "实时选岗 → 刷活题/背活金句 → 结构化演练"],
        ["出国留学", "/abroad", "6 大地区学制预算全景对比 + 均分/雅思/预算滑块校准 29 所 QS 名校 + 英文 CV 与模拟面", "定校校准 → 英文 CV → 全英文复试"],
        ["全赛道实时资讯", "/news", "6 赛道 24 路公开权威源实时并发直连 + AI 今日晨报 + 单条新闻一键转 3 道考题与金句", "实时追踪 → AI 划考点 → 直达舞台演练"],
      ],
      [15, 16, 45, 24]
    ),

    h2("1.3 空间视觉门户、独立评审工作台与液态玻璃备战中枢"),
    pBody(
      "平台以「让每一次登台，胸有成竹。」为核心理念：门户首页（/）构建 3D 深空星核与六大赛道发光水母交互拓扑，点击即可展开对应模块，右上角提供服务端标准登录（/login）与工作台（/workspace）入口；评审专家经服务端鉴权后自动进入隔离评审工作台（/judge），零配置即可调用全站在线模型与三赛道独立样例副本；工作台采用 VisionOS 液态玻璃设计语言，统一聚合当前赛道任务进度、实战走势与本方向「最新 3 条实时资讯速览卡片」，切换赛道即全页联动刷新。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-01-home-hero.png"),
      "图 1-2  门户首页 3D 深空星核、六大赛道交互拓扑与右上角标准登录/工作台入口实景",
      580
    )),
    ...(await sideBySideFigures(
      path.join(SHOT_DIR, "shot-17-login-page.png"),
      "图 1-3  服务端身份验证登录页（/login · 评委账号与邀请码）",
      path.join(SHOT_DIR, "shot-18-judge-workbench.png"),
      "图 1-4  独立评审工作台（/judge · 三赛道独立副本与一键重置）",
      284
    )),
    ...(await sideBySideFigures(
      path.join(SHOT_DIR, "shot-03-workspace-cards.png"),
      "图 1-5  VisionOS 液态玻璃工作台总览（含顶栏实时资讯入口）",
      path.join(SHOT_DIR, "shot-25-workspace-news-widget.png"),
      "图 1-6  工作台内嵌「本方向最新 3 条实时资讯速览卡片」",
      284
    )),

    h2("1.4 六大赛道与实时资讯频道功能详解"),
    h3("（1）求职冲刺（/career）：多平台 JD 采集与 RRF 混合人岗匹配"),
    pBody(
      "求职模块提供免装浏览器扩展的书签采集工具，可将主流招聘平台岗位一键抓回并自动清洗杂乱文本、抽取核心技能要求；匹配引擎融合 Okapi BM25 词法检索、12 维岗位语义投影与 Reciprocal Rank Fusion（k=60）排序算法量化计算人岗契合度，锁定目标岗位后自动联动至简历精修与针对性证据面试。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-04-career-radar.png"),
      "图 1-7  求职岗位雷达（/career）多平台采集清洗与 RRF 人岗匹配度评分实景",
      580
    )),

    h3("（2）保研推免（/baoyan）：主简历一键同步与证据约束定位"),
    pBody(
      "保研模块支持「一键同步主简历背景」，自动填充本科院校、专业排名、GPA 与科研经历并按账号持久化留存；梯度评估综合站内 985/211 学科数据与实时联网证据生成冲刺、稳妥与保底方案，严守事实边界，无权威来源时不编造院校评价与就业去向。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-05-baoyan-hub.png"),
      "图 1-8  保研推免定位页（/baoyan）一键同步主简历背景与多维学术档案实景",
      580
    )),

    h3("（3）考研择校与复试（/kaoyan）：116 所 985/211 双向检索与学硕/专硕分院系实查"),
    pBody(
      "考研模块系统整理全国 39 所 985 与 77 所 211 高校共 8,300+ 条结构化复试线记录，严格区分「已核验院系/专业线 > 学校基本线 > 暂未收录（附官方研招网直链）」三级口径。系统提供「按学校查专业」与「按专业查学校」双向检索视图：前者清晰呈现同一高校不同院系（如中科大 225 软件学院与计算机学院）的学硕/专硕分线，后者支持按 6 位专业代码跨校横向对比，核对原公告后可一键携带目标专业进入复试模拟。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-06-kaoyan-filter.png"),
      "图 1-9  考研择校页（/kaoyan）「按专业查学校」跨校 985/211 学硕/专硕横向对比实景",
      580
    )),

    h3("（4）考公考编（/kaogong）：零虚构实时选岗雷达与 60 题/30 金句动态活题库"),
    pBody(
      "考公模块彻底摒弃虚构示范岗位，支持 31 省市按国考、省考、选调与事业编实时抓取官方招录动态（内置白名单与商业广告拦截），并提供官方 Excel 职位表一键导入与报考资格逐项核验。针对传统公考题库偏少且内容滞后的问题，我们将精选结构化面试真题扩充至 60 题、时政金句扩充至 30 大专题（覆盖基层治理、数字政务、经济民生、乡村振兴、青年担当、生态法治、科技文化），并创新接入「今日时政活题库/活金句引擎」——一键拉取中国政府网、人民网、中新网当日最新要闻，由大模型严格依据真实新闻现场命制 3 道全新模拟真题或提炼 4 条申论/面试金句，附带新闻原文出处直链并自动持久化沉淀至个人题库。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-08-kaogong-radar.png"),
      "图 1-10  考公考编（/kaogong）31 省市零虚构实时选岗雷达与资格核对实景",
      580
    )),
    ...(await sideBySideFigures(
      path.join(SHOT_DIR, "shot-09-kaogong-drill.png"),
      "图 1-11  60+ 题结构化限时刷题区（含今日时政实时出题引擎）",
      path.join(SHOT_DIR, "shot-24-kaogong-live-topics.png"),
      "图 1-12  30+ 专题时政金句库（支持当日时政一键提炼新金句）",
      284
    )),

    h3("（5）出国留学（/abroad）：6 大地区全景对比与英文模拟面试闭环"),
    pBody(
      "留学模块支持美/英/欧/港/澳/新 6 大主流留学目的地的学制、年度预算与工签政策一屏横比，调节均分、雅思与预算滑块即可动态匹配 29 所 QS 名校梯队，并与国际英文 CV 排版及全英文模拟面试顺畅衔接。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-10-abroad-hub.png"),
      "图 1-13  出国留学（/abroad）均分/雅思/预算动态校准滑块与 6 大地区全景对比实景",
      580
    )),

    h3("（6）全站跨赛道引擎：6 大方向「实时资讯与热点备考频道」（/news）"),
    pBody(
      "为保障各赛道备考内容始终紧贴现实动态，我们在全站 6 个方向的顶栏导航与工作台统一建设了「实时资讯」频道（/news）。服务端并发直连中国政府网、人民网各频道、中新网、教育部、InfoQ、IT之家、OSCHINA、BBC Education 及 arXiv cs.AI 等 24 路公开权威信源，配套 UTF-8/GB18030 自动解码、10 分钟缓存、实时信源耗时监控与一键刷新，严守零虚假新闻底线。在此基础上，平台进一步打通了「资讯 → 备考」行动闭环：顶部支持一键生成「今日该方向 AI 备考晨报」，每条新闻均可一键「AI 提炼考点与模拟追问」，实时产出考察视角、3 道延伸模拟考题及示范开场白，并支持一键带题进入演练舞台或存入公考题库/金句库。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-23-live-news-hub.png"),
      "图 1-14  6 大方向实时资讯与热点备考频道（/news · 权威信源实时监控 + AI 晨报 + 单条转考题入练）",
      580
    )),

    h2("1.5 六步全链路备战闭环"),
    pBody(
      "用户自门户选定赛道后，可沿「赛道定位与实时资讯追踪 → 文档引导式 PPT 创作 → 防穿帮简历精修 → 证据追问与端侧多模态演练 → 三处联动复盘与 60 秒单点复练 → 个人知识库沉淀」六步闭环高效推进，各环节状态自动跨页同步并按账号双写留存。"
    ),
    ...(await figureBlock(
      path.join(DIAG_DIR, "vec-2-user-flow.png"),
      "图 1-15  FlowStage 六步全链路智能备战闭环流程图",
      595
    )),

    // ==================== CHAPTER 2 ====================
    ...(await chapterBanner(2, "二、核心优势与差异化创新亮点", true)),
    h2("2.1 创新亮点一：先拆解、再反问、全溯源的文档引导式 PPT 创作（/ppt）"),
    pBody(
      "针对传统 AI PPT 工具“仅靠一句话盲目生成、忽视原始文档、版式单一缺配图、遗漏评审要求”的普遍短板，我们在 PPT 共创作战室（/ppt）首创了「双角色文档深度拆解 → 定制结构化反问 → 要求覆盖率自检 → 18 版式分批精雕」的引导式创作新范式："
    ),
    pBullet("双入口与双角色文档解析，自动抽取原文真实插图", "提供「上传文档深度拆解创作」与「从零引导构思」双入口；支持同时上传主文档（PDF / Word / 旧 PPT / MD / TXT）与可选的评审评分标准文档。系统基于浏览器原生 ZIP 解压能力自动抽取 `.docx` 与 `.pptx` 内嵌的系统架构图与实验截图纳入候选图库，并将上传文档同步归档至全站个人 RAG 知识库，实现跨模块无缝复用。"),
    pBullet("文档 X 光拆解看板 + 定制结构化反问", "AI 首先输出四维拆解看板：文档画像与推荐页数/风格、识别出的硬性评审要求清单、原文核心章节「重点详讲 / 标准保留 / 略过」篇幅开关、以及原文真实量化指标「一键图表化」开关与内容盲区预警；同时紧扣该文档提出 4~5 道带快捷选项的引导追问，大幅降低用户表达需求的门槛。"),
    pBullet("18 种差异化版式 × 12 张原创高清图 × 4 合 1 混合视觉引擎", "系统设计了涵盖左右图文分屏、沉浸大图、产品样机框、多图画廊、2×2 象限矩阵与折线/雷达/环形/柱状多维图表在内的 18 种版式，配套 12 张原创 1280×720 高清场景配图与 6 类主题同色矢量信息图；生成阶段采用每批 4 页接力深写策略（支持 10~24 页长课件），保障全篇叙事连贯、相邻页版式不重复。"),
    pBullet("实时「文件要求覆盖率自检」+ 原生 .pptx 高保真导出", "大纲确认页与共创画布顶部均内置实时「要求达标自检清单」，精确标出每条要求对应的页码（如 P3、P7），遗漏项支持一键「+ 补一页覆盖」；画布支持原地点击改字、逐页原文溯源、评委 3 秒 X 光体检及伴生控时讲稿，并支持导出内嵌真实图片与可编辑原生 Office 图表的 `.pptx` 文件（同时保留 107 套原版模板兼容库）。"),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-22-ppt-doc-wizard.png"),
      "图 2-1  PPT 引导式创作双入口与「上传文档深度拆解创作（主文档 + 评审要求双传）」实景",
      580
    )),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-13-ppt-studio.png"),
      "图 2-2  PPT 共创作战室（/ppt）高质感实底画布、原地编辑、评委 X 光体检与伴生讲稿舱实景",
      580
    )),

    h2("2.2 创新亮点二：证据驱动答辩与求职双核心演练实验室（/defense-lab）"),
    pBody(
      "区别于脱离原始材料泛泛提问的传统对话模拟，/defense-lab 围绕「真实材料证据」构建了竞赛答辩与求职面试双核心闭环："
    ),
    pBullet("竞赛答辩核心闭环：三栏独立滚动体检 + VLM 图表核验 + 有界 Agent 追问 + 三联动复盘", "页面采用左材料清单、中独立滚动主张体检表、右课件与报告原文锚定的三栏交互架构，自动识别缺少基线或测试条件的高风险量化主张；支持上传实验图表或扫描件截图，由多模态视觉模型（VLM）提取图中真实数值并排查图文冲突；演练中由有界 Agent 自主调用站内 MCP 工具动态追问，复盘页一屏同步联动「课件原页 × 回答时间轴 × 报告原文依据」，并生成诚实改写草稿支持一键 60 秒单点复练。"),
    pBullet("求职面试第二核心闭环：简历经历与 JD 深度核验", "从岗位雷达无缝切入求职演练态（/defense-lab?scenario=interview），围绕候选人真实简历与岗位要求建立核验表，针对「首屏提速 45% · LCP 1.8s」等关键数据连续追问同构建基线、网络条件与个人独立贡献，提前排除面试风险点。"),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-19-defense-lab-audit.png"),
      "图 2-3  竞赛答辩材料体检三栏独立滚动布局与 VLM 多模态图表核验实景",
      580
    )),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-20-defense-lab-replay.png"),
      "图 2-4  三处联动复盘与 60 秒单点复练实景（课件原页 × 回答时间轴 × 报告原文同步锁定）",
      580
    )),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-21-interview-lab.png"),
      "图 2-5  求职面试第二核心闭环实景（简历经历 + JD 匹配核验与基线深度追问）",
      580
    )),

    h2("2.3 创新亮点三：两阶段防穿帮高定简历工坊（100 种专业组合）"),
    pBody(
      "简历工坊（/resume）支持求职版、学术保研版与国际英文 CV 三套规范自由切换，提供 10 套非重复专业版式 × 10 套高定配色（共 100 种组合）及纯流式零错位 Word（.docx）与矢量 PDF 导出。系统内置两阶段防穿帮核验引擎，可在 0.04 ms 内自动识别 AI 润色新增的未证实量化指标与陌生技术词并标红预警；学术与留学模式同步配备交互式「院校/导师方向对齐」诊断面板，辅助精准匹配目标研究方向。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-11-resume-workshop.png"),
      "图 2-6  高定简历工坊（/resume）左右独立滚轮编辑与实时 A4 排版预览实景",
      580
    )),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-12-resume-alignment.png"),
      "图 2-7  保研/学术简历模式与「院校/导师方向对齐」交互诊断面板实景",
      580
    )),

    h2("2.4 创新亮点四：端侧零上传多模态演练舞台（/studio）与隔离复盘（/replay）"),
    pBody(
      "演练舞台（/studio）将 MediaPipe 478 点人脸网格与 Web Audio F0 声学韵律分析全部下沉至浏览器本地运行，实现视线专注度、头部姿态、语速波动与口头禅频次的实时监测，且全程 0 字节视频帧上传云端；拒绝摄像头或采用纯文本模式时系统无惩罚平滑降级，保障评分公平。每场演练自动归档至 /replay 复盘中心，按赛道隔离展示成长走势曲线、四维能力雷达图与逐句改写对比。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-14-studio-stage.png"),
      "图 2-8  广电级端侧多模态演练舞台（/studio）备战驾驶舱与端侧监控实景",
      580
    )),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-15-replay-dashboard.png"),
      "图 2-9  多维量化复盘看板（/replay）赛道隔离筛选器与四维指标体系实景",
      580
    )),

    h2("2.5 综合竞争优势对比分析"),
    styledTable(
      ["核心对比维度", "通用大模型（直接对话）", "传统单点求职 / PPT 工具", "FlowStage（心流演练场）"],
      [
        ["PPT 智能创作", "仅支持简短提示，页数少且缺乏配图", "静态模板套用，易同质化且改版繁琐", "双文档先拆解再反问，18 版式+12 原创高清图+要求覆盖率自检"],
        ["证据追问与复盘", "脱离原始材料泛泛提问，易出现引用幻觉", "静态题库轮播，缺乏原文溯源联动", "有界 Agent 调 13 MCP 工具查原文 + VLM 核图表 + 三联动与 60s 复练"],
        ["考情数据与资讯", "易编造过时复试线与虚构招录岗位", "题库与素材长期静态，更新滞后", "116 校 8,300+ 实查线 + 6 赛道实时资讯频道 + 公考 60 题/30 金句活题库"],
        ["简历润色可信度", "易凭空引入未证实量化指标", "侧重排版，缺乏事实一致性校验", "Phase 1 端侧 0.04 ms 原子防穿帮（召回率 100%）+ 100 种高定组合"],
        ["多模态与隐私保护", "仅文本交互，缺乏眼神与声学反馈", "视频上传云端分析，延迟高且涉隐私", "浏览器本地 WASM 478 点视觉 + F0 韵律，0 帧上传，拒摄无惩罚"],
        ["多赛道与评审安全", "无状态隔离，评审验收需自备密钥", "局限于单一场景，难以跨周期复用", "6 赛道 (owner×scenario) 严格隔离 + 评委免配置专线与独立沙盒"],
      ],
      [16, 23, 24, 37]
    ),

    // ==================== CHAPTER 3 ====================
    ...(await chapterBanner(3, "三、AI 测试体系与多维量化实测", true)),
    h2("3.1 四层自动化测试与质量保障金字塔"),
    pBody(
      "为确保复杂 AI 工作流在高频交互与现场评审中稳定可靠，团队构建了覆盖「核心算法与容错单元测试（Vitest 43 项）→ 13 工具 MCP 协议契约与权威数据校验 → 36 题 Agent / 80 题混合 RAG / 在线模型端到端评测 → 静态类型、44 路由生产构建与无头浏览器实机演练」的四层质量保障体系，使系统准确率、防幻觉能力与响应时延均可量化验证、持续回归。"
    ),
    ...(await figureBlock(
      path.join(DIAG_DIR, "vec-3-ai-testing-pyramid.png"),
      "图 3-1  FlowStage 四层 AI 测试与自动化质量保障金字塔架构图（43 单测 / 44 路由 / 13 工具 MCP）",
      595
    )),

    h2("3.2 核心 AI 引擎多维量化实测基准"),
    pBody(
      "项目仓库内置多套可一键复现的自动化评测脚本（run-benchmark.ts、eval-agent-36.ts、eval-rag-80.ts、eval-online-live.ts），严格区分「检索召回表现」与「生成护栏拦截」、区分「离线固化基准」与「在线真实大模型实测」，确保所有评测口径客观透明、经得起现场复核。"
    ),
    ...(await figureBlock(
      path.join(DIAG_DIR, "vec-4-benchmark-chart.png"),
      "图 3-2  FlowStage 核心 AI 引擎量化评测与性能实测基准图（含 PPT 要求覆盖 100% 与 43 项单测）",
      595
    )),

    h2("3.3 全量测试套件与端到端实机验证明细"),
    styledTable(
      ["测试套件 / 验证项", "测试范围与核心验证指标（均可一键自动化复现）", "执行结果", "实测指标"],
      [
        ["Vitest 单元测试套件\n（4 文件 · 43 项）", "防穿帮核验、全语料混合 RAG、RRF 岗位排序、共享映射 PII 脱敏、13 工具 MCP、116 校双向考研检索、HMAC 评委隔离、18 版式原生 PPTX 导出、ZIP 媒体提取、LLM 畸形对象 5 层自愈、60 题/30 金句与 RSS/HTML 解析", "43 / 43 通过", "0 失败 · ~0.6 s"],
        ["固化 Agent 评测集\n（npm run eval:agent）", "36 题覆盖六赛道主张追问、多分支决策、工具调用去重、显式年份过滤、代码前缀院系匹配与白名单引用校验", "36 / 36 通过\n（100.0%）", "Schema 100%\n本地 p95 3.16 ms"],
        ["中文混合 RAG 评测\n（npm run eval:rag）", "80 题严格拆分「检索表现」与「生成护栏」：全语料 Dense + BM25 RRF + 二阶重排；覆盖精确/改写/跨页与 20 题不可答拒答", "检索 50 / 60\n护栏 80 / 80", "Recall@5 83.3%\n改写+跨页 +45.0 pp"],
        ["在线大模型端到端实测\n（评委专线 gpt-6-luna）", "① 6 轮答辩/求职真 Function Calling；② 文档拆解→12 页溯源大纲→分批图文生成；③ 6 赛道实时新闻 + AI 晨报 + 单条转考题 + 公考实时出题/金句", "全链路通过", "要求覆盖 100%\n0 幻觉引用"],
        ["无头浏览器实机演练\n（Playwright + Edge）", "实机验证 /news 6 赛道切换与实时刷新、/ppt 文档拆解向导与 12 张原创高清图渲染、44/44 路由生产构建与 0 页面异常", "100% 通过", "0 PageError\n44 / 44 路由"],
        ["核心算法基准压测\n（npm run bench）", "20 组防穿帮对照样本（Recall 100%、Precision 90.9%）；8,300+ 条考研库全扫描性能压测", "全部达标", "0.46 ms 全扫"],
      ],
      [21, 47, 15, 17]
    ),

    // ==================== CHAPTER 4 ====================
    ...(await chapterBanner(4, "四、系统关键技术与安全架构", true)),
    h2("4.1 端侧零上传多模态视觉与声学分析流水线"),
    pBody(
      "平台将多模态视觉与声学推理全面下沉至浏览器端侧执行，在显著降低云端推理成本与交互延迟的同时从架构层面杜绝生物特征隐私外泄：视觉侧基于本地托管的 MediaPipe Face Landmarker WASM 模型实时解算 478 个 3D 人脸与虹膜关键点，计算偏航角（Yaw）、俯仰角（Pitch）与视线专注度；声学侧通过 Web Audio API 开展自相关基频（F0）与能量包络分析，实时反馈语速、停顿分布与冗余词频次，全程保持 0 字节视频帧上云。"
    ),
    ...(await figureBlock(
      path.join(DIAG_DIR, "vec-5-edge-multimodal.png"),
      "图 4-1  端侧 0 字节上传多模态视觉（MediaPipe 478 点）与声学（Web Audio F0）分析流水线",
      595
    )),

    h2("4.2 有界 Function Calling Agent、13 工具标准 MCP 与全语料混合 RAG"),
    pBody(
      "全站 AI 领航官（Ctrl+J）与证据演练实验室（/api/judge-turn）统一遵循标准 Model Context Protocol（JSON-RPC 2.0，/api/mcp），规范注册 13 项站内与外部工具（涵盖课件读取、授权证据检索、主张核验、考研实查、简历防穿帮，以及联网核验 GitHub 仓库真实性 verify_github_project_claims 与 OpenAlex 学术文献检索 search_academic_literature）、4 项只读 Resources 及 3 套 Prompts。在线 Agent 采用单轮不超过 3 次调用的有界循环，结合去重缓存与检索锚点白名单，从机制上杜绝无限循环与幻觉引用；RAG 引擎实现全语料分批向量化、查询改写、BM25+Dense RRF 融合与二阶重排，并在离线或纯对话中转环境下实现无感平滑降级。"
    ),
    ...(await figureBlock(
      path.join(DIAG_DIR, "vec-6-mcp-rag-sequence.png"),
      "图 4-2  AI 领航官与有界 Agent（13 工具 MCP + SSE + 混合 RAG + PII 脱敏）交互时序图",
      595
    )),

    h2("4.3 双向 AI 安全护栏与 LLM 畸形输出五层自愈架构"),
    pBody(
      "面对大语言模型在复杂结构化 JSON 输出中偶发类型偏移（例如将字符串数组 `archNodes` 输出为嵌套对象 `{layer, title, detail}` 从而引发前端渲染异常）的工程挑战，团队在构建「入站提示注入剥离 + 共享映射表 PII 脱敏还原 + 出站安全审计」双向安全护栏的同时，系统设计了覆盖 Prompt 强约束、接口层结构清洗、浏览器持久化加载自愈、画布组件安全渲染以及原生 `.pptx` 导出兜底的五层容错自愈架构，保障系统在多模型适配环境下始终稳定运行。"
    ),
    ...(await figureBlock(
      path.join(DIAG_DIR, "vec-7-fact-and-glass.png"),
      "图 4-3  两阶段简历防穿帮核验流程（左）与 VisionOS 液态玻璃四层光学结构（右）",
      595
    )),

    h2("4.4 服务端签名鉴权隔离、评委托管专线与全栈技术栈"),
    pBody(
      "在安全与部署架构上，FlowStage 采用无重型外部数据库依赖的轻量化高可靠设计：用户凭证经 Node 原生 scrypt 加盐哈希落盘，独立评委账号、评审邀请码及评委专属在线大模型密钥均由服务端环境变量注入（源码零硬编码），经 HMAC-SHA256 签名 HttpOnly Cookie 校验归属并按（ownerId × scenario）严格隔离读写，配合浏览器本地缓存与服务端原子双写，确保部署简便且数据安全防丢。"
    ),
    styledTable(
      ["技术层级", "核心技术选型", "在本项目中的工程落地作用"],
      [
        ["全栈应用框架", "Next.js 15 (App Router) + React 19 + TypeScript 5.8", "44 个前后端一体化路由（含 /defense-lab、/ppt、/news、/judge 与 20 个 API 路由）"],
        ["视觉与前端工程", "Tailwind CSS v4 + Framer Motion + WebGL2 + Recharts", "深空星核画布、VisionOS 液态玻璃四层光学卡、2×2 象限与多维交互图表"],
        ["端侧多模态 AI", "@mediapipe/tasks-vision (WASM) + Web Audio + VLM", "本地 478 点视觉视线追踪、F0 韵律分析、多模态图表核验、0 视频帧上传"],
        ["Agent / MCP / RAG", "Bounded Function Calling + MCP (13 工具/4 资源/3 模板) + 混合 RAG", "有界自主工具调用、联网 GitHub/学术核验、全语料 RRF + 二阶重排与 0 幻觉白名单"],
        ["文档与资讯引擎", "docx + pptxgenjs + unpdf + xlsx + 原生 ZIP 解析 + 多源 RSS/HTML 抓取", "文档深度拆解抽原图、18 版式原生 PPTX 导出、流式 Word、6 方向实时资讯抓取"],
        ["安全与自动化评测", "HMAC-SHA256 + scrypt + 双向护栏 + 5 层自愈 + Vitest + Playwright", "评委免配置专线隔离、LLM 畸形数据自愈防崩、43 项单测 + 36/80 题自动化评测"],
      ],
      [19, 37, 44]
    ),

    // ==================== CHAPTER 5 ====================
    ...(await chapterBanner(5, "五、系统核心交互与功能实景图集", true)),
    h2("5.1 高频侧滑抽屉双联特写：考研双院分列与全局 AI 领航官"),
    pBody(
      "为直观呈现平台在数据颗粒度与全局智能体编排上的交互打磨，下图并列展示两套高频侧滑抽屉实景：左图为考研详情抽屉中「中国科学技术大学」225 软件学院与计算机学院独立分列及五年复试线走势；右图为快捷键 Ctrl+J 呼出的全局 AI 领航官，可随当前赛道动态切换专属指令并透明展示每步 MCP 工具调用。"
    ),
    ...(await sideBySideFigures(
      path.join(SHOT_DIR, "shot-07-kaoyan-drawer.png"),
      "图 5-1  中科大 225 软件学院/计科院独立分列与五年走势抽屉",
      path.join(SHOT_DIR, "shot-16-copilot-drawer.png"),
      "图 5-2  AI 领航官（Ctrl+J）六赛道动态快捷编排与 MCP 追踪抽屉",
      274
    )),

    h2("5.2 全赛道权威资源导航与全文 25 张实机图总索引"),
    pBody(
      "独立「资源导航」页（/resources）收录 6 大赛道 47 个实测可直连的官方招生网、刷题平台与开源工具，与「实时资讯」频道（/news）形成“静态权威官网入口 + 动态实时资讯推送”的互补体系。"
    ),
    ...(await figureBlock(
      path.join(SHOT_DIR, "shot-16b-resources.png"),
      "图 5-3  独立资源导航页（/resources）6 大赛道 47 个实测直连官网与工具分类实景",
      580
    )),
    styledTable(
      ["可视化资产类别", "数量", "覆盖范围说明（全部为最新实机状态）"],
      [
        ["高清去白底矢量技术图", "7 张", "全景三层架构（含 PPT 文档拆解与 6 赛道实时资讯）、六步全链路闭环、43 单测/44 路由/13 MCP 测试金字塔、最新实测基准图、端侧多模态流水线、13 工具 MCP+RAG 时序图、防穿帮与液态玻璃光学图"],
        ["液态玻璃装帧最新实机图", "25 张", "首页星核、/login 登录页、/judge 评审工作台、/workspace 总览与最新 3 条实时资讯速览卡、/ppt 文档拆解双入口向导与实底画布、/news 6 赛道实时资讯频道、/defense-lab 三栏体检/三联动复盘/求职闭环、求职雷达、保研定位、考研双查与抽屉、考公雷达/60 题活题库/30 专题活金句库、留学对比、简历双栏与导师对齐、演练舞台、复盘看板、AI 领航抽屉、资源导航"],
        ["深空视觉封面与章节横幅", "9 张", "全新无裁切全出血 A4 星轨封面、正文浅星雾全局底纹、7 大正式章节星空渐变横幅"],
      ],
      [25, 12, 63]
    ),

    // ==================== CHAPTER 6 ====================
    ...(await chapterBanner(6, "六、社会价值、商业潜力与首发声明", true)),
    h2("6.1 社会价值：以普惠 AI 促进高校教育与就业信息公平"),
    pBullet("降低高质量备考门槛，弥合区域与院校信息差", "传统一对一简历辅导、保研规划与公考面试培训费用高昂，普通家庭及中西部高校学子获取优质指导的门槛较高。FlowStage 将 116 校权威实查复试线、31 省市零虚构公考雷达、6 大赛道实时资讯及证据驱动模拟演练全面普惠化，有效促进升学与就业机会公平。"),
    pBullet("践行诚信表达与隐私优先的负责任 AI 理念", "面向当前简历注水、数据夸大与视频隐私外泄等行业痛点，平台通过两阶段防穿帮核验、0 幻觉引用白名单与浏览器端侧 0 帧视频上传架构，引导青年学子以扎实积累与诚实数据赢得竞争力。"),

    h2("6.2 商业潜力与可持续发展模式"),
    pBullet("B2B2C 高校就业中心与双创学院 SaaS 实训舱", "面向全国 3,000+ 所高校的就业指导中心、研究生院与创新创业学院，提供支持院系数据隔离与私有化部署的智能实训舱，覆盖毕业季简历体检、竞赛前集中答辩演练等高频刚需，较传统线下辅导采购可显著降低综合成本。"),
    pBullet("C 端“基础免费 + 极低成本按需增值”良性闭环", "基础简历/PPT 排版、端侧多模态演练、116 校复试线查询与 6 赛道实时资讯均免费开放；高级在线深度演练支持用户自带密钥或轻量化订阅。得益于端侧算力卸荷、向量缓存复用与 10 分钟资讯缓存，单次完整 6 轮在线演练 API 边际成本控制在约 ¥0.02–0.08 元，具备清晰的可持续运营前景。"),

    h2("6.3 既往发表与获奖情况说明"),
    calloutBox(
      "原创首发与无既往获奖声明",
      [
        "本项目「FlowStage（心流演练场）」系参赛团队专为「全国大学生计算机应用能力与数字素养大赛 · 2026 第九届传智杯全国大学生数智创新与AI应用大赛（智启未来：AI驱动的Web应用创新挑战）」全新自主设计与全栈研发的原创首发作品。",
        "截至提交之日，本项目未在任何公开学术期刊、会议论文、其他全国/省级学科竞赛或商业应用商店公开发表，亦未获得过任何赛事奖项，不存在一稿多投或旧作翻新情况。",
      ],
      "059669",
      "ECFDF5"
    ),

    // ==================== CHAPTER 7 ====================
    ...(await chapterBanner(7, "七、原创性声明、开源合规与成本审计", true)),
    h2("7.1 核心系统原创性声明"),
    pBody(
      "本项目并非在任何现有开源求职、考研或模拟面试系统源码基础上进行二次改造。全站 44 个前后端一体化路由、六大高校发展赛道业务逻辑、文档深度拆解反问式 PPT 创作引擎（含 18 版式、12 张原创高清配图、原生 ZIP 媒体抽取与要求覆盖率自检）、6 赛道实时权威资讯聚合与 AI 活题库引擎、统一证据演练与三联动复盘实验室（/defense-lab）、服务端独立评审隔离工作台与免配置专线（/login + /judge）、8,300+ 条考研官方复试线结构化库、80 题实测全语料混合 RAG 与两阶段简历防穿帮核验算法、MediaPipe 端侧视觉与 Web Audio 声学演练舞台、13 工具标准 MCP JSON-RPC 2.0 服务端以及 43 项单元测试与多维自动化评测套件，均由团队 100% 自主原创设计并编码实现。"
    ),

    h2("7.2 首页视觉素材参考与合规授权说明"),
    pBody(
      "团队严格恪守学术诚信与开源合规准则：仅门户首页（/）的「星核与悬浮水母图谱」视觉动效形态参考了公开视觉演示素材项目 neural-creator-dashboard，并在代码仓库根目录完整保留了原始授权说明文件 THIRD_PARTY_NEURAL_NOTICE.md。团队在此视觉概念基础上，结合 FlowStage 六大赛道拓扑结构与交互逻辑进行了彻底的代码重构、动效精简与品牌视觉定制。"
    ),
    styledTable(
      ["组件 / 素材类别", "来源与版权归属", "授权协议", "本项目使用与合规情况"],
      [
        ["首页星核水母视觉灵感", "neural-creator-dashboard (luoluo-121)", "MIT (v0.1.0) / PolyForm Noncommercial 1.0.0", "仅用于非商业竞赛展示首页视觉灵感；已完整保留 THIRD_PARTY_NEURAL_NOTICE.md 声明"],
        ["全站核心框架与 UI", "Next.js / React / Tailwind CSS / Framer Motion / Lucide", "MIT License", "标准 npm 开源依赖，严格遵守原协议"],
        ["端侧 AI 与文档处理", "MediaPipe / docx / pptxgenjs / unpdf / xlsx / Vitest", "Apache-2.0 / MIT License", "标准开源库集成，本地离线推理模型零修改合规托管"],
        ["公开院校与权威新闻源", "教育部 / 中国政府网 / 人民网 / 中新网 / InfoQ / arXiv 等", "公开政府、高校与媒体 RSS/公告", "所有条目严格标注来源、时间与原文直链，绝不编造或二次贩卖版权内容"],
      ],
      [22, 26, 22, 30]
    ),

    h2("7.3 单次演练成本与工程可持续性审计"),
    pBody(
      "项目在 docs/LICENSE_AND_COST_AUDIT.md 中对在线推理 Token 消耗、向量缓存复用与端侧零成本组件进行了完整成本核算：导入阶段按 contentHash + model 缓存文档 Embedding 避免重复计费；有界 Agent 将单轮工具调用上限锁定在 3 次以内；实时资讯引擎内置 10 分钟服务端缓存避免重复请求；视觉 478 点人脸网格、F0 声学韵律与本地规则回退完全运行于浏览器端侧，综合单次完整 6 轮在线演练 API 成本控制在约 ¥0.02–0.08 元（离线模式 ¥0），具备面向高校大规模普及部署的经济可行性。"
    ),
  ];

  const doc = new Document({
    creator: "FlowStage Team",
    title: "FlowStage（心流演练场）· 第九届传智杯参赛技术文稿",
    description: "全国大学生计算机应用能力与数字素养大赛 · 2026 第九届传智杯「智启未来：AI驱动的Web应用创新挑战」技术文稿",
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 20, color: SLATE },
        },
      },
    },
    sections: [
      // SECTION 1: REAL LIVE HOMEPAGE FULL-BLEED COVER + CRISP NATIVE EDITABLE WORD TEXT
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 720, bottom: 640, left: 1000, right: 1000, header: 0, footer: 0 },
          },
        },
        children: [
          // Top Zone: Official Competition & Track Name (sits cleanly in upper starry sky)
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 110 },
            children: [
              coverImg,
              new TextRun({
                text: "全国大学生计算机应用能力与数字素养大赛",
                font: FONT,
                size: 32, // 16pt
                bold: true,
                color: "FFFFFF",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 130 },
            children: [
              new TextRun({
                text: "2026 · 第九届传智杯全国大学生数智创新与AI应用大赛",
                font: FONT,
                size: 22, // 11pt
                color: "E6CF98",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 0 },
            children: [
              new TextRun({
                text: "赛道主题：智启未来：AI驱动的Web应用创新挑战",
                font: FONT,
                size: 23, // 11.5pt
                bold: true,
                color: "BAE6FD",
              }),
            ],
          }),

          // Bottom Zone: Work Title & Editable Team Credits (leaves middle 100% open for real neural core & 6 jellyfish)
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 10450, after: 160 },
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 6, color: GOLD },
            },
            children: [
              new TextRun({
                text: "FlowStage",
                font: FONT,
                size: 52, // 26pt
                bold: true,
                color: "FFFFFF",
              }),
              new TextRun({
                text: "  ·  心流演练场",
                font: FONT,
                size: 42, // 21pt
                bold: true,
                color: "E6CF98",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 140, after: 95 },
            children: [
              new TextRun({
                text: "团队名称：",
                font: FONT,
                size: 21,
                color: "CBD5E1",
              }),
              new TextRun({
                text: "FlowStage 研发团队",
                font: FONT,
                size: 21,
                bold: true,
                color: "FFFFFF",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 95 },
            children: [
              new TextRun({
                text: "参赛成员：",
                font: FONT,
                size: 21,
                color: "CBD5E1",
              }),
              new TextRun({
                text: "成员一、成员二、成员三",
                font: FONT,
                size: 21,
                bold: true,
                color: "FFFFFF",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 0 },
            children: [
              new TextRun({
                text: "指导老师：",
                font: FONT,
                size: 21,
                color: "CBD5E1",
              }),
              new TextRun({
                text: "指导老师姓名",
                font: FONT,
                size: 21,
                bold: true,
                color: "FFFFFF",
              }),
            ],
          }),
        ],
      },
      // SECTION 2: BODY PAGES WITH VISIBLE LIGHT CELESTIAL BACKGROUND IN HEADER
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 960, bottom: 900, left: 960, right: 960, header: 420, footer: 420 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [pageBgImg],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                border: {
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
                },
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: "FlowStage（心流演练场） · 第九届传智杯「智启未来：AI驱动的Web应用创新挑战」技术文稿",
                    font: FONT,
                    size: 16,
                    color: MUTED,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
                },
                spacing: { before: 70 },
                children: [
                  new TextRun({ text: "第 ", font: FONT, size: 16, color: MUTED }),
                  new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: NAVY, bold: true }),
                  new TextRun({ text: " 页  /  共 ", font: FONT, size: 16, color: MUTED }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 16, color: NAVY, bold: true }),
                  new TextRun({ text: " 页", font: FONT, size: 16, color: MUTED }),
                ],
              }),
            ],
          }),
        },
        children: bodyChildren,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  await fs.writeFile(OUT_FILE, buffer);
  console.log(`SUCCESS! Overwrote ${OUT_FILE} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
