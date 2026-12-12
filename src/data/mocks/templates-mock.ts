export type ResumeSkin = "minimal-single" | "dense-two-col" | "academic-clean";

export const RESUME_SKINS: {
  id: ResumeSkin;
  label: string;
  desc: string;
}[] = [
  {
    id: "minimal-single",
    label: "极简技术单栏",
    desc: "ATS 机筛通过率最高，视觉扫描路径清晰",
  },
  {
    id: "dense-two-col",
    label: "高密度双栏",
    desc: "左栏技能荣誉 + 右栏深度项目，信息密度高",
  },
  {
    id: "academic-clean",
    label: "学术严谨风",
    desc: "经典分割线排版，适合保研夏令营与算法岗",
  },
];
