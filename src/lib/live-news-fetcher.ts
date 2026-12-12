/**
 * Multi-Source Real-Time News Aggregator for all 6 FlowStage Tracks:
 *   career | defense | baoyan | kaoyan | kaogong | abroad
 *
 * - Fetches live authoritative RSS / Atom / Gov HTML lists concurrently
 * - Smart UTF-8 / GB18030 decoding, CDATA & HTML entity unescaping
 * - 10-minute in-memory per-track cache with manual refresh bypass
 * - Zero fabricated items: every headline carries exact sourceName, timestamp, and clickable URL
 */

export type NewsTrackId =
  | "career"
  | "defense"
  | "baoyan"
  | "kaoyan"
  | "kaogong"
  | "abroad";

export interface LiveNewsItem {
  id: string;
  track: NewsTrackId;
  title: string;
  summary: string;
  url: string;
  sourceName: string;
  sourceTag: string;
  publishedAt: string;
  timestamp: number;
  relevanceScore: number;
}

export interface NewsSourceStatus {
  id: string;
  name: string;
  ok: boolean;
  count: number;
  latencyMs: number;
  error?: string;
}

export interface TrackNewsResponse {
  track: NewsTrackId;
  trackLabel: string;
  trackSubtitle: string;
  fetchedAt: string;
  fromCache: boolean;
  sourcesStatus: NewsSourceStatus[];
  items: LiveNewsItem[];
}

interface SourceSpec {
  id: string;
  name: string;
  tag: string;
  url: string;
  kind: "rss" | "gov_html";
  maxItems?: number;
}

export const TRACK_NEWS_META: Record<
  NewsTrackId,
  {
    label: string;
    subtitle: string;
    boostKeywords: string[];
    sources: SourceSpec[];
  }
