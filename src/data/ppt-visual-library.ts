import type {
  PptSlideItem,
  SlideDiagramType,
  SlideLayoutType,
  SlideVisualSlot,
} from "@/data/mocks/ppt-mock";

export interface PptStockAssetMeta {
  id: string;
  title: string;
  category: "科技AI" | "工程数据" | "学术高校" | "商业产品" | "安全生态";
  src: string;
  tags: string[];
  suitableLayouts: SlideLayoutType[];
  description: string;
}

export interface PptDiagramMeta {
  id: SlideDiagramType;
  label: string;
  description: string;
  tags: string[];
}

export const PPT_VISUAL_ASSETS: PptStockAssetMeta[] = [
  {
    id: "ai-neural-core",
    title: "AI 神经光核",
    category: "科技AI",
    src: "/media/ppt/ai-neural-core.png",
    tags: ["AI", "人工智能", "大模型", "多模态", "算法", "神经", "智能", "Agent", "RAG", "推理"],
    suitableLayouts: ["cover", "hero-image", "split-visual", "visual-gallery"],
    description: "适合 AI 算法、大模型、多模态系统封面与核心技术页",
  },
  {
    id: "engineering-architecture",
    title: "工程架构矩阵",
    category: "工程数据",
    src: "/media/ppt/engineering-architecture.png",
    tags: ["架构", "后端", "分布式", "微服务", "云原生", "高并发", "系统", "部署", "缓存", "工程"],
    suitableLayouts: ["split-visual", "hero-image", "visual-gallery", "cover"],
    description: "适合系统架构设计、后端工程与高并发基础设施页面",
  },
  {
    id: "data-analytics-hud",
    title: "量化数据光幕",
    category: "工程数据",
    src: "/media/ppt/data-analytics-hud.png",
    tags: ["数据", "压测", "基准", "实验", "量化", "统计", "指标", "评测", "消融", "性能"],
    suitableLayouts: ["split-visual", "visual-gallery", "hero-image"],
    description: "适合实验评测、性能压测与量化收益解读页面",
  },
  {
    id: "academic-research-lab",
    title: "高校科研实验室",
    category: "学术高校",
    src: "/media/ppt/academic-research-lab.png",
    tags: ["论文", "科研", "保研", "考研", "学术", "实验室", "毕业", "开题", "高校", "导师"],
    suitableLayouts: ["cover", "hero-image", "split-visual", "visual-gallery"],
    description: "适合毕业答辩、保研夏令营、组会与学术研究场景",
  },
  {
    id: "university-defense-stage",
    title: "答辩路演聚光舞台",
    category: "学术高校",
    src: "/media/ppt/university-defense-stage.png",
    tags: ["答辩", "路演", "竞赛", "传智杯", "挑战杯", "汇报", "演练", "舞台", "决赛", "致谢"],
    suitableLayouts: ["cover", "hero-image", "section-divider", "split-visual"],
    description: "适合竞赛总决赛开场、章节过渡与高燃愿景页",
  },
  {
    id: "software-product-workspace",
    title: "产品终端工作台",
    category: "商业产品",
    src: "/media/ppt/software-product-workspace.png",
    tags: ["产品", "界面", "前端", "交互", "体验", "平台", "应用", "客户端", "原型", "演示"],
    suitableLayouts: ["mockup-showcase", "split-visual", "visual-gallery", "cover"],
    description: "适合软件产品展示、交互体验与功能实操演示页",
  },
  {
    id: "business-strategy-growth",
    title: "商业增长与蓝海视野",
    category: "商业产品",
    src: "/media/ppt/business-strategy-growth.png",
    tags: ["商业", "市场", "增长", "盈利", "变现", "BP", "创业", "客户", "B2B", "规模", "战略"],
    suitableLayouts: ["cover", "hero-image", "split-visual", "visual-gallery"],
    description: "适合商业模式、市场空间与行业趋势分析页",
  },
  {
    id: "security-privacy-shield",
    title: "端云安全与隐私护盾",
    category: "安全生态",
    src: "/media/ppt/security-privacy-shield.png",
    tags: ["安全", "隐私", "合规", "脱敏", "权限", "风控", "防御", "护栏", "可信", "离线"],
    suitableLayouts: ["split-visual", "hero-image", "visual-gallery"],
    description: "适合 AI 安全护栏、隐私合规与风险治理页面",
  },
  {
    id: "team-collaboration",
    title: "高校团队共创协作",
    category: "学术高校",
    src: "/media/ppt/team-collaboration.png",
    tags: ["团队", "成员", "分工", "协作", "教研", "校园", "实习", "述职", "求职", "复盘"],
    suitableLayouts: ["split-visual", "visual-gallery", "hero-image"],
    description: "适合团队介绍、研发分工、求职复盘与教学落地页",
  },
  {
    id: "medical-bio-science",
    title: "生命科学与前沿交叉",
    category: "学术高校",
    src: "/media/ppt/medical-bio-science.png",
    tags: ["医疗", "医学", "生物", "健康", "影像", "基因", "药物", "材料", "交叉", "科学"],
    suitableLayouts: ["cover", "split-visual", "hero-image", "visual-gallery"],
    description: "适合医学影像、生物信息与前沿交叉学科研究页",
  },
  {
    id: "smart-city-iot",
    title: "智慧城市与产业落地",
    category: "安全生态",
    src: "/media/ppt/smart-city-iot.png",
    tags: ["城市", "物联网", "IoT", "能源", "交通", "工业", "社会价值", "赋能", "产业", "生态"],
    suitableLayouts: ["hero-image", "split-visual", "visual-gallery", "cover"],
    description: "适合社会价值、行业赋能与规模化生态落地页",
  },
  {
    id: "minimal-future-horizon",
    title: "极简未来光浪地平线",
    category: "科技AI",
    src: "/media/ppt/minimal-future-horizon.png",
    tags: ["未来", "规划", "演进", "愿景", "致谢", "总结", "路线", "里程碑", "极简", "展望"],
    suitableLayouts: ["hero-image", "cover", "section-divider", "split-visual"],
    description: "适合未来演进路线、总结升华与致谢尾页氛围配图",
  },
];

