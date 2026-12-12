/**
 * Robust LLM JSON Extraction & Schema-Safe Parsing Utilities
 * - Strips <think>...</think> reasoning blocks and markdown code fences
 * - Repairs common LLM JSON flaws (trailing commas, stray BOM/control chars)
 * - Never throws raw SyntaxError up to API routes (prevents misleading HTTP 500 network errors)
 */

export function stripReasoningAndFences(raw: string): string {
  if (!raw) return "";
  let cleaned = raw
    .replace(/^\uFEFF/, "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }
  return cleaned;
}

function repairCommonJsonFlaws(candidate: string): string {
  return candidate
    // Remove trailing commas before closing } or ]
    .replace(/,\s*([}\]])/g, "$1")
    // Normalize smart quotes only outside if obviously broken? Keep standard repairs safe
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ");
}

function extractBalancedSlice(
  text: string,
  openChar: "{" | "[",
  closeChar: "}" | "]"
): string | null {
  const start = text.indexOf(openChar);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }

  // Fallback to greedy slice if truncated near end
  const lastClose = text.lastIndexOf(closeChar);
  if (lastClose > start) {
    return text.slice(start, lastClose + 1);
  }
  return null;
}

export function safeParseLlmJson<T extends Record<string, unknown> = Record<string, unknown>>(
  raw: string
): T | null {
  const cleaned = stripReasoningAndFences(raw);
  if (!cleaned) return null;

  const candidates: string[] = [cleaned];
  const balanced = extractBalancedSlice(cleaned, "{", "}");
  if (balanced && balanced !== cleaned) candidates.push(balanced);
  const regexMatch = cleaned.match(/\{[\s\S]*\}/);
  if (regexMatch && regexMatch[0] && !candidates.includes(regexMatch[0])) {
    candidates.push(regexMatch[0]);
  }

  for (const cand of candidates) {
    try {
      const parsed = JSON.parse(cand);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as T;
      }
    } catch {
      try {
        const repaired = JSON.parse(repairCommonJsonFlaws(cand));
        if (repaired && typeof repaired === "object" && !Array.isArray(repaired)) {
          return repaired as T;
        }
      } catch {
        // continue trying next candidate
      }
    }
  }

  return null;
}

export function safeParseLlmArray<T = unknown>(raw: string): T[] {
  const cleaned = stripReasoningAndFences(raw);
  if (!cleaned) return [];

  const candidates: string[] = [cleaned];
  const balanced = extractBalancedSlice(cleaned, "[", "]");
  if (balanced && balanced !== cleaned) candidates.push(balanced);
  const regexMatch = cleaned.match(/\[[\s\S]*\]/);
  if (regexMatch && regexMatch[0] && !candidates.includes(regexMatch[0])) {
    candidates.push(regexMatch[0]);
  }

  for (const cand of candidates) {
    try {
      const parsed = JSON.parse(cand);
      if (Array.isArray(parsed)) return parsed as T[];
    } catch {
      try {
        const repaired = JSON.parse(repairCommonJsonFlaws(cand));
        if (Array.isArray(repaired)) return repaired as T[];
      } catch {
        // continue
      }
    }
  }

  // Some models wrap arrays inside {"items":[...]} or {"questions":[...]}
  const obj = safeParseLlmJson(cleaned);
  if (obj) {
    for (const val of Object.values(obj)) {
      if (Array.isArray(val)) return val as T[];
    }
  }

  return [];
}
