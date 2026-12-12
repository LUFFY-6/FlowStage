/**
 * Reviewer-Exclusive Managed Server AI Key Guard
 *
 * Security Invariant:
 * - Regular users / guests must supply their own API Key to use online LLMs (or use the free local/edge engines).
 * - Verified independent reviewer accounts (HMAC-SHA256 HttpOnly cookie with role === "reviewer")
 *   automatically unlock the server-hosted API keys configured in `.env.local` WITHOUT ever exposing
 *   raw secrets to the client browser.
 * - Optional override: set FLOWSTAGE_SERVER_KEY_SCOPE=public if you explicitly want all visitors to share
 *   the server key during an open showcase; defaults strictly to "reviewer_only".
 */

import { readVerifiedSessionFromRequest } from "@/lib/security/session-auth";
import { loadConfiguredReviewers } from "@/lib/security/reviewer-auth";

export interface ManagedKeyResolution {
  apiKey: string;
  baseUrl: string;
  model: string;
  managedByServer: boolean;
  isReviewer: boolean;
  hasServerKeyConfigured: boolean;
}

export function isServerKeyAllowedForRequest(
  request: Request,
  allowServerFallback = true
): { allowed: boolean; isReviewer: boolean; reviewerOwnerId?: string } {
  const session = readVerifiedSessionFromRequest(request);
  const isReviewer = session?.role === "reviewer";
  if (!allowServerFallback) {
    return { allowed: false, isReviewer, reviewerOwnerId: session?.ownerId };
  }
  const scope = (process.env.FLOWSTAGE_SERVER_KEY_SCOPE || "reviewer_only")
    .trim()
    .toLowerCase();
  if (scope === "public") {
    return { allowed: true, isReviewer, reviewerOwnerId: session?.ownerId };
  }
  return { allowed: isReviewer, isReviewer, reviewerOwnerId: session?.ownerId };
}

export function resolveManagedLlmCredentials(
  request: Request,
  params: {
    apiKey?: string;
    baseUrl?: string;
    model?: string;
    allowServerFallback?: boolean;
  }
): ManagedKeyResolution {
  const userKey = (params.apiKey || "").trim().replace(/^Bearer\s+/i, "");
  const serverKey = (process.env.FLOWSTAGE_LLM_API_KEY || "")
    .trim()
    .replace(/^Bearer\s+/i, "");

  const auth = isServerKeyAllowedForRequest(
    request,
    params.allowServerFallback !== false
  );

  // Per-reviewer dedicated key override if configured on that specific reviewer account
  const reviewerOverride =
    auth.isReviewer && auth.reviewerOwnerId
      ? loadConfiguredReviewers().find((r) => r.id === auth.reviewerOwnerId)
      : undefined;
  const effectiveServerKey = (reviewerOverride?.apiKey || serverKey)
    .trim()
    .replace(/^Bearer\s+/i, "");
  const hasServerKeyConfigured = Boolean(effectiveServerKey);

  if (userKey) {
    return {
      apiKey: userKey,
      baseUrl: (params.baseUrl || "").trim() || "https://api.deepseek.com/v1",
      model: (params.model || "").trim() || "deepseek-chat",
      managedByServer: false,
      isReviewer: auth.isReviewer,
      hasServerKeyConfigured,
    };
  }

  if (auth.allowed && effectiveServerKey) {
    return {
      apiKey: effectiveServerKey,
      baseUrl:
        (reviewerOverride?.baseUrl || "").trim() ||
        (process.env.FLOWSTAGE_LLM_BASE_URL || "").trim() ||
        (params.baseUrl || "").trim() ||
        "https://api.deepseek.com/v1",
      model:
        (reviewerOverride?.model || "").trim() ||
        (process.env.FLOWSTAGE_LLM_MODEL || "").trim() ||
        (params.model || "").trim() ||
        "deepseek-chat",
      managedByServer: true,
      isReviewer: auth.isReviewer,
      hasServerKeyConfigured,
    };
  }

  return {
    apiKey: "",
    baseUrl: (params.baseUrl || "").trim() || "https://api.deepseek.com/v1",
    model: (params.model || "").trim() || "deepseek-chat",
    managedByServer: false,
    isReviewer: auth.isReviewer,
    hasServerKeyConfigured,
  };
}
