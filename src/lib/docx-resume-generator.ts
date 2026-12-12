import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import type { ResumeProfile } from "@/data/mocks/resume-mock";
import { resolveResumeStyle } from "@/data/resume-templates-catalog";

export type ResumeDensity = "compact" | "standard" | "relaxed";

const FONT_FAMILY = "Microsoft YaHei";

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

const NO_CELL_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

function cleanHex(hex: string): string {
  return hex.replace(/^#/, "").toUpperCase();
}

function parseDataUrlImage(
  dataUrl?: string
): { buffer: Buffer; type: "jpg" | "png" | "gif" | "bmp" } | null {
  if (!dataUrl || !dataUrl.startsWith("data:image/")) return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|gif|bmp);base64,(.+)$/i);
  if (!match) return null;
  const rawExt = match[1].toLowerCase();
  const type =
    rawExt === "jpeg" || rawExt === "jpg"
      ? "jpg"
      : rawExt === "png"
      ? "png"
      : rawExt === "gif"
      ? "gif"
      : "bmp";
  try {
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length < 16) return null;
    return { buffer, type };
  } catch {
    return null;
  }
}

interface DensityMetrics {
  marginTwips: number;
  bodySize: number;
  subSize: number;
  headingSize: number;
  nameSize: number;
  lineRule: number;
  secBefore: number;
  secAfter: number;
  itemBefore: number;
  bulletAfter: number;
}

function getDensityMetrics(density: ResumeDensity): DensityMetrics {
  if (density === "compact") {
    return {
      marginTwips: 620,
      bodySize: 18,
      subSize: 17,
      headingSize: 22,
      nameSize: 38,
      lineRule: 260,
      secBefore: 135,
      secAfter: 55,
      itemBefore: 75,
      bulletAfter: 35,
    };
  }
  if (density === "relaxed") {
    return {
      marginTwips: 940,
      bodySize: 20,
      subSize: 19,
      headingSize: 24,
      nameSize: 42,
      lineRule: 310,
      secBefore: 215,
      secAfter: 85,
      itemBefore: 125,
      bulletAfter: 65,
    };
  }
  return {
    marginTwips: 760,
    bodySize: 19,
    subSize: 18,
    headingSize: 23,
    nameSize: 40,
    lineRule: 285,
    secBefore: 175,
    secAfter: 70,
    itemBefore: 100,
    bulletAfter: 46,
  };
}

