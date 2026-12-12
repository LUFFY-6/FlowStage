export type DataSourceType =
  | "official"
  | "third_party"
  | "rule_estimate"
  | "demo_sample"
  | "pending_verification";

export const DATA_SOURCE_META: Record<
  DataSourceType,
  {
    label: string;
    badgeVariant: "emerald" | "amber" | "sky" | "default";
    shortDesc: string;
  }
> = {
  official: {
    label: "官方原值",
    badgeVariant: "emerald",
    shortDesc: "来自院校或官方机构公开页面，附年份、适用对象与原始链接",
  },
  third_party: {
    label: "第三方整理",
    badgeVariant: "amber",
    shortDesc: "来自公开的第三方考研资料，报考前请核对招生单位的当年公告",
  },
  rule_estimate: {
    label: "规则估算",
    badgeVariant: "amber",
    shortDesc: "基于公开条件与规则计算，已列出计算依据，非官方录取结论",
  },
  demo_sample: {
    label: "演示示例",
    badgeVariant: "sky",
    shortDesc: "用于功能演示的示例条目，请替换为个人真实材料或官方公告",
  },
  pending_verification: {
    label: "待核验",
    badgeVariant: "default",
    shortDesc: "暂无已核验官方来源，不参与硬性资格判定、历史曲线或录取结论",
  },
};
