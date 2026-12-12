import type {
  KaogongHotTopic,
  KaogongHotTopicCategory,
  KaogongInterviewQuestion,
  KaogongQuestionCategory,
} from "@/data/kaogong-data";

const LIVE_Q_KEY = "flowstage-kaogong-live-questions-v1";
const LIVE_T_KEY = "flowstage-kaogong-live-topics-v1";

const VALID_Q_CATS: KaogongQuestionCategory[] = [
  "综合分析",
  "组织管理",
  "应急应变",
  "人际沟通",
  "情景模拟",
  "自我认知",
  "无领导小组",
];

const VALID_T_CATS: KaogongHotTopicCategory[] = [
  "基层治理",
  "数字政务",
  "经济民生",
  "乡村振兴",
  "青年担当",
  "生态法治",
  "科技文化",
];

function safeReadArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function safeWriteArray<T>(key: string, items: T[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items.slice(0, 40)));
  } catch {
    // ignore quota errors
  }
}

export function loadLiveKaogongQuestions(): KaogongInterviewQuestion[] {
  return safeReadArray<KaogongInterviewQuestion>(LIVE_Q_KEY);
}

export function saveLiveKaogongQuestions(items: KaogongInterviewQuestion[]): void {
  safeWriteArray(LIVE_Q_KEY, items);
}

export function appendLiveKaogongQuestions(
  incoming: KaogongInterviewQuestion[]
): KaogongInterviewQuestion[] {
  const prev = loadLiveKaogongQuestions();
  const seen = new Set(prev.map((q) => q.question.slice(0, 28)));
  const fresh = incoming.filter((q) => {
    const key = q.question.slice(0, 28);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const merged = [...fresh, ...prev].slice(0, 40);
  saveLiveKaogongQuestions(merged);
  return merged;
}

export function loadLiveKaogongTopics(): KaogongHotTopic[] {
  return safeReadArray<KaogongHotTopic>(LIVE_T_KEY);
}

export function saveLiveKaogongTopics(items: KaogongHotTopic[]): void {
  safeWriteArray(LIVE_T_KEY, items);
}

export function appendLiveKaogongTopics(
  incoming: KaogongHotTopic[]
): KaogongHotTopic[] {
  const prev = loadLiveKaogongTopics();
  const seen = new Set(prev.map((t) => t.topic.slice(0, 22)));
  const fresh = incoming.filter((t) => {
    const key = t.topic.slice(0, 22);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const merged = [...fresh, ...prev].slice(0, 40);
  saveLiveKaogongTopics(merged);
  return merged;
}

export function normalizeAiKaogongQuestion(
  raw: Record<string, unknown>,
  idx: number,
  todayStr: string
): KaogongInterviewQuestion {
  const rawType = String(raw.type || raw.category || "综合分析");
  const category: KaogongQuestionCategory =
    VALID_Q_CATS.find((c) => rawType.includes(c)) || "综合分析";
  const framework = Array.isArray(raw.framework)
    ? raw.framework.map((x) => String(x)).filter(Boolean)
    : ["第一步：紧扣时政背景亮明核心观点", "第二步：辩证分析深层动因与多方影响", "第三步：给出可落地长效对策与青年落实"];
  const pitfalls = Array.isArray(raw.pitfalls)
    ? raw.pitfalls.map((x) => String(x)).filter(Boolean)
    : [];
  const sampleAnswer = String(raw.sampleAnswer || raw.sampleOpening || "");

  return {
    id: `live-kgq-${Date.now()}-${idx}`,
    category,
    format: category === "无领导小组" ? "无领导小组" : "结构化面试",
    examTag: String(raw.examSource || `今日时政命题 · ${todayStr}`),
    difficulty: String(raw.difficulty || "").includes("拔高") ? "进阶拔高" : "高频必练",
    timeLimitSec: 180,
    question: String(raw.question || "").trim(),
    intent: String(raw.examinerIntent || raw.intent || "考察结合最新时政热点的政策领悟力与综合分析能力"),
    keyPoints: framework.slice(0, 3).map((s) => s.replace(/^第[一二三]步[：:]/, "").slice(0, 10)),
    sampleOpening: sampleAnswer,
    framework,
    pitfall: pitfalls.join("；") || String(raw.pitfall || "切忌脱离真实政策语境泛泛而谈，要紧扣新闻事件本身给对策。"),
    isLiveGenerated: true,
    sourceNewsTitle: raw.sourceNewsTitle ? String(raw.sourceNewsTitle) : undefined,
    sourceNewsUrl: raw.sourceNewsUrl ? String(raw.sourceNewsUrl) : undefined,
    generatedDate: todayStr,
  };
}

export function normalizeAiKaogongTopic(
  raw: Record<string, unknown>,
  idx: number,
  todayStr: string
): KaogongHotTopic {
  const rawTheme = String(raw.theme || raw.category || "经济民生");
  const category: KaogongHotTopicCategory =
    VALID_T_CATS.find((c) => rawTheme.includes(c)) || "经济民生";
  const keywords = Array.isArray(raw.policyKeywords)
    ? raw.policyKeywords.map((x) => String(x)).filter(Boolean).slice(0, 6)
    : ["高质量发展", "政策落实", "人民至上", "守正创新"];
  const rawTypes = Array.isArray(raw.applicableTypes)
    ? raw.applicableTypes.map((x) => String(x))
    : ["综合分析"];
  const applicableQuestionTypes: KaogongQuestionCategory[] = rawTypes
    .map((t) => VALID_Q_CATS.find((c) => t.includes(c)))
    .filter((c): c is KaogongQuestionCategory => Boolean(c));

  return {
    id: `live-ht-${Date.now()}-${idx}`,
    category,
    topic: String(raw.title || raw.topic || "今日时政热点专题").trim(),
    coreQuote: String(raw.goldenQuote || raw.coreQuote || "").trim(),
    policyKeywords: keywords,
    caseSnippet: String(raw.caseRef || raw.caseSnippet || "源自今日权威官媒实时要闻，可结合申论大作文与面试综合分析灵活引用。"),
    applicableQuestionTypes:
      applicableQuestionTypes.length > 0 ? applicableQuestionTypes : ["综合分析"],
    isLiveGenerated: true,
    sourceNewsTitle: raw.sourceNewsTitle ? String(raw.sourceNewsTitle) : undefined,
    sourceNewsUrl: raw.sourceNewsUrl ? String(raw.sourceNewsUrl) : undefined,
    generatedDate: todayStr,
  };
}
