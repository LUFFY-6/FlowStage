import {
  UNIVERSITIES_985_211,
  getVerifiedKaoyanCutoffs,
  type MajorCategory,
  type UniversityRecord,
  type UniversityRegion,
  type UniversityTier,
} from "@/data/universities-985-211";

export interface BaoyanWebSource {
  title: string;
  url: string;
  snippet: string;
  queryTag: string;
}

export interface BaoyanLocalSchoolEvidence {
  name: string;
  tier: UniversityTier;
  region: UniversityRegion;
  city: string;
  strengths: string[];
  kaoyanCutoffSummary: string;
}

export interface BaoyanEvidenceBundle {
  undergradSchool: string;
  undergradTier: UniversityTier | "双非/普通本科" | "未填写";
  majorCategory: MajorCategory;
  preferredRegions: string[];
  preferredCities: string;
  localCandidates: BaoyanLocalSchoolEvidence[];
  undergradMatch: BaoyanLocalSchoolEvidence | null;
  webSearchUsed: boolean;
  webSearchNote: string;
  webSources: BaoyanWebSource[];
  promptDigest: string;
}

const TIER_RANK: Record<UniversityTier, number> = {
  "985": 2,
  "211": 1,
};

function inferMajorCategory(majorText: string): MajorCategory {
  const s = (majorText || "").toLowerCase();
  if (/(人工智能|数据科学|大数据|机器学习|深度学习|智能科学|nlp|计算机视觉|ai)/.test(s)) {
    return "人工智能与数据科学";
  }
  if (/(计算机|软件|网安|网络安全|信息安全|物联网|cs|se)/.test(s)) {
    return "计算机与软件";
  }
  if (/(电子|通信|微电子|集成电路|光电|信号|信息工程|ee)/.test(s)) {
    return "电子信息与通信";
  }
  if (/(金融|经济|会计|财务|工商|管理|国贸|经管|审计|商科)/.test(s)) {
    return "经管与金融";
  }
  if (/(机械|自动化|控制|机器人|仪器|测控|车辆|航空|航天)/.test(s)) {
    return "机械与自动化";
  }
  if (/(法学|法律|新闻|传播|广告|政治|社会学|行政|公管)/.test(s)) {
    return "法学与新闻传播";
  }
  if (/(教育|心理|学前|课程)/.test(s)) {
    return "教育与心理";
  }
  if (/(医学|临床|口腔|药学|护理|公卫|基础医学)/.test(s)) {
    return "医学与药学";
  }
  if (/(数学|统计|物理|应用数学|计算数学|力学)/.test(s)) {
    return "数理与统计";
  }
  if (/(材料|化学|化工|生物|生命|环境|食品|农学)/.test(s)) {
    return "材料化工与生命科学";
  }
  if (/(土木|建筑|城乡|水利|测绘|地质)/.test(s)) {
    return "土木与建筑";
  }
  if (/(电气|能源|动力|交通|轨道|海洋|船舶)/.test(s)) {
    return "能源电气与交通";
  }
  if (/(汉语|中文|文学|历史|哲学|英语|外语|翻译|日语)/.test(s)) {
    return "人文与语言";
  }
  if (/(艺术|设计|视觉|美术|音乐|动画|工业设计)/.test(s)) {
    return "艺术与设计";
  }
  return "其他专业";
}

function summarizeSchoolKaoyanCutoff(
  uni: UniversityRecord,
  majorCategory: MajorCategory
): string {
  const verified = getVerifiedKaoyanCutoffs(uni.id, majorCategory);
  if (verified.length > 0) {
    const latest = [...verified].sort((a, b) => b.year - a.year)[0];
    return `${latest.year}年 ${latest.majorName}${latest.direction ? `(${latest.direction})` : ""} ${latest.cutoffScore}分（站内官方线）`;
  }
  // Also try Computer Science fallback for AI majors when AI-specific official row is absent
  if (majorCategory === "人工智能与数据科学") {
    const csVerified = getVerifiedKaoyanCutoffs(uni.id, "计算机与软件");
    if (csVerified.length > 0) {
      const latest = [...csVerified].sort((a, b) => b.year - a.year)[0];
      return `${latest.year}年 ${latest.majorName} ${latest.cutoffScore}分（站内官方线）`;
    }
  }
  return "暂无站内已核验分数线";
}

