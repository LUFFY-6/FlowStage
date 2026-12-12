import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "fs_session";

export type SessionRole = "user" | "reviewer";

export interface VerifiedSession {
  ownerId: string;
  name: string;
  role: SessionRole;
  iat: number;
  exp: number;
}

function getSigningSecret(): string {
  const envSecret =
    process.env.FLOWSTAGE_SESSION_SECRET ||
    process.env.FLOWSTAGE_LLM_API_KEY ||
    "";
  if (envSecret.trim().length >= 16) return envSecret.trim();
  // Deterministic process-local fallback secret for local development / evaluation
  return "flowstage-local-hmac-secret-2026-v2-do-not-expose";
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function sanitizeOwnerId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
  return cleaned || "user_anon";
}

export function createSessionToken(params: {
  ownerId: string;
  name: string;
  role?: SessionRole;
  ttlSeconds?: number;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: VerifiedSession = {
    ownerId: sanitizeOwnerId(params.ownerId),
    name: params.name.trim().slice(0, 48) || "学员",
    role: params.role === "reviewer" ? "reviewer" : "user",
    iat: now,
    exp: now + (params.ttlSeconds ?? 60 * 60 * 24 * 7),
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | null | undefined): VerifiedSession | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as Partial<VerifiedSession>;
    if (!parsed?.ownerId || typeof parsed.exp !== "number") return null;
    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp < now) return null;
    return {
      ownerId: parsed.ownerId,
      name: parsed.name || "学员",
      role: parsed.role === "reviewer" ? "reviewer" : "user",
      iat: typeof parsed.iat === "number" ? parsed.iat : now,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function readVerifiedSessionFromRequest(request: Request): VerifiedSession | null {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  return verifySessionToken(cookieToken);
}

export function isHttpsRequest(request?: Request): boolean {
  if (!request) return false;
  const forwardedProto = (request.headers.get("x-forwarded-proto") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (forwardedProto) return forwardedProto === "https";
  return request.url.toLowerCase().startsWith("https://");
}

export function buildSessionSetCookieHeader(
  token: string,
  maxAgeSec = 60 * 60 * 24 * 7,
  request?: Request
): string {
  const securePart = isHttpsRequest(request) ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}${securePart}`;
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}