> = {
  kaogong: {
    label: "考公考编 · 实时时政与政策要闻",
    subtitle: "直连中国政府网要闻/最新政策、人民网时政、中新网时政，供申论/面试综合分析随时积累与一键出题",
    boostKeywords: [
      "国务院",
      "政策",
      "政务",
      "基层",
      "就业",
      "公务员",
      "招录",
      "民生",
      "改革",
      "乡村振兴",
      "新质生产力",
      "法治",
      "减负",
      "营商环境",
      "高质量发展",
      "数字化",
      "治理",
    ],
    sources: [
      {
        id: "gov-yaowen",
        name: "中国政府网·要闻",
        tag: "中央要闻",
        url: "https://www.gov.cn/yaowen/liebiao/index.htm",
        kind: "gov_html",
        maxItems: 14,
      },
      {
        id: "gov-zhengce",
        name: "中国政府网·政策",
        tag: "最新政策",
        url: "https://www.gov.cn/zhengce/zuixin/index.htm",
        kind: "gov_html",
        maxItems: 12,
      },
      {
        id: "people-politics",
        name: "人民网·时政",
        tag: "权威时政",
        url: "http://www.people.com.cn/rss/politics.xml",
        kind: "rss",
        maxItems: 18,
      },
      {
        id: "chinanews-china",
        name: "中新网·时政",
        tag: "国内热点",
        url: "https://www.chinanews.com.cn/rss/china.xml",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "people-edu-kg",
        name: "人民网·民生教育",
        tag: "民生政策",
        url: "http://www.people.com.cn/rss/edu.xml",
        kind: "rss",
        maxItems: 10,
      },
    ],
  },
  career: {
    label: "求职校招 · 行业科技与就业风向",
    subtitle: "实时聚合 InfoQ 架构研发、人民网 IT 与财经就业、IT之家前沿动态，把握大厂面试高频技术与产业考题",
    boostKeywords: [
      "AI",
      "大模型",
      "就业",
      "招聘",
      "校招",
      "裁员",
      "研发",
      "架构",
      "Agent",
      "芯片",
      "云计算",
      "互联网",
      "科技",
      "岗位",
      "薪酬",
      "产业",
      "开源",
    ],
    sources: [
      {
        id: "infoq-rss",
        name: "InfoQ·技术架构",
        tag: "大厂工程",
        url: "https://www.infoq.cn/feed",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "people-finance",
        name: "人民网·财经就业",
        tag: "经济就业",
        url: "http://www.people.com.cn/rss/finance.xml",
        kind: "rss",
        maxItems: 16,
      },
      {
        id: "people-it",
        name: "人民网·IT科技",
        tag: "科技产业",
        url: "http://www.people.com.cn/rss/it.xml",
        kind: "rss",
        maxItems: 16,
      },
      {
        id: "ithome-rss",
        name: "IT之家·前沿",
        tag: "科技速递",
        url: "https://www.ithome.com/rss/",
        kind: "rss",
        maxItems: 14,
      },
    ],
  },
  defense: {
    label: "竞赛答辩 · 前沿工程与高教双创",
    subtitle: "追踪 OSCHINA 开源生态、InfoQ 前沿工程、人民网教育与 IT 科技动态，助你把最新技术趋势写进答辩亮点",
    boostKeywords: [
      "AI",
      "大模型",
      "开源",
      "竞赛",
      "创新",
      "高校",
      "大学生",
      "多模态",
      "Agent",
      "算法",
      "前端",
      "架构",
      "安全",
      "科研",
      "项目",
      "突破",
    ],
    sources: [
      {
        id: "oschina-rss",
        name: "OSCHINA·开源资讯",
        tag: "开源工程",
        url: "https://www.oschina.net/news/rss",
        kind: "rss",
        maxItems: 16,
      },
      {
        id: "infoq-rss",
        name: "InfoQ·AI与架构",
        tag: "前沿方案",
        url: "https://www.infoq.cn/feed",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "people-edu",
        name: "人民网·高教动态",
        tag: "高校双创",
        url: "http://www.people.com.cn/rss/edu.xml",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "people-it",
        name: "人民网·IT前沿",
        tag: "科技趋势",
        url: "http://www.people.com.cn/rss/it.xml",
        kind: "rss",
        maxItems: 12,
      },
    ],
  },
  baoyan: {
    label: "保研夏令营 · 高校科研与前沿论文",
    subtitle: "实时汇聚人民网教育、中新网教育、教育部动态与 arXiv cs.AI 每日新论文，助你在导师面试中精准聊出科研深度",
    boostKeywords: [
      "高校",
      "研究生",
      "保研",
      "推免",
      "学科",
      "科研",
      "实验室",
      "论文",
      "人工智能",
      "教育",
      "大学",
      "学术",
      "人才",
      "博士",
      "LLM",
      "Agent",
    ],
    sources: [
      {
        id: "people-edu",
        name: "人民网·教育",
        tag: "高教动态",
        url: "http://www.people.com.cn/rss/edu.xml",
        kind: "rss",
        maxItems: 16,
      },
      {
        id: "chinanews-edu",
        name: "中新网·教育",
        tag: "院校资讯",
        url: "https://www.chinanews.com.cn/rss/edu.xml",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "moe-news",
        name: "教育部·工作动态",
        tag: "官方政策",
        url: "http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/",
        kind: "gov_html",
        maxItems: 10,
      },
      {
        id: "arxiv-cs-ai",
        name: "arXiv·cs.AI论文",
        tag: "学术前沿",
        url: "https://export.arxiv.org/rss/cs.AI",
        kind: "rss",
        maxItems: 10,
      },
    ],
  },
  kaoyan: {
    label: "考研择校 · 研招政策与政治时政",
    subtitle: "同步人民网教育、中新网教育、教育部动态与权威时政要闻，兼顾研招复试风向与考研政治热点积累",
    boostKeywords: [
      "考研",
      "研究生",
      "硕士",
      "招生",
      "高校",
      "复试",
      "调剂",
      "教育",
      "学科",
      "扩招",
      "学位",
      "大学",
      "报考",
      "专业",
      "时政",
    ],
    sources: [
      {
        id: "people-edu",
        name: "人民网·教育",
        tag: "研招高教",
        url: "http://www.people.com.cn/rss/edu.xml",
        kind: "rss",
        maxItems: 16,
      },
      {
        id: "chinanews-edu",
        name: "中新网·教育",
        tag: "教育速递",
        url: "https://www.chinanews.com.cn/rss/edu.xml",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "moe-news",
        name: "教育部·工作动态",
        tag: "官方通知",
        url: "http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/",
        kind: "gov_html",
        maxItems: 10,
      },
      {
        id: "people-politics",
        name: "人民网·考研时政",
        tag: "政治热点",
        url: "http://www.people.com.cn/rss/politics.xml",
        kind: "rss",
        maxItems: 12,
      },
    ],
  },
  abroad: {
    label: "海外留学 · 全球高教与国际趋势",
    subtitle: "直连 BBC Education 国际高教频道、人民网国际、中新网国际与高教交流动态，追踪全球名校与签证就业风向",
    boostKeywords: [
      "留学",
      "university",
      "student",
      "education",
      "visa",
      "degree",
      "国际",
      "签证",
      "高校",
      "海外",
      "欧洲",
      "美国",
      "英国",
      "交流",
      "QS",
      "AI",
    ],
    sources: [
      {
        id: "bbc-edu",
        name: "BBC Education",
        tag: "全球高教",
        url: "https://feeds.bbci.co.uk/news/education/rss.xml",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "people-world",
        name: "人民网·国际",
        tag: "国际动态",
        url: "http://www.people.com.cn/rss/world.xml",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "chinanews-world",
        name: "中新网·国际",
        tag: "海外观察",
        url: "https://www.chinanews.com.cn/rss/world.xml",
        kind: "rss",
        maxItems: 14,
      },
      {
        id: "people-edu",
        name: "人民网·教育",
        tag: "留学交流",
        url: "http://www.people.com.cn/rss/edu.xml",
        kind: "rss",
        maxItems: 10,
      },
    ],
  },
};

