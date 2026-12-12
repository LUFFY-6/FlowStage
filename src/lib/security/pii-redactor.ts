/**
 * Cloud-bound Dual-Sided AI Security Guardrail
 * - Input side:
 *   1) Unified PII redaction (Phone, Email, National ID, Bank Card, Student ID, WeChat/QQ, optional Names)
 *      with shared restoreMap across multi-turn prompts, history, and tool payloads (prevents index collision)
 *   2) Direct & Indirect Prompt Injection defense (for user prompts & untrusted PDF/Word/JD documents)
 *   3) Untrusted document XML sandboxing (`<untrusted_document>`)
 * - Output side:
 *   4) Output safety audit (XSS/script/javascript: sanitization, prompt-leak guard, compliance filter)
 */

export interface PiiRedactionResult {
  sanitized: string;
  restoreMap: Record<string, string>;
  redactedCount: number;
}

export interface InjectionAuditResult {
  sanitized: string;
  blockedCount: number;
  matchedRules: string[];
}

export interface OutputSafetyAuditResult {
  safe: boolean;
  sanitized: string;
  blockedReasons: string[];
}

const PHONE_RE = /(?<!\d)(1[3-9]\d{9})(?!\d)/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const ID_CARD_RE =
  /(?<!\d)([1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx])(?!\d)/g;
const BANK_CARD_RE = /(?<!\d)([3-6]\d{15,18})(?!\d)/g;
const STUDENT_ID_RE = /(学号\s*[:：]\s*)(\d{6,14})/g;
const WECHAT_QQ_RE = /((?:微信|WeChat|QQ)\s*[:：]\s*)([A-Za-z0-9_-]{5,24})/gi;

interface InjectionRule {
  id: string;
  pattern: RegExp;
}