export async function generateResumeDocxBuffer(params: {
  profile: ResumeProfile;
  templateId?: string;
  density?: ResumeDensity;
  accentOverride?: string;
  resumeMode?: "career" | "academic" | "abroad-cv";
}): Promise<Buffer> {
  const { profile, templateId, density = "standard", accentOverride, resumeMode = "career" } = params;
  const { format, color } = resolveResumeStyle(templateId);
  const primary = cleanHex(accentOverride || color.primary);
  const secondary = cleanHex(accentOverride || color.secondary);
  const tint = cleanHex(color.tint);
  const m = getDensityMetrics(density);

  const photo =
    profile.showAvatar !== false ? parseDataUrlImage(profile.avatarDataUrl) : null;

  const basicMetaItems = [
    profile.age?.trim() ? `年龄：${profile.age.trim()}` : null,
    profile.ethnicity?.trim() ? `民族：${profile.ethnicity.trim()}` : null,
    profile.politicalStatus?.trim()
      ? `政治面貌：${profile.politicalStatus.trim()}`
      : null,
    profile.city?.trim() ? `现居：${profile.city.trim()}` : null,
    profile.phone?.trim() ? `电话：${profile.phone.trim()}` : null,
    profile.email?.trim() ? `邮箱：${profile.email.trim()}` : null,
    profile.github?.trim() ? `主页：${profile.github.trim()}` : null,
  ].filter(Boolean) as string[];

  const hasEducation = Boolean(
    profile.education?.school?.trim() || profile.education?.major?.trim()
  );
  const workList = (profile.workExperiences || []).filter(
    (w) =>
      w.company?.trim() ||
      w.role?.trim() ||
      (w.highlights || []).some((h) => h.trim())
  );
  const projectList = (profile.projects || []).filter(
    (p) => p.name?.trim() || (p.highlights || []).some((h) => h.trim())
  );
  const skillList = (profile.skills || []).map((s) => s.trim()).filter(Boolean);
  const campusList = (profile.campusExperiences || [])
    .map((c) => c.trim())
    .filter(Boolean);
  const certList = (profile.certificates || [])
    .map((c) => c.trim())
    .filter(Boolean);
  const selfEval = (profile.selfEvaluation || "").trim();

  const makePhotoRun = (width = 76, height = 96) =>
    photo
      ? new ImageRun({
          data: photo.buffer,
          type: photo.type,
          transformation: { width, height },
        })
      : null;

  const makeSectionHeading = (title: string): Paragraph => {
    if (format.id === "ribbon-classic" || format.id === "pill-timeline") {
      return new Paragraph({
        spacing: { before: m.secBefore, after: m.secAfter },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 10, space: 3, color: primary },
        },
        children: [
          new TextRun({
            text: `  ${title}  `,
            font: FONT_FAMILY,
            size: m.headingSize - 1,
            bold: true,
            color: "FFFFFF",
            shading: { type: ShadingType.CLEAR, fill: primary, color: "auto" },
          }),
        ],
      });
    }
    if (format.id === "photo-left-header" || format.id === "light-left-sidebar") {
      return new Paragraph({
        spacing: { before: m.secBefore, after: m.secAfter },
        shading: { type: ShadingType.CLEAR, fill: tint, color: "auto" },
        border: {
          left: { style: BorderStyle.SINGLE, size: 18, space: 6, color: primary },
        },
        children: [
          new TextRun({
            text: ` ${title}`,
            font: FONT_FAMILY,
            size: m.headingSize,
            bold: true,
            color: primary,
          }),
        ],
      });
    }
    return new Paragraph({
      spacing: { before: m.secBefore, after: m.secAfter },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 8, space: 3, color: primary },
      },
      children: [
        new TextRun({
          text: "▌ ",
          font: FONT_FAMILY,
          size: m.headingSize,
          bold: true,
          color: primary,
        }),
        new TextRun({
          text: title,
          font: FONT_FAMILY,
          size: m.headingSize,
          bold: true,
          color: primary,
        }),
      ],
    });
  };

  const makeTitleDateRow = (leftText: string, rightText?: string): Table =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 74, type: WidthType.PERCENTAGE },
              borders: NO_CELL_BORDERS,
              margins: { top: 0, bottom: 18, left: 0, right: 80 },
              children: [
                new Paragraph({
                  spacing: { before: m.itemBefore, after: 18 },
                  children: [
                    new TextRun({
                      text: leftText,
                      font: FONT_FAMILY,
                      size: m.bodySize + 1,
                      bold: true,
                      color: "18181B",
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 26, type: WidthType.PERCENTAGE },
              borders: NO_CELL_BORDERS,
              margins: { top: 0, bottom: 18, left: 0, right: 0 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  spacing: { before: m.itemBefore, after: 18 },
                  children: [
                    new TextRun({
                      text: rightText || "",
                      font: FONT_FAMILY,
                      size: m.subSize,
                      color: "64748B",
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });

  const makeBullet = (text: string): Paragraph =>
    new Paragraph({
      spacing: { before: 15, after: m.bulletAfter, line: m.lineRule },
      indent: { left: 260, hanging: 160 },
      children: [
        new TextRun({
          text: "• ",
          font: FONT_FAMILY,
          size: m.bodySize,
          bold: true,
          color: primary,
        }),
        new TextRun({
          text,
          font: FONT_FAMILY,
          size: m.bodySize,
          color: "334155",
        }),
      ],
    });

  const makeBodyLine = (label: string, content: string): Paragraph =>
    new Paragraph({
      spacing: { before: 20, after: m.bulletAfter, line: m.lineRule },
      children: [
        new TextRun({
          text: `${label}：`,
          font: FONT_FAMILY,
          size: m.bodySize,
          bold: true,
          color: "1E293B",
        }),
        new TextRun({
          text: content,
          font: FONT_FAMILY,
          size: m.bodySize,
          color: "334155",
        }),
      ],
    });

  // Pure content builders (without section headings) so left-card-split & table-grid can reuse them!
  const buildEduBody = (): (Paragraph | Table)[] => {
    if (!hasEducation) return [];
    const nodes: (Paragraph | Table)[] = [];
    const headline = [
      profile.education.school?.trim(),
      profile.education.major?.trim(),
      profile.education.degree?.trim() ? `（${profile.education.degree.trim()}）` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    nodes.push(makeTitleDateRow(headline, profile.education.period?.trim()));
    if (profile.education.gpa?.trim()) {
      nodes.push(makeBodyLine(resumeMode === "abroad-cv" ? "GPA" : "成绩 / GPA", profile.education.gpa.trim()));
    }
    if (profile.courses?.trim()) {
      nodes.push(makeBodyLine(resumeMode === "abroad-cv" ? "Relevant Coursework" : "主修课程", profile.courses.trim()));
    }
    if (profile.education.honors?.trim()) {
      nodes.push(makeBodyLine(resumeMode === "abroad-cv" ? "Honors" : "在校荣誉", profile.education.honors.trim()));
    }
    return nodes;
  };

  const buildSkillsBody = (): Paragraph[] => {
    if (skillList.length === 0) return [];
    return [
      new Paragraph({
        spacing: { before: 35, after: 55, line: m.lineRule },
        children: [
          new TextRun({
            text: skillList.join("   |   "),
            font: FONT_FAMILY,
            size: m.bodySize,
            color: "1E293B",
          }),
        ],
      }),
    ];
  };

  const buildWorkBody = (): (Paragraph | Table)[] => {
    if (workList.length === 0) return [];
    const nodes: (Paragraph | Table)[] = [];
    for (const w of workList) {
      const title = [w.company?.trim(), w.role?.trim()].filter(Boolean).join(" · ");
      nodes.push(makeTitleDateRow(title || "实习经历", w.period?.trim()));
      for (const h of (w.highlights || []).map((x) => x.trim()).filter(Boolean)) {
        nodes.push(makeBullet(h));
      }
    }
    return nodes;
  };

  const buildProjectsBody = (): (Paragraph | Table)[] => {
    if (projectList.length === 0) return [];
    const nodes: (Paragraph | Table)[] = [];
    for (const p of projectList) {
      const title = [p.name?.trim(), p.role?.trim()].filter(Boolean).join(" · ");
      nodes.push(makeTitleDateRow(title || "核心项目", p.period?.trim()));
      const stack = (p.techStack || []).map((x) => x.trim()).filter(Boolean);
      if (stack.length > 0) {
        nodes.push(
          new Paragraph({
            spacing: { before: 10, after: 30 },
            children: [
              new TextRun({
                text: `技术栈：${stack.join(" / ")}`,
                font: FONT_FAMILY,
                size: m.subSize,
                color: "64748B",
              }),
            ],
          })
        );
      }
      for (const h of (p.highlights || []).map((x) => x.trim()).filter(Boolean)) {
        nodes.push(makeBullet(h));
      }
    }
    return nodes;
  };

  const buildCampusBody = (): Paragraph[] => campusList.map((c) => makeBullet(c));
  const buildCertBody = (): Paragraph[] => certList.map((c) => makeBullet(c));
  const buildSelfEvalBody = (): Paragraph[] =>
    selfEval
      ? [
          new Paragraph({
            spacing: { before: 25, after: 55, line: m.lineRule },
            children: [
              new TextRun({
                text: selfEval,
                font: FONT_FAMILY,
                size: m.bodySize,
                color: "334155",
              }),
            ],
          }),
        ]
      : [];

  const standardBodyNodes = (): (Paragraph | Table)[] => [
    ...(hasEducation ? [makeSectionHeading("教育背景"), ...buildEduBody()] : []),
    ...(skillList.length > 0 ? [makeSectionHeading("专业技能"), ...buildSkillsBody()] : []),
    ...(workList.length > 0 ? [makeSectionHeading("工作 / 实习经历"), ...buildWorkBody()] : []),
    ...(projectList.length > 0 ? [makeSectionHeading("核心项目经历"), ...buildProjectsBody()] : []),
    ...(campusList.length > 0 ? [makeSectionHeading("校园实践"), ...buildCampusBody()] : []),
    ...(certList.length > 0 ? [makeSectionHeading("技能证书与获奖"), ...buildCertBody()] : []),
    ...(selfEval ? [makeSectionHeading("自我评价"), ...buildSelfEvalBody()] : []),
  ];

  let children: (Paragraph | Table)[] = [];

  // =========================================================================
  // 1. SIDEBAR LAYOUTS (dark-left-sidebar & light-left-sidebar)
  // =========================================================================
  if (resumeMode !== "career") {
    const english = resumeMode === "abroad-cv";
    const contact = [profile.email, profile.phone, profile.github].filter(Boolean).join(" · ");
    children = [
      makeSectionHeading(profile.name || (english ? "Academic CV" : "学术简历")),
      ...(contact ? [new Paragraph(contact)] : []),
      ...(hasEducation ? [makeSectionHeading(english ? "Education" : "教育背景"), ...buildEduBody()] : []),
      ...(projectList.length ? [makeSectionHeading(english ? "Research & Projects" : "研究与项目经历"), ...buildProjectsBody()] : []),
      ...(skillList.length ? [makeSectionHeading(english ? "Technical Skills" : "研究工具与专业技能"), ...buildSkillsBody()] : []),
      ...(workList.length ? [makeSectionHeading(english ? "Relevant Experience" : "相关实践经历"), ...buildWorkBody()] : []),
      ...(certList.length ? [makeSectionHeading(english ? "Awards & Certifications" : "获奖与证书"), ...buildCertBody()] : []),
    ];
  } else if (format.id === "dark-left-sidebar" || format.id === "light-left-sidebar") {
    const isDark = format.id === "dark-left-sidebar";
    const sideBg = isDark ? primary : tint;
    const sideTitleColor = isDark ? "FFFFFF" : primary;
    const sideTextColor = isDark ? "F1F5F9" : "334155";

    const sidebarParagraphs: Paragraph[] = [];
    const imgRun = makePhotoRun(84, 106);
    if (imgRun) {
      sidebarParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 100, after: 130 },
          children: [imgRun],
        })
      );
    }
    sidebarParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 30, after: 50 },
        children: [
          new TextRun({
            text: profile.name?.trim() || "个人简历",
            font: FONT_FAMILY,
            size: m.nameSize - 2,
            bold: true,
            color: sideTitleColor,
          }),
        ],
      })
    );
    if (profile.targetRole?.trim()) {
      sidebarParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 140 },
          children: [
            new TextRun({
              text: profile.targetRole.trim(),
              font: FONT_FAMILY,
              size: m.bodySize,
              color: isDark ? "E2E8F0" : secondary,
            }),
          ],
        })
      );
    }

    const pushSideHeading = (txt: string) =>
      sidebarParagraphs.push(
        new Paragraph({
          spacing: { before: 150, after: 65 },
          border: {
            bottom: {
              style: BorderStyle.SINGLE,
              size: 6,
              space: 3,
              color: isDark ? "94A3B8" : primary,
            },
          },
          children: [
            new TextRun({
              text: txt,
              font: FONT_FAMILY,
              size: m.bodySize + 1,
              bold: true,
              color: sideTitleColor,
            }),
          ],
        })
      );

    if (basicMetaItems.length > 0) {
      pushSideHeading("基本信息");
      for (const item of basicMetaItems) {
        sidebarParagraphs.push(
          new Paragraph({
            spacing: { before: 18, after: 40, line: 260 },
            children: [
              new TextRun({
                text: item,
                font: FONT_FAMILY,
                size: m.subSize,
                color: sideTextColor,
              }),
            ],
          })
        );
      }
    }
    if (skillList.length > 0) {
      pushSideHeading("专业技能");
      for (const sk of skillList) {
        sidebarParagraphs.push(
          new Paragraph({
            spacing: { before: 15, after: 35, line: 250 },
            children: [
              new TextRun({
                text: `▪ ${sk}`,
                font: FONT_FAMILY,
                size: m.subSize,
                color: sideTextColor,
              }),
            ],
          })
        );
      }
    }
    if (certList.length > 0) {
      pushSideHeading("证书与获奖");
      for (const cert of certList) {
        sidebarParagraphs.push(
          new Paragraph({
            spacing: { before: 15, after: 35, line: 250 },
            children: [
              new TextRun({
                text: `▪ ${cert}`,
                font: FONT_FAMILY,
                size: m.subSize,
                color: sideTextColor,
              }),
            ],
          })
        );
      }
    }

    const mainNodes: (Paragraph | Table)[] = [
      ...(hasEducation ? [makeSectionHeading("教育背景"), ...buildEduBody()] : []),
      ...(workList.length > 0 ? [makeSectionHeading("工作 / 实习经历"), ...buildWorkBody()] : []),
      ...(projectList.length > 0 ? [makeSectionHeading("核心项目经历"), ...buildProjectsBody()] : []),
      ...(campusList.length > 0 ? [makeSectionHeading("校园实践"), ...buildCampusBody()] : []),
      ...(selfEval ? [makeSectionHeading("自我评价"), ...buildSelfEvalBody()] : []),
    ];
    if (mainNodes.length === 0) mainNodes.push(new Paragraph({ text: "" }));

    children = [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BORDERS,
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 32, type: WidthType.PERCENTAGE },
                borders: NO_CELL_BORDERS,
                shading: { type: ShadingType.CLEAR, fill: sideBg, color: "auto" },
                margins: { top: 240, bottom: 240, left: 210, right: 210 },
                verticalAlign: VerticalAlign.TOP,
                children: sidebarParagraphs,
              }),
              new TableCell({
                width: { size: 68, type: WidthType.PERCENTAGE },
                borders: NO_CELL_BORDERS,
                margins: { top: 160, bottom: 180, left: 260, right: 100 },
                verticalAlign: VerticalAlign.TOP,
                children: mainNodes,
              }),
            ],
          }),
        ],
      }),
    ];
  }
  // =========================================================================
  // 2. CLASSIC TABLE GRID (classic-table-grid · 源自单页061 · 真实公文表格 + 右上跨行证件照)
  // =========================================================================
  else if (format.id === "classic-table-grid") {
    const gridBorder = { style: BorderStyle.SINGLE, size: 6, color: primary };
    const cellBorders = {
      top: gridBorder,
      bottom: gridBorder,
      left: gridBorder,
      right: gridBorder,
    };
    const imgRun = makePhotoRun(76, 98);

    const lblCell = (txt: string, wPct: number) =>
      new TableCell({
        width: { size: wPct, type: WidthType.PERCENTAGE },
        borders: cellBorders,
        shading: { type: ShadingType.CLEAR, fill: tint, color: "auto" },
        margins: { top: 80, bottom: 80, left: 100, right: 100 },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: txt, font: FONT_FAMILY, size: m.subSize, bold: true, color: secondary }),
            ],
          }),
        ],
      });

    const valCell = (txt: string, wPct: number, colSpan = 1) =>
      new TableCell({
        width: { size: wPct, type: WidthType.PERCENTAGE },
        columnSpan: colSpan,
        borders: cellBorders,
        margins: { top: 80, bottom: 80, left: 120, right: 100 },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: txt || "—", font: FONT_FAMILY, size: m.bodySize, color: "1E293B" }),
            ],
          }),
        ],
      });

    const rows: TableRow[] = [
      new TableRow({
        children: [
          lblCell("姓名", 14),
          valCell(profile.name?.trim() || "", 26),
          lblCell("求职意向", 14),
          valCell(profile.targetRole?.trim() || "", 26),
          new TableCell({
            width: { size: 20, type: WidthType.PERCENTAGE },
            rowSpan: 4,
            borders: cellBorders,
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: imgRun
                  ? [imgRun]
                  : [new TextRun({ text: "证件照", font: FONT_FAMILY, size: m.subSize, color: "94A3B8" })],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          lblCell("年龄/出生", 14),
          valCell(profile.age?.trim() || "", 26),
          lblCell("政治面貌", 14),
          valCell(profile.politicalStatus?.trim() || "", 26),
        ],
      }),
      new TableRow({
        children: [
          lblCell("联系电话", 14),
          valCell(profile.phone?.trim() || "", 26),
          lblCell("现居城市", 14),
          valCell(profile.city?.trim() || "", 26),
        ],
      }),
      new TableRow({
        children: [
          lblCell("电子邮箱", 14),
          valCell(
            [profile.email?.trim(), profile.github?.trim()].filter(Boolean).join("  |  "),
            66,
            3
          ),
        ],
      }),
    ];

    const addSectionRows = (title: string, bodyNodes: (Paragraph | Table)[]) => {
      if (bodyNodes.length === 0) return;
      rows.push(
        new TableRow({
          children: [
            new TableCell({
              columnSpan: 5,
              borders: cellBorders,
              shading: { type: ShadingType.CLEAR, fill: tint, color: "auto" },
              margins: { top: 70, bottom: 70, left: 120, right: 120 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: title, font: FONT_FAMILY, size: m.bodySize + 1, bold: true, color: primary }),
                  ],
                }),
              ],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              columnSpan: 5,
              borders: cellBorders,
              margins: { top: 100, bottom: 110, left: 160, right: 160 },
              children: bodyNodes,
            }),
          ],
        })
      );
    };

    addSectionRows("教  育  背  景", buildEduBody());
    addSectionRows("工  作  /  实  习  经  历", buildWorkBody());
    addSectionRows("核  心  项  目  经  历", buildProjectsBody());
    addSectionRows("专  业  技  能  与  证  书", [...buildSkillsBody(), ...buildCertBody()]);
    addSectionRows("校  园  实  践", buildCampusBody());
    addSectionRows("自  我  评  价", buildSelfEvalBody());

    children = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 140 },
        children: [
          new TextRun({
            text: "个  人  简  历",
            font: FONT_FAMILY,
            size: m.nameSize,
            bold: true,
            color: primary,
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows,
      }),
    ];
  }
  // =========================================================================
  // 3. LEFT LABEL / RIGHT CONTENT SPLIT (left-card-split · 源自单页004/068)
  // =========================================================================
  else if (format.id === "left-card-split") {
    const imgRun = makePhotoRun(74, 94);
    const headerCells: TableCell[] = [
      new TableCell({
        width: { size: imgRun ? 82 : 100, type: WidthType.PERCENTAGE },
        borders: NO_CELL_BORDERS,
        margins: { top: 20, bottom: 120, left: 0, right: 120 },
        children: [
          new Paragraph({
            spacing: { before: 0, after: 60 },
            children: [
              new TextRun({ text: profile.name?.trim() || "个人简历", font: FONT_FAMILY, size: m.nameSize, bold: true, color: "0F172A" }),
              ...(profile.targetRole?.trim()
                ? [new TextRun({ text: `    ${profile.targetRole.trim()}`, font: FONT_FAMILY, size: m.bodySize + 1, bold: true, color: primary })]
                : []),
            ],
          }),
          new Paragraph({
            spacing: { before: 10, after: 0, line: 260 },
            children: [
              new TextRun({ text: basicMetaItems.join("   |   "), font: FONT_FAMILY, size: m.subSize, color: "475569" }),
            ],
          }),
        ],
      }),
    ];
    if (imgRun) {
      headerCells.push(
        new TableCell({
          width: { size: 18, type: WidthType.PERCENTAGE },
          borders: NO_CELL_BORDERS,
          margins: { top: 0, bottom: 100, left: 60, right: 0 },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [imgRun] })],
        })
      );
    }

    const splitRows: TableRow[] = [];
    const addSplitRow = (title: string, nodes: (Paragraph | Table)[]) => {
      if (nodes.length === 0) return;
      splitRows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 23, type: WidthType.PERCENTAGE },
              borders: { ...NO_CELL_BORDERS, top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" } },
              margins: { top: 140, bottom: 120, left: 0, right: 120 },
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: title, font: FONT_FAMILY, size: m.headingSize, bold: true, color: primary }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 77, type: WidthType.PERCENTAGE },
              borders: { ...NO_CELL_BORDERS, top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" } },
              margins: { top: 110, bottom: 120, left: 80, right: 0 },
              verticalAlign: VerticalAlign.TOP,
              children: nodes,
            }),
          ],
        })
      );
    };

    addSplitRow("教育背景", buildEduBody());
    addSplitRow("实习经历", buildWorkBody());
    addSplitRow("核心项目", buildProjectsBody());
    addSplitRow("专业技能", buildSkillsBody());
    addSplitRow("校园实践", buildCampusBody());
    addSplitRow("证书荣誉", buildCertBody());
    addSplitRow("自我评价", buildSelfEvalBody());

    children = [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BORDERS,
        layout: TableLayoutType.FIXED,
        rows: [new TableRow({ children: headerCells })],
      }),
      ...(splitRows.length > 0
        ? [
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              layout: TableLayoutType.FIXED,
              rows: splitRows,
            }),
          ]
        : []),
    ];
  }
  // =========================================================================
  // 4. TOP BANNER PRO & PHOTO LEFT HEADER (Left-Side Photo!)
  // =========================================================================
  else if (format.id === "top-banner-pro" || format.id === "photo-left-header") {
    const isBanner = format.id === "top-banner-pro";
    const bgFill = isBanner ? primary : tint;
    const nameClr = isBanner ? "FFFFFF" : primary;
    const metaClr = isBanner ? "F1F5F9" : "334155";
    const imgRun = makePhotoRun(78, 98);

    const headerCells: TableCell[] = [];
    if (imgRun) {
      headerCells.push(
        new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE },
          borders: NO_CELL_BORDERS,
          shading: { type: ShadingType.CLEAR, fill: bgFill, color: "auto" },
          margins: { top: 180, bottom: 180, left: 200, right: 80 },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ children: [imgRun] })],
        })
      );
    }
    headerCells.push(
      new TableCell({
        width: { size: imgRun ? 80 : 100, type: WidthType.PERCENTAGE },
        borders: NO_CELL_BORDERS,
        shading: { type: ShadingType.CLEAR, fill: bgFill, color: "auto" },
        margins: { top: 200, bottom: 200, left: imgRun ? 100 : 240, right: 200 },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            spacing: { before: 0, after: 60 },
            children: [
              new TextRun({ text: profile.name?.trim() || "个人简历", font: FONT_FAMILY, size: m.nameSize, bold: true, color: nameClr }),
              ...(profile.targetRole?.trim()
                ? [new TextRun({ text: `    ${profile.targetRole.trim()}`, font: FONT_FAMILY, size: m.bodySize + 2, color: isBanner ? "E2E8F0" : secondary })]
                : []),
            ],
          }),
          ...(basicMetaItems.length > 0
            ? [
                new Paragraph({
                  spacing: { before: 20, after: 0, line: 260 },
                  children: [
                    new TextRun({ text: basicMetaItems.join("   |   "), font: FONT_FAMILY, size: m.subSize, color: metaClr }),
                  ],
                }),
              ]
            : []),
        ],
      })
    );

    children = [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BORDERS,
        layout: TableLayoutType.FIXED,
        rows: [new TableRow({ children: headerCells })],
      }),
      ...standardBodyNodes(),
    ];
  }
  // =========================================================================
  // 5. DUAL-COLUMN EDITORIAL (40% / 60% Balanced Columns + Top-Right Photo)
  // =========================================================================
  else if (format.id === "dual-column-editorial") {
    const imgRun = makePhotoRun(74, 94);
    const headerCells: TableCell[] = [
      new TableCell({
        width: { size: imgRun ? 82 : 100, type: WidthType.PERCENTAGE },
        borders: { ...NO_CELL_BORDERS, bottom: { style: BorderStyle.SINGLE, size: 14, color: primary } },
        margins: { top: 40, bottom: 120, left: 0, right: 120 },
        children: [
          new Paragraph({
            spacing: { before: 0, after: 40 },
            children: [
              new TextRun({ text: profile.name?.trim() || "个人简历", font: FONT_FAMILY, size: m.nameSize, bold: true, color: primary }),
              ...(profile.targetRole?.trim()
                ? [new TextRun({ text: `    ${profile.targetRole.trim()}`, font: FONT_FAMILY, size: m.bodySize + 1, color: "475569" })]
                : []),
            ],
          }),
        ],
      }),
    ];
    if (imgRun) {
      headerCells.push(
        new TableCell({
          width: { size: 18, type: WidthType.PERCENTAGE },
          borders: { ...NO_CELL_BORDERS, bottom: { style: BorderStyle.SINGLE, size: 14, color: primary } },
          margins: { top: 20, bottom: 100, left: 60, right: 0 },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [imgRun] })],
        })
      );
    }

    const leftNodes: (Paragraph | Table)[] = [
      ...(basicMetaItems.length > 0
        ? [
            makeSectionHeading("联系方式"),
            ...basicMetaItems.map(
              (item) =>
                new Paragraph({
                  spacing: { before: 18, after: 40, line: 260 },
                  children: [new TextRun({ text: item, font: FONT_FAMILY, size: m.subSize, color: "334155" })],
                })
            ),
          ]
        : []),
      ...(skillList.length > 0 ? [makeSectionHeading("专业技能"), ...buildSkillsBody()] : []),
      ...(certList.length > 0 ? [makeSectionHeading("获奖证书"), ...buildCertBody()] : []),
      ...(selfEval ? [makeSectionHeading("自我评价"), ...buildSelfEvalBody()] : []),
    ];
    const rightNodes: (Paragraph | Table)[] = [
      ...(hasEducation ? [makeSectionHeading("教育背景"), ...buildEduBody()] : []),
      ...(workList.length > 0 ? [makeSectionHeading("工作 / 实习经历"), ...buildWorkBody()] : []),
      ...(projectList.length > 0 ? [makeSectionHeading("核心项目经历"), ...buildProjectsBody()] : []),
      ...(campusList.length > 0 ? [makeSectionHeading("校园实践"), ...buildCampusBody()] : []),
    ];
    if (leftNodes.length === 0) leftNodes.push(new Paragraph({ text: "" }));
    if (rightNodes.length === 0) rightNodes.push(new Paragraph({ text: "" }));

    children = [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BORDERS,
        layout: TableLayoutType.FIXED,
        rows: [new TableRow({ children: headerCells })],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BORDERS,
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 40, type: WidthType.PERCENTAGE },
                borders: NO_CELL_BORDERS,
                margins: { top: 80, bottom: 60, left: 0, right: 180 },
                verticalAlign: VerticalAlign.TOP,
                children: leftNodes,
              }),
              new TableCell({
                width: { size: 60, type: WidthType.PERCENTAGE },
                borders: NO_CELL_BORDERS,
                margins: { top: 80, bottom: 60, left: 160, right: 0 },
                verticalAlign: VerticalAlign.TOP,
                children: rightNodes,
              }),
            ],
          }),
        ],
      }),
    ];
  }
  // =========================================================================
  // 6. ACADEMIC CENTERED, RIBBON CLASSIC, PILL TIMELINE (All include Top-Right Photo!)
  // =========================================================================
  else {
    const isCentered = format.id === "academic-centered";
    const imgRun = makePhotoRun(74, 94);
    const headerCells: TableCell[] = [
      new TableCell({
        width: { size: imgRun ? 82 : 100, type: WidthType.PERCENTAGE },
        borders: {
          ...NO_CELL_BORDERS,
          bottom: {
            style: isCentered ? BorderStyle.DOUBLE : BorderStyle.SINGLE,
            size: 14,
            color: primary,
          },
        },
        margins: { top: 30, bottom: 130, left: 0, right: 120 },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: isCentered ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { before: 0, after: 55 },
            children: [
              new TextRun({
                text: profile.name?.trim() || "个人简历",
                font: FONT_FAMILY,
                size: m.nameSize,
                bold: true,
                color: isCentered ? primary : "0F172A",
              }),
              ...(profile.targetRole?.trim()
                ? [
                    new TextRun({
                      text: `    求职意向：${profile.targetRole.trim()}`,
                      font: FONT_FAMILY,
                      size: m.bodySize + 1,
                      bold: true,
                      color: primary,
                    }),
                  ]
                : []),
            ],
          }),
          new Paragraph({
            alignment: isCentered ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { before: 20, after: 0, line: 260 },
            children: [
              new TextRun({
                text: basicMetaItems.join("   |   "),
                font: FONT_FAMILY,
                size: m.subSize,
                color: "475569",
              }),
            ],
          }),
        ],
      }),
    ];

    if (imgRun) {
      headerCells.push(
        new TableCell({
          width: { size: 18, type: WidthType.PERCENTAGE },
          borders: {
            ...NO_CELL_BORDERS,
            bottom: {
              style: isCentered ? BorderStyle.DOUBLE : BorderStyle.SINGLE,
              size: 14,
              color: primary,
            },
          },
          margins: { top: 15, bottom: 110, left: 60, right: 0 },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [imgRun] })],
        })
      );
    }

    children = [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BORDERS,
        layout: TableLayoutType.FIXED,
        rows: [new TableRow({ children: headerCells })],
      }),
      ...standardBodyNodes(),
    ];
  }

  const pageMargin =
    format.id === "dark-left-sidebar" || format.id === "light-left-sidebar"
      ? 400
      : m.marginTwips;

  const doc = new Document({
    creator: "FlowStage 心流演练场",
    title: `${profile.name || "个人简历"} - ${format.name}`,
    styles: {
      default: {
        document: {
          run: {
            font: FONT_FAMILY,
            size: m.bodySize,
            color: "1E293B",
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: {
              top: pageMargin,
              bottom: pageMargin,
              left: pageMargin,
              right: pageMargin,
            },
          },
        },
        children,
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