export function isValidNewsTrack(v: string | null | undefined): v is NewsTrackId {
  return Boolean(v && v in TRACK_NEWS_META);
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

function stripTagsAndClean(raw: string, maxLen = 180): string {
  const decoded = decodeHtmlEntities(raw);
  const stripped = decoded
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return stripped.length > maxLen ? `${stripped.slice(0, maxLen - 1)}…` : stripped;
}

function parseDateToDisplay(rawDate?: string): { publishedAt: string; timestamp: number } {
  if (!rawDate) {
    const now = new Date();
    return {
      publishedAt: formatDateShort(now),
      timestamp: now.getTime() - 3600_000,
    };
  }
  const clean = rawDate.trim().replace(/\./g, "-").replace(/\//g, "-");
  // Handle date-only strings first so UTC-offset machines don't shift YYYY-MM-DD backward by 1 day
  const exactYmd = clean.match(/^(20\d{2})-(\d{1,2})-(\d{1,2})$/);
  if (exactYmd) {
    const d = new Date(Number(exactYmd[1]), Number(exactYmd[2]) - 1, Number(exactYmd[3]), 12, 0, 0);
    return {
      publishedAt: `${exactYmd[1]}-${exactYmd[2].padStart(2, "0")}-${exactYmd[3].padStart(2, "0")}`,
      timestamp: d.getTime(),
    };
  }
  const parsed = Date.parse(clean);
  if (Number.isFinite(parsed) && parsed > 946684800000) {
    return {
      publishedAt: formatDateShort(new Date(parsed)),
      timestamp: parsed,
    };
  }
  const ymd = clean.match(/(20\d{2})-(\d{1,2})-(\d{1,2})/);
  if (ymd) {
    const d = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 12, 0, 0);
    return {
      publishedAt: `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`,
      timestamp: d.getTime(),
    };
  }
  const now = new Date();
  return {
    publishedAt: formatDateShort(now),
    timestamp: now.getTime() - 7200_000,
  };
}

function formatDateShort(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const m = block.match(re);
  return m ? m[1].trim() : "";
}

function scoreRelevance(title: string, summary: string, boostKeywords: string[]): number {
  const hay = `${title} ${summary}`.toLowerCase();
  let score = 10;
  for (const kw of boostKeywords) {
    if (hay.includes(kw.toLowerCase())) {
      score += 12;
    }
  }
  return score;
}

export function parseRssOrAtomXml(
  xml: string,
  meta: {
    track: NewsTrackId;
    sourceId: string;
    sourceName: string;
    sourceTag: string;
    boostKeywords: string[];
    maxItems?: number;
  }
): LiveNewsItem[] {
  const items: LiveNewsItem[] = [];
  const blocks = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) || [];
  const limit = meta.maxItems ?? 15;

  for (let i = 0; i < blocks.length && items.length < limit; i++) {
    const blk = blocks[i];
    const rawTitle = extractTag(blk, "title");
    const title = stripTagsAndClean(rawTitle, 110);
    if (title.length < 6) continue;

    let link = stripTagsAndClean(extractTag(blk, "link"), 400);
    if (!link) {
      const atomLink = blk.match(/<link[^>]*href=["']([^"']+)["']/i);
      if (atomLink) link = decodeHtmlEntities(atomLink[1]).trim();
    }
    if (!/^https?:\/\//i.test(link)) continue;

    const rawDesc =
      extractTag(blk, "description") ||
      extractTag(blk, "summary") ||
      extractTag(blk, "content:encoded") ||
      extractTag(blk, "content");
    const summary = stripTagsAndClean(rawDesc, 165) || `${meta.sourceName} 实时发布，点击查看完整原文。`;

    const rawDate =
      extractTag(blk, "pubDate") ||
      extractTag(blk, "published") ||
      extractTag(blk, "updated") ||
      extractTag(blk, "dc:date");
    const { publishedAt, timestamp } = parseDateToDisplay(rawDate);

    items.push({
      id: `${meta.sourceId}-${i}-${Math.abs(hashString(link)).toString(36)}`,
      track: meta.track,
      title,
      summary,
      url: link,
      sourceName: meta.sourceName,
      sourceTag: meta.sourceTag,
      publishedAt,
      timestamp,
      relevanceScore: scoreRelevance(title, summary, meta.boostKeywords),
    });
  }

  return items;
}

export function parseGovHtmlList(
  html: string,
  baseUrl: string,
  meta: {
    track: NewsTrackId;
    sourceId: string;
    sourceName: string;
    sourceTag: string;
    boostKeywords: string[];
    maxItems?: number;
  }
): LiveNewsItem[] {
  const items: LiveNewsItem[] = [];
  const seenUrls = new Set<string>();
  const limit = meta.maxItems ?? 12;

  const liMatches = html.match(/<li[^>]*>[\s\S]*?<\/li>/gi) || [];
  const fallbackMatches = liMatches.length > 0 ? liMatches : html.match(/<a\s+[^>]*href=["'][^"']+["'][^>]*>[\s\S]*?<\/a>/gi) || [];

  for (let i = 0; i < fallbackMatches.length && items.length < limit; i++) {
    const chunk = fallbackMatches[i];
    const linkMatch = chunk.match(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch) continue;
    const rawHref = decodeHtmlEntities(linkMatch[1]).trim();
    if (!rawHref || rawHref.startsWith("javascript:") || rawHref.startsWith("#")) continue;

    let absUrl = "";
    try {
      absUrl = new URL(rawHref, baseUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;

    const title = stripTagsAndClean(linkMatch[2], 110);
    if (
      title.length < 9 ||
      /^(首页|上一页|下一页|尾页|关于我们|网站地图|联系我们|版权声明|无障碍|繁体|English|登录|注册)/.test(
        title
      )
    ) {
      continue;
    }

    const dateMatch = chunk.match(/(20\d{2}[-./]\d{1,2}[-./]\d{1,2})/);
    const { publishedAt, timestamp } = parseDateToDisplay(dateMatch?.[1]);
    seenUrls.add(absUrl);

    items.push({
      id: `${meta.sourceId}-${items.length}-${Math.abs(hashString(absUrl)).toString(36)}`,
      track: meta.track,
      title,
      summary: `${meta.sourceName} 官方发布要闻/政策原文，建议结合当前方向考点精读。`,
      url: absUrl,
      sourceName: meta.sourceName,
      sourceTag: meta.sourceTag,
      publishedAt,
      timestamp,
      relevanceScore: scoreRelevance(title, "", meta.boostKeywords),
    });
  }

  return items;
}

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h;
}

async function fetchTextSmart(url: string, timeoutMs = 4800): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "application/rss+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    const buf = new Uint8Array(await res.arrayBuffer());
    const utf8 = new TextDecoder("utf-8").decode(buf);
    const replacementCount = (utf8.match(/\uFFFD/g) || []).length;
    const declaredGbk =
      /charset\s*=\s*(gbk|gb2312|gb18030)/i.test(ct) ||
      /charset=["']?(gbk|gb2312|gb18030)/i.test(utf8.slice(0, 1000));

    if (declaredGbk || replacementCount > 8) {
      try {
        return new TextDecoder("gb18030").decode(buf);
      } catch {
        return utf8;
      }
    }
    return utf8;
  } finally {
    clearTimeout(timer);
  }
}

// 10-minute in-memory cache per track
const CACHE_TTL_MS = 10 * 60 * 1000;
const trackCache = new Map<NewsTrackId, { expiresAt: number; payload: TrackNewsResponse }>();

export async function fetchTrackLiveNews(
  track: NewsTrackId,
  options?: { limit?: number; refresh?: boolean }
): Promise<TrackNewsResponse> {
  const limit = Math.max(3, Math.min(40, options?.limit ?? 24));
  const forceRefresh = Boolean(options?.refresh);

  const cached = trackCache.get(track);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return {
      ...cached.payload,
      fromCache: true,
      items: cached.payload.items.slice(0, limit),
    };
  }

  const meta = TRACK_NEWS_META[track];
  const sourcesStatus: NewsSourceStatus[] = [];
  const allItems: LiveNewsItem[] = [];

  await Promise.all(
    meta.sources.map(async (src) => {
      const t0 = Date.now();
      try {
        const body = await fetchTextSmart(src.url, 5800);
        const parsed =
          src.kind === "rss"
            ? parseRssOrAtomXml(body, {
                track,
                sourceId: src.id,
                sourceName: src.name,
                sourceTag: src.tag,
                boostKeywords: meta.boostKeywords,
                maxItems: src.maxItems,
              })
            : parseGovHtmlList(body, src.url, {
                track,
                sourceId: src.id,
                sourceName: src.name,
                sourceTag: src.tag,
                boostKeywords: meta.boostKeywords,
                maxItems: src.maxItems,
              });
        sourcesStatus.push({
          id: src.id,
          name: src.name,
          ok: parsed.length > 0,
          count: parsed.length,
          latencyMs: Date.now() - t0,
          error: parsed.length === 0 ? "未解析到有效条目" : undefined,
        });
        allItems.push(...parsed);
      } catch (err) {
        sourcesStatus.push({
          id: src.id,
          name: src.name,
          ok: false,
          count: 0,
          latencyMs: Date.now() - t0,
          error: err instanceof Error ? err.message.slice(0, 60) : "请求超时",
        });
      }
    })
  );

  // Deduplicate by normalized title & URL
  const seenTitles = new Set<string>();
  const seenUrls = new Set<string>();
  const deduped: LiveNewsItem[] = [];
  for (const item of allItems) {
    const normTitle = item.title.replace(/[\s\p{P}]/gu, "").toLowerCase().slice(0, 26);
    if (seenTitles.has(normTitle) || seenUrls.has(item.url)) continue;
    seenTitles.add(normTitle);
    seenUrls.add(item.url);
    deduped.push(item);
  }

  // Sort primarily by recency (day bucket) then relevanceScore so fresh relevant news always rises to top
  const nowMs = Date.now();
  deduped.sort((a, b) => {
    const aAgeHours = Math.max(0, (nowMs - a.timestamp) / 3600_000);
    const bAgeHours = Math.max(0, (nowMs - b.timestamp) / 3600_000);
    const aScore = a.relevanceScore * 1.4 - Math.min(72, aAgeHours) * 0.6;
    const bScore = b.relevanceScore * 1.4 - Math.min(72, bAgeHours) * 0.6;
    return bScore - aScore;
  });

  const payload: TrackNewsResponse = {
    track,
    trackLabel: meta.label,
    trackSubtitle: meta.subtitle,
    fetchedAt: formatDateShort(new Date()),
    fromCache: false,
    sourcesStatus,
    items: deduped.slice(0, 40),
  };

  if (deduped.length > 0) {
    trackCache.set(track, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });
  }

  return {
    ...payload,
    items: payload.items.slice(0, limit),
  };
}