export const PPT_DIAGRAM_CATALOG: PptDiagramMeta[] = [
  {
    id: "architecture-layers",
    label: "分层架构拓扑图",
    description: "4 层端云协同 / 分层解耦技术架构矢量图",
    tags: ["架构", "系统", "工程", "后端", "解耦", "模块"],
  },
  {
    id: "flywheel-loop",
    label: "业务/数据闭环飞轮",
    description: "四节点正反馈闭环增长与持续演进模型",
    tags: ["闭环", "飞轮", "增长", "商业", "迭代", "生态", "复盘"],
  },
  {
    id: "workflow-pipeline",
    label: "多步智能流水线",
    description: "端到端 Agent 工作流 / 检索生成管道示意图",
    tags: ["工作流", "Agent", "RAG", "流程", "管道", "链路", "步骤"],
  },
  {
    id: "neural-network",
    label: "多模态融合节点图",
    description: "多源输入→特征融合→推理决策矢量网络图",
    tags: ["多模态", "AI", "视觉", "语音", "模型", "算法", "融合"],
  },
  {
    id: "shield-security",
    label: "双向安全护栏矩阵",
    description: "输入过滤 + 脱敏隔离 + 输出合规审计防护图",
    tags: ["安全", "隐私", "脱敏", "防注入", "合规", "风险", "可信"],
  },
  {
    id: "growth-rocket",
    label: "阶段跃迁增长曲线",
    description: "从试点验证到规模化落地的阶梯式演进图示",
    tags: ["路线", "规划", "演进", "商业", "市场", "前景", "趋势"],
  },
];

export const PPT_ASSET_BY_ID: Record<string, PptStockAssetMeta> = Object.fromEntries(
  PPT_VISUAL_ASSETS.map((a) => [a.id, a])
);

/**
 * Resolve a slide's visual asset deterministically so slides NEVER show broken images.
 * Priority: explicit user upload dataUrl -> explicit valid stock assetId -> explicit imageUrl
 * -> semantic keyword match across 12 curated original assets (respecting usedAssetIds to avoid repetition).
 */
