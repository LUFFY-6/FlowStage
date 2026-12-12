/**
 * Server-Side Credential & Reviewer Identity Verification
 * - Reviewer accounts & invite codes are loaded strictly from server environment variables
 *   (FLOWSTAGE_REVIEWER_ACCOUNTS_JSON / FLOWSTAGE_REVIEWER_INVITE_CODE) — NEVER hardcoded in source or client bundles.
 * - Regular user accounts are persisted server-side in .data/users.json with scrypt password hashes + per-user salts.
 * - Never logs raw passwords or invite codes.
 */

import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { sanitizeOwnerId } from "./session-auth";

export interface ReviewerAccountConfig {
  id: string;
  username: string;
  password: string;
  name: string;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

interface StoredServerUser {
  id: string;
  identifier: string;
  name: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function timingSafeStringEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a, "utf8").digest();
  const hb = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(ha, hb);
}

/**
 * Loads configured reviewer accounts from server environment.
 * Expected JSON format:
 *   FLOWSTAGE_REVIEWER_ACCOUNTS_JSON='[{"id":"reviewer-1","username":"judge1@review.local","password":"...","name":"评审专家 A"}]'
 */
export function loadConfiguredReviewers(): ReviewerAccountConfig[] {
  const raw = (process.env.FLOWSTAGE_REVIEWER_ACCOUNTS_JSON || "").trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: ReviewerAccountConfig[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const id = sanitizeOwnerId(String(rec.id || rec.username || ""));
      const username = String(rec.username || "").trim().toLowerCase();
      const password = String(rec.password || "");
      const name = String(rec.name || "评审专家").trim().slice(0, 48);
      const apiKey = typeof rec.apiKey === "string" ? rec.apiKey.trim() : undefined;
      const baseUrl = typeof rec.baseUrl === "string" ? rec.baseUrl.trim() : undefined;
      const model = typeof rec.model === "string" ? rec.model.trim() : undefined;
      if (id && username && password.length >= 6) {
        out.push({ id, username, password, name, apiKey, baseUrl, model });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function verifyReviewerCredentials(params: {
  identifier: string;
  password: string;
  inviteCode?: string;
}): { ok: true; ownerId: string; name: string; role: "reviewer" } | { ok: false } {
  const cleanId = params.identifier.trim().toLowerCase();
  const password = params.password || "";
  if (!cleanId) return { ok: false };

  // Method 1: Named reviewer accounts configured in FLOWSTAGE_REVIEWER_ACCOUNTS_JSON
  const reviewers = loadConfiguredReviewers();
  for (const rev of reviewers) {
    if (
      (rev.username === cleanId || rev.id.toLowerCase() === cleanId) &&
      password.length > 0 &&
      timingSafeStringEqual(password, rev.password)
    ) {
      return {
        ok: true,
        ownerId: rev.id,
        name: rev.name,
        role: "reviewer",
      };
    }
  }

  // Method 2: Server-configured invite code + independent reviewer identifier (e.g. judge01)
  const expectedInvite = (process.env.FLOWSTAGE_REVIEWER_INVITE_CODE || "").trim();
  const providedInvite = (params.inviteCode || "").trim();
  if (
    expectedInvite.length >= 8 &&
    providedInvite.length > 0 &&
    timingSafeStringEqual(providedInvite, expectedInvite)
  ) {
    const derivedOwner = sanitizeOwnerId(`reviewer_${cleanId}`);
    return {
      ok: true,
      ownerId: derivedOwner,
      name: `评审专家 (${cleanId.slice(0, 20)})`,
      role: "reviewer",
    };
  }

  return { ok: false };
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 32).toString("hex");
}

async function readServerUsers(): Promise<StoredServerUser[]> {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredServerUser[]) : [];
  } catch {
    return [];
  }
}

async function writeServerUsers(users: StoredServerUser[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${USERS_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(users, null, 2), "utf8");
  await fs.rename(tmp, USERS_FILE);
}

export async function registerRegularUser(params: {
  identifier: string;
  password: string;
  name: string;
}): Promise<
  | { ok: true; ownerId: string; name: string; identifier: string; role: "user" }
  | { ok: false; error: string }
> {
  const cleanId = params.identifier.trim().toLowerCase();
  const password = params.password || "";
  const name = params.name.trim().slice(0, 48) || cleanId.split("@")[0] || "学员";

  if (!cleanId || cleanId.length < 3) {
    return { ok: false, error: "请输入有效的邮箱、手机号或用户名" };
  }
  if (password.length < 6) {
    return { ok: false, error: "密码长度至少为 6 位" };
  }

  // Prevent registering an identifier reserved for configured reviewer accounts
  const reviewers = loadConfiguredReviewers();
  if (reviewers.some((r) => r.username === cleanId || r.id.toLowerCase() === cleanId)) {
    return { ok: false, error: "该账号不可注册，请直接登录" };
  }

  const users = await readServerUsers();
  if (users.some((u) => u.identifier === cleanId)) {
    return { ok: false, error: "该账号已注册，请直接登录" };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const ownerId = sanitizeOwnerId(`usr_${crypto.randomBytes(6).toString("hex")}`);
  const record: StoredServerUser = {
    id: ownerId,
    identifier: cleanId,
    name,
    salt,
    passwordHash: hashPasswordScrypt(password, salt),
    createdAt: new Date().toISOString(),
  };

  users.push(record);
  await writeServerUsers(users);
  return { ok: true, ownerId, name, identifier: cleanId, role: "user" };
}

export async function verifyRegularUserCredentials(params: {
  identifier: string;
  password: string;
}): Promise<
  | { ok: true; ownerId: string; name: string; identifier: string; role: "user" }
  | { ok: false; error: string }
> {
  const cleanId = params.identifier.trim().toLowerCase();
  const password = params.password || "";
  if (!cleanId || !password) {
    return { ok: false, error: "请输入账号和密码" };
  }

  const users = await readServerUsers();
  const found = users.find((u) => u.identifier === cleanId);
  if (!found) {
    return { ok: false, error: "账号或密码不正确" };
  }

  const actualHash = hashPasswordScrypt(password, found.salt);
  if (!timingSafeStringEqual(actualHash, found.passwordHash)) {
    return { ok: false, error: "账号或密码不正确" };
  }

  return {
    ok: true,
    ownerId: found.id,
    name: found.name,
    identifier: found.identifier,
    role: "user",
  };
}
