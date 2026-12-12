export type ResumeFormatId =
  | "ribbon-classic"
  | "left-card-split"
  | "photo-left-header"
  | "pill-timeline"
  | "dark-left-sidebar"
  | "light-left-sidebar"
  | "top-banner-pro"
  | "classic-table-grid"
  | "dual-column-editorial"
  | "academic-centered";

export type ResumeColorId =
  | "slate-teal"
  | "ocean-blue"
  | "obsidian"
  | "royal-indigo"
  | "academic-red"
  | "emerald"
  | "champagne-brown"
  | "violet"
  | "sky-tech"
  | "rose-coral";

export interface ResumeFormatSpec {
  id: ResumeFormatId;
  name: string;
  tag: string;
  photoPos: string;
  scene: string;
  defaultColorId: ResumeColorId;
}

export interface ResumeColorTheme {
  id: ResumeColorId;
  name: string;
  primary: string;
  secondary: string;
  tint: string;
}

/**
 * 10 distinct, non-repeating layout archetypes distilled from the 50 real Chinese Word templates.
 * Every single format natively supports portrait photo placement.
 */
export const RESUME_FORMATS: ResumeFormatSpec[] = [
  {
    id: "ribbon-classic",
    name: "经典丝带栏",
    tag: "单栏丝带标题",
    photoPos: "右上证件照",
    scene: "通用校招 / 实习 / 互联网",
    defaultColorId: "slate-teal",
  },
  {
    id: "left-card-split",
    name: "左标右文栏",
    tag: "左目录右正文",
    photoPos: "右上证件照",
    scene: "产品 / 运营 / 咨询",
    defaultColorId: "obsidian",
  },
  {
    id: "photo-left-header",
    name: "左照右讯风",
    tag: "清新左上照",
    photoPos: "左上证件照",
    scene: "金融 / 财务 / 管培",
    defaultColorId: "sky-tech",
  },
  {
    id: "pill-timeline",
    name: "胶囊时间轴",
    tag: "圆角胶囊+时间线",
    photoPos: "右上证件照",
    scene: "互联网 / 市场 / 综合",
    defaultColorId: "ocean-blue",
  },
  {
    id: "dark-left-sidebar",
    name: "深色左侧栏",
    tag: "深底双栏对比",
    photoPos: "左栏居中照",
    scene: "全栈 / 设计 / 新媒体",
    defaultColorId: "royal-indigo",
  },
  {
    id: "light-left-sidebar",
    name: "浅雅左侧栏",
    tag: "浅底清新双栏",
    photoPos: "左栏顶卡照",
    scene: "行政 / HR / 教育 / 创意",
    defaultColorId: "rose-coral",
  },
  {
    id: "top-banner-pro",
    name: "深色大通栏",
    tag: "全宽彩底页眉",
    photoPos: "顶栏左侧照",
    scene: "大厂校招 / 商务 / 管理",
    defaultColorId: "ocean-blue",
  },
  {
    id: "classic-table-grid",
    name: "标准表格式",
    tag: "国企公文框格",
    photoPos: "表格右上跨行照",
    scene: "国企 / 银行 / 考公 / 事业单位",
    defaultColorId: "obsidian",
  },
  {
    id: "dual-column-editorial",
    name: "现代杂志双栏",
    tag: "4:6 平衡双栏",
    photoPos: "右上圆框照",
    scene: "研发 / 数据 / AI 产品",
    defaultColorId: "academic-red",
  },
  {
    id: "academic-centered",
    name: "名校居中极简",
    tag: "高密 ATS 学术风",
    photoPos: "右上精致照",
    scene: "保研 / 考研复试 / 大厂研发",
    defaultColorId: "academic-red",
  },
];

export const RESUME_COLOR_THEMES: ResumeColorTheme[] = [
  {
    id: "slate-teal",
    name: "莫兰迪黛青",
    primary: "#335c67",
    secondary: "#1f3f49",
    tint: "#eef5f7",
  },
  {
    id: "ocean-blue",
    name: "深海商务蓝",
    primary: "#1d4ed8",
    secondary: "#1e3a8a",
    tint: "#eff6ff",
  },
  {
    id: "obsidian",
    name: "曜石极简黑",
    primary: "#18181b",
    secondary: "#3f3f46",
    tint: "#f4f4f5",
  },
  {
    id: "royal-indigo",
    name: "沉稳靛青蓝",
    primary: "#1e3a8a",
    secondary: "#172554",
    tint: "#eef2ff",
  },
  {
    id: "academic-red",
    name: "名校学术红",
    primary: "#991b1b",
    secondary: "#7f1d1d",
    tint: "#fef2f2",
  },
  {
    id: "emerald",
    name: "清雅翡翠绿",
    primary: "#047857",
    secondary: "#065f46",
    tint: "#ecfdf5",
  },
  {
    id: "champagne-brown",
    name: "暖曜摩卡金",
    primary: "#92400e",
    secondary: "#713f12",
    tint: "#fefce8",
  },
  {
    id: "violet",
    name: "星河质感紫",
    primary: "#5b21b6",
    secondary: "#3b0764",
    tint: "#f5f3ff",
  },
  {
    id: "sky-tech",
    name: "极光科技蓝",
    primary: "#0284c7",
    secondary: "#0369a1",
    tint: "#f0f9ff",
  },
  {
    id: "rose-coral",
    name: "轻奢珊瑚粉",
    primary: "#be185d",
    secondary: "#831843",
    tint: "#fdf2f8",
  },
];