function toLocalEvidence(
  uni: UniversityRecord,
  majorCategory: MajorCategory
): BaoyanLocalSchoolEvidence {
  return {
    name: uni.name,
    tier: uni.tier,
    region: uni.region,
    city: uni.city,
    strengths: uni.strengths.slice(0, 4),
    kaoyanCutoffSummary: summarizeSchoolKaoyanCutoff(uni, majorCategory),
  };
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;|&ensp;|&emsp;|&#0183;/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const RELEVANT_WEB_RE =
  /(保研|推免|夏令营|预推免|研究生|去向|读研|985|211|硕士|直博|复试|高校|学院|就业|学科|考研)/;

function isRelevantBaoyanSnippet(title: string, snippet: string): boolean {
  return RELEVANT_WEB_RE.test(`${title} ${snippet}`);
}

async function fetchBingSnippets(
  query: string,
  queryTag: string,
  limit = 3
): Promise<BaoyanWebSource[]> {
  try {
    const url = `https://cn.bing.com/search?q=${encodeURIComponent(query)}&ensearch=0`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "zh-CN,zh;q=0.9",
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const results: BaoyanWebSource[] = [];
    const blockRe = /<li class="b_algo"[\s\S]*?<\/li>/gi;
    const blocks = html.match(blockRe) ?? [];

    for (const block of blocks) {
      if (results.length >= limit) break;
      const linkMatch = block.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!linkMatch) continue;
      const href = linkMatch[1];
      const title = decodeHtmlEntities(linkMatch[2]);
      const pMatch =
        block.match(/<p[^>]*>([\s\S]*?)<\/p>/i) ||
        block.match(/<div class="b_caption"[^>]*>([\s\S]*?)<\/div>/i);
      const snippet = pMatch ? decodeHtmlEntities(pMatch[1]).slice(0, 180) : "";
      if (title.length >= 4 && isRelevantBaoyanSnippet(title, snippet)) {
        results.push({ title, url: href, snippet, queryTag });
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function fetchDuckDuckGoLite(
  query: string,
  queryTag: string,
  limit = 3
): Promise<BaoyanWebSource[]> {
  try {
    const url = `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const results: BaoyanWebSource[] = [];
    const linkRe = /<a[^>]+class="result-link"[^>]+href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    const snippetRe = /<td[^>]+class="result-snippet"[^>]*>([\s\S]*?)<\/td>/gi;
    const links = [...html.matchAll(linkRe)];
    const snippets = [...html.matchAll(snippetRe)];

    for (let i = 0; i < Math.min(limit, links.length); i++) {
      const title = decodeHtmlEntities(links[i][2]);
      const href = links[i][1];
      const snippet = snippets[i] ? decodeHtmlEntities(snippets[i][1]).slice(0, 180) : "";
      if (title.length >= 4 && isRelevantBaoyanSnippet(title, snippet)) {
        results.push({ title, url: href, snippet, queryTag });
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function searchPublicWeb(
  query: string,
  queryTag: string,
  limit = 3
): Promise<BaoyanWebSource[]> {
  const bing = await fetchBingSnippets(query, queryTag, limit);
  if (bing.length > 0) return bing;
  return fetchDuckDuckGoLite(query, queryTag, limit);
}

export async function gatherBaoyanEvidence(params: {
  undergradSchool?: string;
  undergradMajor: string;
  targetMajor: string;
  preferredRegions?: string[];
  preferredCities?: string;
}): Promise<BaoyanEvidenceBundle> {
  const undergradSchool = (params.undergradSchool || "").trim();
  const preferredRegions = (params.preferredRegions || []).filter(
    (r) => r && r !== "不限"
  );
  const preferredCities = (params.preferredCities || "").trim();
  const majorCategory = inferMajorCategory(params.targetMajor || params.undergradMajor);

  // 1. Identify undergraduate university & tier baseline
  const undergradUni = undergradSchool
    ? UNIVERSITIES_985_211.find(
        (u) =>
          u.name === undergradSchool ||
          u.name.includes(undergradSchool) ||
          undergradSchool.includes(u.name)
      ) ?? null
    : null;

  const undergradTier: BaoyanEvidenceBundle["undergradTier"] = undergradUni
    ? undergradUni.tier
    : undergradSchool
    ? "双非/普通本科"
    : "未填写";

  const minTierRank = undergradUni ? TIER_RANK[undergradUni.tier] : 1;

  // 2. Filter local 985/211 database candidates respecting floor tier & region/city preferences
  const cityTokens = preferredCities
    .split(/[,，、\s/]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const scoredCandidates = UNIVERSITIES_985_211.filter(
    (u) => TIER_RANK[u.tier] >= minTierRank
  ).map((u) => {
    let score = 0;
    const regionHit =
      preferredRegions.length === 0 ||
      preferredRegions.includes(u.region);
    const cityHit =
      cityTokens.length > 0 &&
      cityTokens.some((c) => u.city.includes(c) || u.name.includes(c));
    if (cityHit) score += 35;
    else if (preferredRegions.length > 0 && regionHit) score += 20;

    // Advantage discipline relevance
    const majorLower = `${params.targetMajor} ${majorCategory}`.toLowerCase();
    const disciplineHit = u.strengths.some((st) =>
      majorLower.includes(st.toLowerCase()) ||
      st.toLowerCase().includes(params.targetMajor.slice(0, 2).toLowerCase())
    );
    if (disciplineHit) score += 25;

    // Prefer universities that have verified Kaoyan cutoff data as concrete reference
    const verifiedCutoffs = getVerifiedKaoyanCutoffs(u.id, majorCategory);
    if (verifiedCutoffs.length > 0) score += 15;

    // Slight boost for undergraduate alma mater so it's always visible as bottom-line reference
    if (undergradUni && u.id === undergradUni.id) score += 50;

    return { uni: u, score, regionHit: regionHit || cityHit };
  });

  // Keep top candidates across C9 / 985 / 211 so the LLM has balanced 冲刺 / 稳妥 / 保底 options
  const preferredPool = scoredCandidates
    .filter((x) => x.regionHit || (undergradUni && x.uni.id === undergradUni.id))
    .sort((a, b) => b.score - a.score || a.uni.softRank - b.uni.softRank);

  const fallbackPool = scoredCandidates.sort(
    (a, b) => b.score - a.score || a.uni.softRank - b.uni.softRank
  );

  const merged = [...preferredPool, ...fallbackPool];
  const seenIds = new Set<string>();
  const pickedUnis: UniversityRecord[] = [];
  for (const item of merged) {
    if (seenIds.has(item.uni.id)) continue;
    seenIds.add(item.uni.id);
    pickedUnis.push(item.uni);
    if (pickedUnis.length >= 14) break;
  }

  const localCandidates = pickedUnis.map((u) =>
    toLocalEvidence(u, majorCategory)
  );
  const undergradMatch = undergradUni
    ? toLocalEvidence(undergradUni, majorCategory)
    : null;

  // 3. Parallel live public web search for historical placement & online reputation
  const q1 = undergradSchool
    ? `${undergradSchool} ${params.undergradMajor} 保研去向 推免`
    : `${params.undergradMajor} 211 保研去向 推免`;
  const q2 = `${params.targetMajor} 保研 985 211 院校推荐 就业 评价${
    preferredRegions.length > 0 ? ` ${preferredRegions.slice(0, 2).join(" ")}` : ""
  }`;

  const [flowHits, repHits] = await Promise.all([
    searchPublicWeb(q1, "往年去向检索", 3),
    searchPublicWeb(q2, "院校口碑与就业检索", 3),
  ]);

  const dedupUrls = new Set<string>();
  const webSources: BaoyanWebSource[] = [];
  for (const hit of [...flowHits, ...repHits]) {
    if (dedupUrls.has(hit.url)) continue;
    dedupUrls.add(hit.url);
    webSources.push(hit);
  }

  const webSearchUsed = webSources.length > 0;
  const webSearchNote = webSearchUsed
    ? `已实时检索到 ${webSources.length} 条公开网页参考（往年去向与口碑评价），已注入大模型综合研判`
    : "本次实时公开网页检索暂未返回结果，已基于站内 985/211 学科与考研库及大模型知识综合研判";

  // 4. Build concise structured evidence digest for the LLM prompt
  const lines: string[] = [];
  lines.push(`【本科层次与保底底线】`);
  lines.push(
    undergradSchool
      ? `- 本科院校：${undergradSchool}（判定层次：${undergradTier}）。保底档最次必须包含「${undergradSchool}」本校对应学院，严禁推荐低于 ${undergradTier} 层次的院校！`
      : `- 本科院校：未填写。按常规 211/985 梯度推荐 冲刺/稳妥/保底。`
  );
  if (preferredRegions.length > 0 || preferredCities) {
    lines.push(
      `- 意向地域：${[...preferredRegions, preferredCities].filter(Boolean).join("、")}（优先推荐这些区域的强学科院校，保底档仍须包含本校）。`
    );
  }

  lines.push(`\n【站内 985/211 候选校参考（层次 / 地域 / 优势学科 / 站内已核验考研复试线）】`);
  for (const c of localCandidates) {
    lines.push(
      `- ${c.name}｜${c.tier}｜${c.region}·${c.city}｜优势学科：${c.strengths.join("、")}｜考研参照：${c.kaoyanCutoffSummary}`
    );
  }

  if (webSources.length > 0) {
    lines.push(`\n【服务端实时公开联网检索摘要（往年去向与网上评价）】`);
    for (const src of webSources) {
      lines.push(`- [${src.queryTag}] ${src.title}：${src.snippet}`);
    }
  }

  return {
    undergradSchool,
    undergradTier,
    majorCategory,
    preferredRegions,
    preferredCities,
    localCandidates,
    undergradMatch,
    webSearchUsed,
    webSearchNote,
    webSources,
    promptDigest: lines.join("\n"),
  };
}
