import { NextResponse } from "next/server";
import type { KaogongExamType, KaogongPosition } from "@/data/kaogong-data";

export interface LiveChannelStat {
  name: string;
  url: string;
  count: number;
}

const PROVINCE_META: Record<string, { py: string; huatu: string }> = {
  北京: { py: "beijing", huatu: "bj" },
  上海: { py: "shanghai", huatu: "sh" },
  天津: { py: "tianjin", huatu: "tj" },
  重庆: { py: "chongqing", huatu: "cq" },
  广东: { py: "guangdong", huatu: "gd" },
  江苏: { py: "jiangsu", huatu: "js" },
  浙江: { py: "zhejiang", huatu: "zj" },
  四川: { py: "sichuan", huatu: "sc" },
  湖北: { py: "hubei", huatu: "hb" },
  河南: { py: "henan", huatu: "ha" },
  山东: { py: "shandong", huatu: "sd" },
  陕西: { py: "shaanxi", huatu: "sn" },
  福建: { py: "fujian", huatu: "fj" },
  辽宁: { py: "liaoning", huatu: "ln" },
  湖南: { py: "hunan", huatu: "hn" },
  安徽: { py: "anhui", huatu: "ah" },
  河北: { py: "hebei", huatu: "he" },
  山西: { py: "shanxi", huatu: "sx" },
  江西: { py: "jiangxi", huatu: "jx" },
  吉林: { py: "jilin", huatu: "jl" },
  黑龙江: { py: "heilongjiang", huatu: "hlj" },
  云南: { py: "yunnan", huatu: "yn" },
  贵州: { py: "guizhou", huatu: "gz" },
  广西: { py: "guangxi", huatu: "gx" },
  海南: { py: "hainan", huatu: "hi" },
  甘肃: { py: "gansu", huatu: "gs" },
  青海: { py: "qinghai", huatu: "qh" },
  宁夏: { py: "ningxia", huatu: "nx" },
  新疆: { py: "xinjiang", huatu: "xj" },
  内蒙古: { py: "neimenggu", huatu: "nmg" },
  西藏: { py: "xizang", huatu: "xz" },
};

function isSafePublicHttpUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith(".local")
    ) {
      return null;
    }
    return u;
  } catch {
    return null;
  }
}

async function fetchHtmlSmart(url: string, timeoutMs = 7500): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const ct = res.headers.get("content-type") || "";
    const utf8 = new TextDecoder("utf-8").decode(buf);
    const useGbk =
      /gbk|gb2312|gb18030/i.test(ct) ||
      /charset=["']?gb/i.test(utf8.slice(0, 1200));
    return useGbk ? new TextDecoder("gb18030").decode(buf) : utf8;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

function decodeEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&middot;/gi, "·")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#\d+;/g, "")
    .replace(/^[^<>]*["']>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtmlToCleanText(html: string): { title: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = decodeEntities((titleMatch?.[1] || "").replace(/<[^>]+>/g, ""));

  const bodyOnly = decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
      .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
      .replace(/<header[\s\S]*?<\/header>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  );

  return { title, text: bodyOnly };
}

function detectRegion(text: string, fallback = "全国多省"): string {
  for (const r of Object.keys(PROVINCE_META)) {
    if (text.includes(r)) return r;
  }
  if (/深圳|广州|珠海|东莞|佛山|惠州|韶关|河源|湛江|汕头/.test(text)) return "广东";
  if (/南京|苏州|无锡|常州|南通|盐城|扬州|徐州|连云港/.test(text)) return "江苏";
  if (/杭州|宁波|温州|嘉兴|绍兴|台州|金华|湖州/.test(text)) return "浙江";
  if (/成都|绵阳|雅安|攀枝花|内江|凉山|乐山|德阳/.test(text)) return "四川";
  if (/武汉|宜昌|襄阳|荆州|黄石|十堰/.test(text)) return "湖北";
  if (/郑州|洛阳|新乡|开封|南阳|安阳|许昌/.test(text)) return "河南";
  if (/济南|青岛|烟台|潍坊|临沂|威海|济宁/.test(text)) return "山东";
  if (/西安|咸阳|宝鸡|渭南|延安|榆林/.test(text)) return "陕西";
  return fallback;
}

function inferMajorFromTitle(title: string): string {
  if (/计算机|信息|网络|数据|软件|人工智能|数字/.test(title))
    return "计算机类 / 电子信息类（详见原公告）";
  if (/财务|会计|审计|统计|金融|经济|税务|财政/.test(title))
    return "财会审计 / 经济金融 / 统计类（详见原公告）";
  if (/法|法院|检察|调解|司法|公安|警|执法/.test(title))
    return "法学类 / 公安政法（详见原公告）";
  if (/医院|卫健|护理|医疗|药|临床|疾控|保健院|卫生院/.test(title))
    return "医学 / 药学 / 护理卫健类（详见原公告）";
  if (/教师|中学|小学|幼儿园|学院|大学|教育|辅导员|师范/.test(title))
    return "教育 / 师范 / 相关学科（详见原公告）";
  if (/水利|交通|住建|规划|环保|生态|林场|农|牧/.test(title))
    return "土木水利 / 农林生态类（详见原公告）";
  return "多专业招录（可点详情「抓取正文」查看专业要求）";
}

function extractOrgFromTitle(title: string): string {
  const cleaned = title
    .replace(/^20\d{2}年(?:度)?/, "")
    .replace(
      /(?:面向.*?|公开|第二批|第一批|第三批|补充)?(?:招聘|招录|选聘|引进|考核|考试|拟录用|面试).*$/,
      ""
    )
    .trim();
  return cleaned.length >= 4 ? cleaned.slice(0, 34) : title.slice(0, 34);
}

function extractHeadcount(text: string): number | undefined {
  const m = text.match(/[（(]?\s*(\d{1,4})\s*[人名]\s*[）)]?/);
  if (!m?.[1]) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function extractField(text: string, patterns: RegExp[]): string {
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) return m[1].trim().slice(0, 80);
  }
  return "";
}

