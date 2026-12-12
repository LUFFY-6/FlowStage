/**
 * Single-job page validator & JD noise cleaner for Career Job Radar.
 * Rejects company homepages / search list pages and strips Nowcoder / BOSS / Zhaopin / Shixiseng
 * footers, copyright notices, report prompts, and login walls before JD matching.
 */

const NON_JOB_URL_PATTERNS = [
  /\/(company|enterprise|gongsi|org)\b(?!.*\/(job|position|detail|campus-job|intern))/i,
  /\/(search|list|index|home)\b/i,
  /nowcoder\.com\/jobs\/company\b/i,
  /nowcoder\.com\/enterprise\b/i,
  /zhipin\.com\/gongsi\b/i,
];

const NON_JOB_TITLE_PATTERNS = [
  /^(企业主页|公司主页|公司介绍|招聘首页|校园招聘首页|热招职位列表)$/,
  /(企业主页|公司简介|在招职位列表|招聘官网首页)/,
];

const JD_SECTION_STOP_MARKERS = [
  "关于牛客",
  "牛客网版权所有",
  "牛客网提醒",
  "违法和不良信息举报",
  "如遇无效、虚假、诈骗信息",
  "如遇收费",
  "谨防受骗",
  "举报该职位",
  "立即举报",
  "相似职位",
  "推荐职位",
  "看了该职位的人还看了",
  "下载牛客APP",
  "扫码下载APP",
  "京ICP备",
  "京公网安备",
  "沪ICP备",
  "粤ICP备",
  "浙ICP备",
  "Copyright ©",
  "All Rights Reserved",
];

const NOISE_LINE_PATTERNS = [
  /^(关于我们|联系我们|加入我们|意见反馈|隐私政策|用户协议|商务合作|帮助中心|企业服务|下载\s*APP|扫码下载|立即登录|注册\/登录)$/i,
  /(京|沪|粤|浙|苏|川|鄂)ICP备\d+号/i,
  /公网安备\s*\d+号/,
  /copyright\s*©|版权所有|all rights reserved/i,
  /(举报|投诉|防骗|谨防受骗|严禁用人单位|扣押求职者证件|收取费用)/,
  /(下载牛客|牛客app|关注公众号|微信扫码|打开微信)/i,
  /^(投递简历|立即沟通|收藏职位|分享职位|查看更多职位|展开全部)$/,
];

export function isSingleJobDetailPage(params: {
  url?: string;
  title?: string;
  jd?: string;
}): { ok: boolean; reason?: string } {
  const url = (params.url || "").trim();
  const title = (params.title || "").trim();
  const jd = (params.jd || "").trim();

  if (url && NON_JOB_URL_PATTERNS.some((re) => re.test(url))) {
    return {
      ok: false,
      reason:
        "检测到当前链接为企业主页或岗位列表页，请点进单个具体岗位详情页后再采集。",
    };
  }

  if (title && NON_JOB_TITLE_PATTERNS.some((re) => re.test(title))) {
    return {
      ok: false,
      reason:
        "当前页面标题属于企业主页/列表页而非单岗位详情，请打开具体职位页面后再采集。",
    };
  }

  const hasJobSignal =
    /(岗位职责|职位描述|任职要求|岗位要求|工作内容|职位亮点|加分项|responsibilities|requirements|qualifications)/i.test(
      jd
    );
  if (
    !hasJobSignal &&
    /(企业简介|公司规模|融资阶段|在招岗位\s*\d+|热招职位)/i.test(jd) &&
    jd.length < 400
  ) {
    return {
      ok: false,
      reason:
        "页面正文仅包含企业介绍而缺少岗位职责与任职要求，请进入具体岗位详情页采集。",
    };
  }

  return { ok: true };
}

export function cleanJobDescription(rawJd: string): string {
  if (!rawJd) return "";
  let text = rawJd.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ");

  // Cut off everything starting from the earliest footer / boilerplate stop marker
  let earliestCut = text.length;
  for (const marker of JD_SECTION_STOP_MARKERS) {
    const idx = text.indexOf(marker);
    if (idx > 40 && idx < earliestCut) {
      earliestCut = idx;
    }
  }
  text = text.slice(0, earliestCut);

  // Filter noisy lines (navigation, report prompts, copyright, login buttons)
  const cleanedLines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      if (NOISE_LINE_PATTERNS.some((re) => re.test(line))) return false;
      return true;
    });

  // Deduplicate adjacent repeated lines
  const deduped: string[] = [];
  for (const line of cleanedLines) {
    if (deduped[deduped.length - 1] !== line) {
      deduped.push(line);
    }
  }

  return deduped.join("\n").trim();
}
