import type { WorkflowTrack } from "@/lib/flowstage-store";

export type ResumeMode = "career" | "academic" | "abroad-cv";

export interface ResumeModeMeta {
  id: ResumeMode;
  label: string;
  shortLabel: string;
  pageTitle: string;
  alignTabLabel: string;
  stageBtnLabel: string;
  guidanceBanner: string;
  aiActionLabel?: string;
}

export const RESUME_MODE_META: Record<ResumeMode, ResumeModeMeta> = {
  career: {
    id: "career",
    label: "求职工程简历",
    shortLabel: "求职版",
    pageTitle: "简历工坊 · 求职冲刺模式",
    alignTabLabel: "② 岗位 JD 对齐",
    stageBtnLabel: "带简历去模拟面试",
    guidanceBanner:
      "求职模式：突出实习/项目 STAR 量化成果、大厂技术关键词与岗位 JD 精准匹配。",
  },
  academic: {
    id: "academic",
    label: "保研 / 考研学术简历",
    shortLabel: "学术版",
    pageTitle: "简历工坊 · 学术复试模式",
    alignTabLabel: "② 院校 / 导师方向对齐",
    stageBtnLabel: "带简历去复试模拟",
    guidanceBanner:
      "填写成绩与排名、外语证明及本人完成的研究工作。",
    aiActionLabel: "AI 润色学术简历（另存副本）",
  },
  "abroad-cv": {
    id: "abroad-cv",
    label: "留学标准英文 CV",
    shortLabel: "英文 CV",
    pageTitle: "Resume Studio · English Academic CV",
    alignTabLabel: "② 海外项目要求对齐",
    stageBtnLabel: "去海外英文模拟面",
    guidanceBanner:
      "英文 CV 按教育背景、研究项目和相关经历组织。提交前请核对目标项目的格式要求。",
    aiActionLabel: "AI 一键转地道英文 CV（另存副本）",
  },
};

export function resolveDefaultResumeMode(track: WorkflowTrack): ResumeMode {
  if (track === "abroad") return "abroad-cv";
  if (track === "baoyan" || track === "kaoyan") return "academic";
  return "career";
}