const NOISE_LINK_RE =
  /(教材|真题|题本|讲义|押题|密卷|考点|网校|商城|旗舰店|购买|包邮|优惠|特惠|免费领|大礼包|VIP|会员|笔试班|面试班|系统班|冲刺班|精讲|名师|答疑|模拟卷|套卷|\d+本|全套|资料|题库|交流群|课程|图书|网课|培训|时政热点|每日一练|模考|直播|礼包|礼盒|备考指导|笔试大纲|真题解析|峰会|估分|排名|百科|预约|刷题|面试技巧|报考指导|报考条件|登录入口|怎么考|多少钱|工资待遇|提前学|1元|0元|免费学|试听|导学|冲刺|上岸|打卡|面授|协议|密训|题海|专项|领跑|起航|先导|速成|大纲解读|公告解读|职位分析|报考指南)/i;

const AD_OR_STORE_URL_RE =
  /(shop\.|book\.|mall\.|v\.huatu\.com|m\.huatu\.com|bm\.huatu\.com|t\.huatu\.com|htwx|\/z\/|\/zt\/|\/ziliao\/|\/tiku\/|\/course\/|\/goods\/|\/item\/|\/buy\/|wpa\.qq\.com|bbs\.)/i;

function isValidAnnouncementUrl(url: string): boolean {
  if (AD_OR_STORE_URL_RE.test(url)) return false;
  // Huatu: ONLY accept dated recruitment/announcement articles on www or provincial subdomains
  if (/huatu\.com/i.test(url)) {
    return /^https?:\/\/(www|[a-z]{2,3})\.huatu\.com\/202[4-9]\/\d{4}\/\d+\.html$/i.test(url);
  }
  // Shiyebian: ONLY accept recruitment detail articles (/xinxi/123456.html)
  if (/shiyebian\.net/i.test(url)) {
    return /^https?:\/\/www\.shiyebian\.net\/xinxi\/\d+\.html$/i.test(url);
  }
  // CPTA: ONLY accept official notices
  if (/cpta\.com\.cn/i.test(url)) {
    return /^https?:\/\/www\.cpta\.com\.cn\/(notice|examNotice|202[4-9])\/\d+\.html$/i.test(url);
  }
  return true;
}