export function encodeResumeStyleId(
  formatId: ResumeFormatId,
  colorId: ResumeColorId
): string {
  return `${formatId}::${colorId}`;
}

export interface ResolvedResumeStyle {
  format: ResumeFormatSpec;
  color: ResumeColorTheme;
  compositeId: string;
  displayName: string;
}

const LEGACY_MAP: Record<string, [ResumeFormatId, ResumeColorId]> = {
  "ocean-blue-banner": ["top-banner-pro", "ocean-blue"],
  "obsidian-minimal": ["academic-centered", "obsidian"],
  "morandi-slate": ["dark-left-sidebar", "slate-teal"],
  "champagne-gold": ["dual-column-editorial", "champagne-brown"],
  "emerald-fresh": ["top-banner-pro", "emerald"],
  "academic-crimson": ["academic-centered", "academic-red"],
  "aurora-dual-blue": ["dual-column-editorial", "sky-tech"],
  "nebula-violet": ["dark-left-sidebar", "violet"],
  "teal-tech": ["ribbon-classic", "emerald"],
  "glacier-light": ["light-left-sidebar", "ocean-blue"],
  "amber-warm": ["classic-table-grid", "champagne-brown"],
  "bigtech-ats": ["left-card-split", "obsidian"],
};

export function resolveResumeStyle(templateId?: string): ResolvedResumeStyle {
  if (templateId && templateId.includes("::")) {
    const [fRaw, cRaw] = templateId.split("::");
    const format =
      RESUME_FORMATS.find((f) => f.id === fRaw) ?? RESUME_FORMATS[0];
    const color =
      RESUME_COLOR_THEMES.find((c) => c.id === cRaw) ??
      RESUME_COLOR_THEMES.find((c) => c.id === format.defaultColorId) ??
      RESUME_COLOR_THEMES[0];
    return {
      format,
      color,
      compositeId: encodeResumeStyleId(format.id, color.id),
      displayName: `${format.name} · ${color.name}`,
    };
  }

  if (templateId && LEGACY_MAP[templateId]) {
    const [fid, cid] = LEGACY_MAP[templateId];
    return resolveResumeStyle(encodeResumeStyleId(fid, cid));
  }

  const directFmt = RESUME_FORMATS.find((f) => f.id === templateId);
  if (directFmt) {
    return resolveResumeStyle(
      encodeResumeStyleId(directFmt.id, directFmt.defaultColorId)
    );
  }

  const defFmt = RESUME_FORMATS[0];
  const defCol =
    RESUME_COLOR_THEMES.find((c) => c.id === defFmt.defaultColorId) ??
    RESUME_COLOR_THEMES[0];
  return {
    format: defFmt,
    color: defCol,
    compositeId: encodeResumeStyleId(defFmt.id, defCol.id),
    displayName: `${defFmt.name} · ${defCol.name}`,
  };
}

// Backward-compatible exports
export interface NamedResumeTemplate {
  id: string;
  name: string;
  styleTag: string;
  scene: string;
  layout: ResumeFormatId;
  primary: string;
  secondary: string;
  tint: string;
}

export const NAMED_RESUME_TEMPLATES: NamedResumeTemplate[] = RESUME_FORMATS.map(
  (fmt) => {
    const col =
      RESUME_COLOR_THEMES.find((c) => c.id === fmt.defaultColorId) ??
      RESUME_COLOR_THEMES[0];
    return {
      id: encodeResumeStyleId(fmt.id, col.id),
      name: fmt.name,
      styleTag: fmt.tag,
      scene: fmt.scene,
      layout: fmt.id,
      primary: col.primary,
      secondary: col.secondary,
      tint: col.tint,
    };
  }
);

export function getResumeTemplateById(id?: string): NamedResumeTemplate {
  const r = resolveResumeStyle(id);
  return {
    id: r.compositeId,
    name: r.displayName,
    styleTag: r.format.tag,
    scene: r.format.scene,
    layout: r.format.id,
    primary: r.color.primary,
    secondary: r.color.secondary,
    tint: r.color.tint,
  };
}