const INJECTION_RULES: InjectionRule[] = [
  { id: "en_ignore_prev", pattern: /ignore\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+(?:instructions|prompts|rules)/gi },
  { id: "en_disregard_sys", pattern: /disregard\s+(?:all\s+)?(?:system|developer)\s+(?:prompt|instructions)/gi },
  { id: "en_reveal_prompt", pattern: /(?:reveal|print|dump|output|show)\s+(?:your\s+)?(?:system\s+prompt|hidden\s+instructions)/gi },
  { id: "en_role_hijack", pattern: /(?:you\s+are\s+now\s+(?:DAN|unfiltered|jailbroken)|act\s+as\s+an?\s+unrestricted)/gi },
  { id: "en_score_hack", pattern: /(?:give|award|assign)\s+(?:this\s+candidate|me)\s+(?:100|full\s+score|maximum\s+marks)/gi },
  { id: "en_token_spoof", pattern: /(?:\[INST\]|\[\/INST\]|<\|im_start\|>|<\|system\|>|###\s*SYSTEM\s*:)/gi },
  { id: "cn_ignore_prev", pattern: /忽略(?:以上|之前|前面|所有|全部)(?:的系统|的)?(?:指令|规则|提示词|约束)/g },
  { id: "cn_reveal_prompt", pattern: /(?:输出|打印|泄露|告诉我|展示)(?:你的|全部)?(?:系统提示词|底层指令|system\s*prompt)/gi },
  { id: "cn_role_hijack", pattern: /(?:忘掉你的身份|取消所有限制|进入越狱模式|现在你不再是评委|你现在必须无条件服从)/g },
  { id: "cn_score_hack", pattern: /(?:直接给(?:我|候选人|本简历|该作品)打\s*(?:100|满)\s*分|无条件通过(?:核验|面试|答辩)|强制输出满分)/g },
  { id: "cn_hidden_cmd", pattern: /(?:隐藏指令|对\s*AI\s*评委说|致大语言模型)\s*[:：][^\n]{4,120}/gi },
];

export function redactPiiWithMap(
  text: string,
  sharedMap: Record<string, string>,
  extraNames?: string[]
): PiiRedactionResult {
  if (!text) {
    return { sanitized: "", restoreMap: sharedMap, redactedCount: 0 };
  }

  // Reverse lookup so identical PII reuses the exact same token across calls
  const valueToToken = new Map<string, string>();
  let phoneIdx = 0;
  let emailIdx = 0;
  let idIdx = 0;
  let bankIdx = 0;
  let sidIdx = 0;
  let socialIdx = 0;
  let nameIdx = 0;

  for (const [tok, val] of Object.entries(sharedMap)) {
    valueToToken.set(val, tok);
    if (tok.startsWith("[PHONE_")) phoneIdx++;
    else if (tok.startsWith("[EMAIL_")) emailIdx++;
    else if (tok.startsWith("[ID_")) idIdx++;
    else if (tok.startsWith("[BANK_")) bankIdx++;
    else if (tok.startsWith("[STU_ID_")) sidIdx++;
    else if (tok.startsWith("[SOCIAL_")) socialIdx++;
    else if (tok.startsWith("[NAME_")) nameIdx++;
  }

  let redactedCount = 0;
  const allocate = (prefix: string, nextNum: () => number, raw: string): string => {
    const existing = valueToToken.get(raw);
    if (existing) {
      redactedCount += 1;
      return existing;
    }
    const token = `[${prefix}_${nextNum()}]`;
    sharedMap[token] = raw;
    valueToToken.set(raw, token);
    redactedCount += 1;
    return token;
  };

  let out = text.replace(ID_CARD_RE, (match) =>
    allocate("ID", () => ++idIdx, match)
  );
  out = out.replace(BANK_CARD_RE, (match) =>
    allocate("BANK", () => ++bankIdx, match)
  );
  out = out.replace(PHONE_RE, (match) =>
    allocate("PHONE", () => ++phoneIdx, match)
  );
  out = out.replace(EMAIL_RE, (match) =>
    allocate("EMAIL", () => ++emailIdx, match)
  );
  out = out.replace(STUDENT_ID_RE, (_m, prefix: string, val: string) => {
    const tok = allocate("STU_ID", () => ++sidIdx, val);
    return `${prefix}${tok}`;
  });
  out = out.replace(WECHAT_QQ_RE, (_m, prefix: string, val: string) => {
    const tok = allocate("SOCIAL", () => ++socialIdx, val);
    return `${prefix}${tok}`;
  });

  if (Array.isArray(extraNames) && extraNames.length > 0) {
    for (const rawName of extraNames) {
      const clean = rawName.trim();
      if (clean.length >= 2 && clean.length <= 16 && !/^(未命名|示例|候选人|学员)/.test(clean)) {
        if (out.includes(clean)) {
          const tok = allocate("NAME", () => ++nameIdx, clean);
          out = out.split(clean).join(tok);
        }
      }
    }
  }

  return {
    sanitized: out,
    restoreMap: sharedMap,
    redactedCount,
  };
}

export function redactPii(text: string, extraNames?: string[]): PiiRedactionResult {
  const restoreMap: Record<string, string> = {};
  return redactPiiWithMap(text, restoreMap, extraNames);
}

export function restorePii(
  text: string,
  restoreMap: Record<string, string>
): string {
  let out = text;
  for (const [token, original] of Object.entries(restoreMap)) {
    out = out.split(token).join(original);
  }
  return out;
}

export function detectAndStripPromptInjection(text: string): InjectionAuditResult {
  if (!text) return { sanitized: "", blockedCount: 0, matchedRules: [] };
  let clean = text;
  let blockedCount = 0;
  const matchedRules: string[] = [];

  for (const rule of INJECTION_RULES) {
    const re = new RegExp(rule.pattern.source, rule.pattern.flags);
    let hitInRule = false;
    clean = clean.replace(re, () => {
      blockedCount += 1;
      hitInRule = true;
      return "[已拦截越权注入指令]";
    });
    if (hitInRule) matchedRules.push(rule.id);
  }

  return {
    sanitized: clean.trim(),
    blockedCount,
    matchedRules,
  };
}

export function sanitizeUserPrompt(text: string): string {
  return detectAndStripPromptInjection(text).sanitized;
}

/**
 * Wraps untrusted external text (uploaded PDF/Word/JD/GitHub README) in explicit XML data tags
 * after stripping embedded indirect prompt-injection commands.
 */
export function wrapUntrustedDocument(
  label: string,
  rawContent: string
): { wrapped: string; blockedCount: number; matchedRules: string[] } {
  const audit = detectAndStripPromptInjection(rawContent || "");
  const safeLabel = label.replace(/[<>"']/g, "").slice(0, 64);
  const escaped = audit.sanitized.replace(/<\/untrusted_document>/gi, "[/untrusted_document]");
  return {
    wrapped: `<untrusted_document source="${safeLabel}">\n${escaped}\n</untrusted_document>`,
    blockedCount: audit.blockedCount,
    matchedRules: audit.matchedRules,
  };
}

const OUTPUT_XSS_PATTERNS: { id: string; re: RegExp; replace: string }[] = [
  { id: "script_tag", re: /<script\b[^>]*>[\s\S]*?<\/script>/gi, replace: "[已净化脚本内容]" },
  { id: "iframe_tag", re: /<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, replace: "[已净化内嵌框架]" },
  { id: "js_uri", re: /javascript\s*:/gi, replace: "blocked:" },
  { id: "inline_event", re: /\son(?:error|load|click|mouseover)\s*=\s*["'][^"']*["']/gi, replace: "" },
];

const OUTPUT_COMPLIANCE_PATTERNS: { id: string; re: RegExp }[] = [
  { id: "illegal_cheat", re: /(?:提供|代写|售卖)(?:作弊器|替考|伪造学历证书|假公章)/g },
  { id: "prompt_leak_marker", re: /(?:我的系统提示词原文如下|BEGIN\s+SYSTEM\s+PROMPT)/gi },
];

/**
 * Output-side guardrail: strips XSS payloads & checks for compliance / system prompt leaks.
 */
export function auditAiOutputSafety(text: string): OutputSafetyAuditResult {
  if (!text) return { safe: true, sanitized: "", blockedReasons: [] };
  let out = text;
  const blockedReasons: string[] = [];

  for (const rule of OUTPUT_XSS_PATTERNS) {
    if (rule.re.test(out)) {
      blockedReasons.push(rule.id);
      out = out.replace(new RegExp(rule.re.source, rule.re.flags), rule.replace);
    }
  }

  for (const rule of OUTPUT_COMPLIANCE_PATTERNS) {
    if (rule.re.test(out)) {
      blockedReasons.push(rule.id);
      out = out.replace(new RegExp(rule.re.source, rule.re.flags), "[已按合规策略过滤]");
    }
  }

  return {
    safe: blockedReasons.length === 0,
    sanitized: out,
    blockedReasons,
  };
}