async function scrapeChannel(opts: {
  feedUrl: string;
  baseUrl: string;
  sourceLabel: string;
  forcedExamType: KaogongExamType;
  fallbackRegion: string;
  maxItems: number;
  extraFilterRe?: RegExp;
}): Promise<{ items: KaogongPosition[]; stat: LiveChannelStat }> {
  const html = await fetchHtmlSmart(opts.feedUrl);
  if (!html) {
    return {
      items: [],
      stat: { name: opts.sourceLabel, url: opts.feedUrl, count: 0 },
    };
  }

  const results: KaogongPosition[] = [];
  const seen = new Set<string>();
  const nowLabel = new Date().toLocaleString("zh-CN", { hour12: false });

  for (const m of html.matchAll(/<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const rawHref = m[1].trim();
    const label = decodeEntities(m[2].replace(/<[^>]+>/g, ""));
    if (
      label.length < 10 ||
      label.length > 90 ||
      NOISE_LINK_RE.test(label) ||
      !/(招聘|招录|选聘|引进|职位表|公告|简章|公示|拟录用|面试名单|补录|调剂|选调|工作人员)/.test(
        label
      )
    ) {
      continue;
    }
    if (opts.extraFilterRe && !opts.extraFilterRe.test(label)) {
      continue;
    }
    if (
      rawHref.startsWith("javascript:") ||
      rawHref.startsWith("#") ||
      rawHref.includes("wpa.qq.com")
    ) {
      continue;
    }
    const resolvedUrl = rawHref.startsWith("http")
      ? rawHref
      : rawHref.startsWith("//")
      ? `https:${rawHref}`
      : `${opts.baseUrl}${rawHref.startsWith("/") ? "" : "/"}${rawHref}`;

    if (!isValidAnnouncementUrl(resolvedUrl)) continue;

    if (seen.has(resolvedUrl) || seen.has(label)) continue;
    seen.add(resolvedUrl);
    seen.add(label);

    const region = detectRegion(label, opts.fallbackRegion);
    const headcount = extractHeadcount(label);
    const org = extractOrgFromTitle(label);

    results.push({
      id: `live-${opts.forcedExamType}-${Buffer.from(resolvedUrl)
        .toString("base64")
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(-14)}`,
      examType: opts.forcedExamType,
      org,
      title: label,
      region,
      majorReq: inferMajorFromTitle(label),
      acceptsAnyMajor: /多专业招录/.test(inferMajorFromTitle(label)),
      degreeReq: /研究生|硕士|博士/.test(label) ? "硕士及以上" : "本科及以上",
      partyRequired: /党员/.test(label),
      freshGradOnly: /应届/.test(label),
      workExpReq: "详见原公告",
      headcount,
      scoreScale: "200分制",
      entryMin: 0,
      entryAvg: 0,
      entryMax: 0,
      scoreRangeNote: `实时拉取 · ${opts.sourceLabel}`,
      compRatio: "实时官网拉取",
      heatLevel: "适中",
      sourceType: "official",
      sourceUrl: resolvedUrl,
      sourceNote: `${opts.sourceLabel}（${nowLabel}）`,
      fetchedAt: nowLabel,
      highlights: [
        `来源频道：${opts.sourceLabel}`,
        ...(headcount ? [`公告拟招录人数：${headcount} 人`] : []),
        "点击下方「实时抓取公告正文」可直接提取该公告内的专业、学历与报名时间",
      ],
    });

    if (results.length >= opts.maxItems) break;
  }

  return {
    items: results,
    stat: { name: opts.sourceLabel, url: opts.feedUrl, count: results.length },
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: "live_search" | "inspect_detail" | "fetch_url";
      url?: string;
      region?: string;
      examType?: KaogongExamType | "全部";
      major?: string;
      keyword?: string;
    };

    // ==================== MODE 1: Strict Per-ExamType Live Search ====================
    if (body.action === "live_search") {
      const started = Date.now();
      const region = (body.region || "全部").trim();
      const examType = (body.examType || "全部").trim() as KaogongExamType | "全部";
      const major = (body.major || "").trim().toLowerCase();
      const keyword = (body.keyword || "").trim().toLowerCase();
      const fetchedAt = new Date().toLocaleString("zh-CN", { hour12: false });

      const meta = region !== "全部" ? PROVINCE_META[region] : undefined;
      const tasks: Promise<{ items: KaogongPosition[]; stat: LiveChannelStat }>[] = [];

      if (examType === "国考") {
        tasks.push(
          scrapeChannel({
            feedUrl: "https://www.huatu.com/guojia/",
            baseUrl: "https://www.huatu.com",
            sourceLabel: "华图国考招录频道",
            forcedExamType: "国考",
            fallbackRegion: region !== "全部" ? region : "全国多省",
            maxItems: 28,
          }),
          scrapeChannel({
            feedUrl: "http://www.cpta.com.cn/notice.html",
            baseUrl: "http://www.cpta.com.cn",
            sourceLabel: "中国人事考试网（官网）",
            forcedExamType: "国考",
            fallbackRegion: "全国多省",
            maxItems: 14,
          })
        );
      } else if (examType === "省考") {
        if (meta) {
          tasks.push(
            scrapeChannel({
              feedUrl: `https://${meta.huatu}.huatu.com/gwy/`,
              baseUrl: `https://${meta.huatu}.huatu.com`,
              sourceLabel: `华图${region}省考频道`,
              forcedExamType: "省考",
              fallbackRegion: region,
              maxItems: 36,
            })
          );
        } else {
          const provs: [string, string][] = [
            ["北京", "bj"],
            ["广东", "gd"],
            ["江苏", "js"],
            ["河南", "ha"],
            ["山东", "sd"],
            ["四川", "sc"],
          ];
          for (const [pName, code] of provs) {
            tasks.push(
              scrapeChannel({
                feedUrl: `https://${code}.huatu.com/gwy/`,
                baseUrl: `https://${code}.huatu.com`,
                sourceLabel: `华图${pName}省考频道`,
                forcedExamType: "省考",
                fallbackRegion: pName,
                maxItems: 8,
              })
            );
          }
        }
      } else if (examType === "选调生") {
        const provs: [string, string, string][] = meta
          ? [[region, meta.huatu, meta.py]]
          : [
              ["北京", "bj", "beijing"],
              ["江苏", "js", "jiangsu"],
              ["四川", "sc", "sichuan"],
              ["山东", "sd", "shandong"],
              ["广东", "gd", "guangdong"],
            ];
        for (const [pName, hCode, py] of provs) {
          tasks.push(
            scrapeChannel({
              feedUrl: `https://${hCode}.huatu.com/gwy/`,
              baseUrl: `https://${hCode}.huatu.com`,
              sourceLabel: `${pName}选调与公务员招录频道`,
              forcedExamType: "选调生",
              fallbackRegion: pName,
              maxItems: 10,
              extraFilterRe: /(选调|人才引进|引进人才|优生|名校|急需紧缺|定向)/,
            }),
            scrapeChannel({
              feedUrl: `https://www.shiyebian.net/${py}/`,
              baseUrl: "https://www.shiyebian.net",
              sourceLabel: `${pName}人才引进与选聘频道`,
              forcedExamType: "选调生",
              fallbackRegion: pName,
              maxItems: 10,
              extraFilterRe: /(选调|人才引进|引进人才|选聘|急需紧缺|高层次|博士|研究生)/,
            })
          );
        }
      } else if (examType === "事业编") {
        if (meta) {
          tasks.push(
            scrapeChannel({
              feedUrl: `https://www.shiyebian.net/${meta.py}/`,
              baseUrl: "https://www.shiyebian.net",
              sourceLabel: `全国事业单位招聘网（${region}）`,
              forcedExamType: "事业编",
              fallbackRegion: region,
              maxItems: 30,
            }),
            scrapeChannel({
              feedUrl: `https://${meta.huatu}.huatu.com/sydw/`,
              baseUrl: `https://${meta.huatu}.huatu.com`,
              sourceLabel: `华图${region}事业单位频道`,
              forcedExamType: "事业编",
              fallbackRegion: region,
              maxItems: 18,
            })
          );
        } else {
          const provs: [string, string][] = [
            ["北京", "beijing"],
            ["广东", "guangdong"],
            ["江苏", "jiangsu"],
            ["浙江", "zhejiang"],
            ["四川", "sichuan"],
            ["山东", "shandong"],
          ];
          for (const [pName, py] of provs) {
            tasks.push(
              scrapeChannel({
                feedUrl: `https://www.shiyebian.net/${py}/`,
                baseUrl: "https://www.shiyebian.net",
                sourceLabel: `全国事业单位招聘网（${pName}）`,
                forcedExamType: "事业编",
                fallbackRegion: pName,
                maxItems: 8,
              })
            );
          }
        }
      } else {
        // 全部考类：按所选地域并发拉取 国考 + 省考 + 事业编 三路真实源
        if (meta) {
          tasks.push(
            scrapeChannel({
              feedUrl: `https://www.shiyebian.net/${meta.py}/`,
              baseUrl: "https://www.shiyebian.net",
              sourceLabel: `全国事业单位招聘网（${region}）`,
              forcedExamType: "事业编",
              fallbackRegion: region,
              maxItems: 22,
            }),
            scrapeChannel({
              feedUrl: `https://${meta.huatu}.huatu.com/gwy/`,
              baseUrl: `https://${meta.huatu}.huatu.com`,
              sourceLabel: `华图${region}省考频道`,
              forcedExamType: "省考",
              fallbackRegion: region,
              maxItems: 16,
            }),
            scrapeChannel({
              feedUrl: "https://www.huatu.com/guojia/",
              baseUrl: "https://www.huatu.com",
              sourceLabel: "华图国考频道",
              forcedExamType: "国考",
              fallbackRegion: "全国多省",
              maxItems: 10,
            })
          );
        } else {
          tasks.push(
            scrapeChannel({
              feedUrl: "https://www.huatu.com/guojia/",
              baseUrl: "https://www.huatu.com",
              sourceLabel: "华图国考频道",
              forcedExamType: "国考",
              fallbackRegion: "全国多省",
              maxItems: 12,
            }),
            scrapeChannel({
              feedUrl: "https://ha.huatu.com/gwy/",
              baseUrl: "https://ha.huatu.com",
              sourceLabel: "华图河南/省考频道",
              forcedExamType: "省考",
              fallbackRegion: "河南",
              maxItems: 10,
            }),
            scrapeChannel({
              feedUrl: "https://js.huatu.com/gwy/",
              baseUrl: "https://js.huatu.com",
              sourceLabel: "华图江苏/省考频道",
              forcedExamType: "省考",
              fallbackRegion: "江苏",
              maxItems: 10,
            }),
            scrapeChannel({
              feedUrl: "https://www.shiyebian.net/beijing/",
              baseUrl: "https://www.shiyebian.net",
              sourceLabel: "全国事业单位招聘网（北京）",
              forcedExamType: "事业编",
              fallbackRegion: "北京",
              maxItems: 10,
            }),
            scrapeChannel({
              feedUrl: "https://www.shiyebian.net/guangdong/",
              baseUrl: "https://www.shiyebian.net",
              sourceLabel: "全国事业单位招聘网（广东）",
              forcedExamType: "事业编",
              fallbackRegion: "广东",
              maxItems: 10,
            })
          );
        }
      }

      const settled = await Promise.all(tasks);
      const channels: LiveChannelStat[] = [];
      const merged: KaogongPosition[] = [];
      const seenKey = new Set<string>();

      for (const res of settled) {
        channels.push(res.stat);
        for (const item of res.items) {
          const key = item.sourceUrl || item.title;
          if (seenKey.has(key)) continue;
          seenKey.add(key);
          merged.push(item);
        }
      }

      // Sort by relevance to user's major & keyword
      merged.sort((a, b) => {
        const score = (x: KaogongPosition) => {
          let s = 0;
          const hay = `${x.org} ${x.title} ${x.majorReq}`.toLowerCase();
          if (major && hay.includes(major)) s += 8;
          if (keyword && hay.includes(keyword)) s += 8;
          if (region !== "全部" && x.region === region) s += 4;
          if (x.headcount && x.headcount >= 10) s += 1;
          return s;
        };
        return score(b) - score(a);
      });

      return NextResponse.json({
        ok: true,
        fetchedAt,
        durationMs: Date.now() - started,
        channels,
        count: merged.length,
        positions: merged.slice(0, 60),
      });
    }

    // ==================== MODE 2: Inspect Detail Body On-Demand ====================
    if (body.action === "inspect_detail" || body.action === "fetch_url") {
      const targetUrl = isSafePublicHttpUrl(body.url || "");
      if (!targetUrl) {
        return NextResponse.json(
          { error: "请输入合法的公网 http/https 官方招录公告链接" },
          { status: 400 }
        );
      }

      const html = await fetchHtmlSmart(targetUrl.toString(), 9000);
      if (!html) {
        return NextResponse.json(
          { error: "目标网站响应超时或开启防爬，建议点击原文链接在浏览器中打开并用书签插件采集。" },
          { status: 502 }
        );
      }

      const { title, text } = stripHtmlToCleanText(html);
      if (text.length < 50) {
        return NextResponse.json(
          { error: "该页面正文内容过短，请点击原文链接查看附件职位表。" },
          { status: 422 }
        );
      }

      const combined = `${title}\n${text.slice(0, 5000)}`;
      const positionCode =
        extractField(combined, [
          /职位代码[：:\s]*([0-9]{8,14})/,
          /岗位代码[：:\s]*([0-9A-Za-z-]{4,16})/,
        ]) || undefined;

      const majorReq =
        extractField(combined, [
          /专业要求[：:\s]*([^\n。；;]{2,70})/,
          /所需专业[：:\s]*([^\n。；;]{2,70})/,
          /招聘专业[：:\s]*([^\n。；;]{2,70})/,
          /专业[：:\s]*([^\n。；;]{2,70})/,
        ]) || inferMajorFromTitle(combined);

      const deadline =
        extractField(combined, [
          /报名时间[：:\s]*([^\n。；;]{4,48})/,
          /截止时间[：:\s]*([^\n。；;]{4,48})/,
          /网上报名[：:\s]*([^\n。；;]{4,48})/,
        ]) || undefined;

      const degreeReq: KaogongPosition["degreeReq"] = /仅限硕士|硕士研究生及以上|硕士及以上/.test(combined)
        ? "硕士及以上"
        : /大专及以上|专科及以上/.test(combined)
        ? "大专及以上"
        : "本科及以上";

      const headcount = extractHeadcount(combined);
      const workExpReq = /二年|2年|两年以上/.test(combined) ? "二年基层工作经历" : "无限制";
      const partyRequired = /中共党员/.test(combined) && !/政治面貌[：:\s]*不限/.test(combined);
      const freshGradOnly = /仅限应届|限.*应届高校毕业生/.test(combined);

      if (body.action === "inspect_detail") {
        return NextResponse.json({
          ok: true,
          detail: {
            positionCode,
            majorReq,
            degreeReq,
            partyRequired,
            freshGradOnly,
            workExpReq,
            headcount,
            deadline,
            bodyPreview: text.slice(0, 900),
          },
        });
      }

      const org =
        extractField(combined, [
          /招录机关[：:\s]*([^\n。；;]{2,40})/,
          /招聘单位[：:\s]*([^\n。；;]{2,40})/,
        ]) || extractOrgFromTitle(title);

      const position: KaogongPosition = {
        id: `live-url-${Date.now()}`,
        positionCode,
        examType: /选调/.test(combined)
          ? "选调生"
          : /国家公务员|国考|中央机关/.test(combined)
          ? "国考"
          : /省考|省公务员/.test(combined)
          ? "省考"
          : "事业编",
        org,
        title: title.slice(0, 68) || "官网实时拉取招录公告",
        region: detectRegion(combined),
        majorReq,
        degreeReq,
        partyRequired,
        freshGradOnly,
        workExpReq,
        headcount,
        scoreScale: "200分制",
        entryMin: 0,
        entryAvg: 0,
        entryMax: 0,
        scoreRangeNote: deadline ? `报名时间：${deadline}` : `实时抓取自 ${targetUrl.hostname}`,
        compRatio: "官网实时拉取",
        heatLevel: "适中",
        sourceType: "official",
        sourceUrl: targetUrl.toString(),
        sourceNote: `官网链接实时抓取 · ${targetUrl.hostname}`,
        fetchedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
        highlights: [
          `实时拉取自：${targetUrl.hostname}`,
          ...(deadline ? [`报名时间：${deadline}`] : []),
          text.slice(0, 140) + (text.length > 140 ? "..." : ""),
        ],
      };

      return NextResponse.json({ ok: true, position, snippet: text.slice(0, 1200) });
    }

    return NextResponse.json({ error: "不支持的操作类型" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `官网拉取失败：${err.message}`
            : "官网拉取超时，请稍后重试",
      },
      { status: 500 }
    );
  }
}
