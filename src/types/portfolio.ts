export type WorkCategory = "resume" | "ppt" | "script";

export interface WorkSlidePreview {
  title: string;
  bullets: string[];
  budgetSeconds: number;
  imageUrl?: string;
}

export interface PortfolioWork {
  id: string;
  track?: "career" | "defense" | "baoyan" | "kaoyan" | "kaogong" | "abroad";
  category: WorkCategory;
  title: string;
  subtitle: string;
  source: "workshop" | "uploaded";
  fileName?: string;
  fileFormat?: string;
  updatedAt: string;
  extractedText: string;
  highlights: string[];
  slides?: WorkSlidePreview[];
  pdfDataUrl?: string;
  originalObjectUrl?: string;
}

export const WORK_CATEGORY_META: Record<
  WorkCategory,
  { label: string; shortLabel: string; stageLabel: string; hint: string }
> = {
  resume: {
    label: "简历作品",
    shortLabel: "简历",
    stageLabel: "简历深挖模拟面试",
    hint: "支持站内 A4 简历或上传 PDF / Word / Markdown 简历",
  },
  ppt: {
    label: "答辩 PPT 课件",
    shortLabel: "PPT",
    stageLabel: "PPT 大屏控时答辩",
    hint: "支持站内 16:9 PPT 或上传 PDF / PPTX / 图片幻灯片",
  },
  script: {
    label: "演讲稿与文档",
    shortLabel: "讲稿",
    stageLabel: "脱稿演讲与提词训练",
    hint: "支持 3 分钟自我介绍、路演逐字稿、论文摘要等文档",
  },
};