export function resolveSlideVisual(
  slide: Pick<PptSlideItem, "title" | "subtitle" | "bullets" | "layout" | "visual" | "eyebrow">,
  usedAssetIds?: Set<string>
): {
  kind: SlideVisualSlot["kind"];
  imageUrl?: string;
  assetId?: string;
  diagramType?: SlideDiagramType;
  caption?: string;
  position: NonNullable<SlideVisualSlot["position"]>;
} {
  const visual = slide.visual;
  const defaultPosition: NonNullable<SlideVisualSlot["position"]> =
    slide.layout === "hero-image" ? "background" : visual?.position || "right";

  if (visual?.kind === "none") {
    return { kind: "none", position: defaultPosition };
  }

  if (visual?.kind === "upload" && visual.imageUrl) {
    return {
      kind: "upload",
      imageUrl: visual.imageUrl,
      caption: visual.caption,
      position: defaultPosition,
    };
  }

  if (visual?.kind === "diagram") {
    const diagramType = visual.diagramType || matchDiagramForText(`${slide.title} ${slide.subtitle}`);
    return {
      kind: "diagram",
      diagramType,
      caption: visual.caption,
      position: defaultPosition,
    };
  }

  if (visual?.assetId && PPT_ASSET_BY_ID[visual.assetId]) {
    const asset = PPT_ASSET_BY_ID[visual.assetId];
    return {
      kind: "stock",
      assetId: asset.id,
      imageUrl: asset.src,
      caption: visual.caption || asset.title,
      position: defaultPosition,
    };
  }

  if (visual?.imageUrl && (visual.imageUrl.startsWith("/media/") || visual.imageUrl.startsWith("data:image/"))) {
    return {
      kind: visual.imageUrl.startsWith("data:image/") ? "upload" : "stock",
      imageUrl: visual.imageUrl,
      caption: visual.caption,
      position: defaultPosition,
    };
  }

  // Semantic keyword match against curated 12-asset library
  const corpus = [
    slide.eyebrow || "",
    slide.title || "",
    slide.subtitle || "",
    ...(slide.bullets || []).slice(0, 3),
  ]
    .join(" ")
    .toLowerCase();

  let bestAsset = PPT_VISUAL_ASSETS[0];
  let bestScore = -1;

  for (const asset of PPT_VISUAL_ASSETS) {
    let score = 0;
    for (const tag of asset.tags) {
      if (corpus.includes(tag.toLowerCase())) score += 3;
    }
    if (asset.suitableLayouts.includes(slide.layout)) score += 1.2;
    if (usedAssetIds?.has(asset.id)) score -= 4.5;
    if (score > bestScore) {
      bestScore = score;
      bestAsset = asset;
    }
  }

  if (usedAssetIds) usedAssetIds.add(bestAsset.id);

  return {
    kind: "stock",
    assetId: bestAsset.id,
    imageUrl: bestAsset.src,
    caption: visual?.caption || bestAsset.title,
    position: defaultPosition,
  };
}

export function matchDiagramForText(text: string): SlideDiagramType {
  const lower = text.toLowerCase();
  let best: SlideDiagramType = "architecture-layers";
  let bestScore = -1;
  for (const item of PPT_DIAGRAM_CATALOG) {
    let score = 0;
    for (const t of item.tags) {
      if (lower.includes(t.toLowerCase())) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item.id;
    }
  }
  return best;
}

/**
 * Compresses a user-uploaded screenshot/image file client-side via Canvas
 * so it remains sharp for 16:9 presentation & .pptx export while staying ~60-140KB
 * (never overflowing browser localStorage 5MB quota).
 */
export function compressImageFileToDataUrl(
  file: File,
  maxEdge = 1280,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      const img = new Image();
      img.onerror = () => reject(new Error("解析图片尺寸失败"));
      img.onload = () => {
        const { width, height } = img;
        const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve(compressed);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

/** Compact summary passed into LLM prompts so the model picks real asset IDs */
export function buildVisualCatalogPromptDigest(): string {
  const stocks = PPT_VISUAL_ASSETS.map(
    (a) => `- ${a.id}（${a.title}）：${a.description}`
  ).join("\n");
  const diagrams = PPT_DIAGRAM_CATALOG.map(
    (d) => `- ${d.id}（${d.label}）：${d.description}`
  ).join("\n");
  return `可用内置高清场景图库 assetId：\n${stocks}\n\n可用主题同色矢量信息图 diagramType：\n${diagrams}`;
}
