import { execSync } from "node:child_process";
import { ProxyAgent, fetch as undiciFetch } from "undici";

let cachedProxyUrl: string | null | undefined = undefined;
let cachedAt = 0;

function normalizeProxyUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Handle Windows per-protocol string like "http=127.0.0.1:7897;https=127.0.0.1:7897"
  if (trimmed.includes("=")) {
    const parts = trimmed.split(";").map((p) => p.trim());
    const httpsPart = parts.find((p) => p.toLowerCase().startsWith("https="));
    const httpPart = parts.find((p) => p.toLowerCase().startsWith("http="));
    const picked = (httpsPart || httpPart || parts[0]).split("=")[1]?.trim();
    if (!picked) return null;
    return /^https?:\/\//i.test(picked) ? picked : `http://${picked}`;
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export function detectSystemProxyUrl(): string | null {
  const envProxy =
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY ||
    process.env.http_proxy ||
    process.env.ALL_PROXY ||
    process.env.all_proxy;

  if (envProxy) {
    return normalizeProxyUrl(envProxy);
  }

  const now = Date.now();
  if (cachedProxyUrl !== undefined && now - cachedAt < 30_000) {
    return cachedProxyUrl;
  }

  if (process.platform === "win32") {
    try {
      const out = execSync(
        'reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings"',
        { encoding: "utf8", timeout: 1500, windowsHide: true }
      );
      const enableMatch = out.match(/ProxyEnable\s+REG_DWORD\s+0x([0-9a-fA-F]+)/i);
      const serverMatch = out.match(/ProxyServer\s+REG_SZ\s+(.+)/i);
      const isEnabled = enableMatch && parseInt(enableMatch[1], 16) === 1;
      if (isEnabled && serverMatch && serverMatch[1]) {
        cachedProxyUrl = normalizeProxyUrl(serverMatch[1]);
        cachedAt = now;
        return cachedProxyUrl;
      }
    } catch {
      // ignore registry read error
    }
  }

  cachedProxyUrl = null;
  cachedAt = now;
  return null;
}

export async function proxyFetch(
  url: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  } = {}
) {
  const proxyUrl = detectSystemProxyUrl();
  const signal = AbortSignal.timeout(init.timeoutMs ?? 25000);

  if (proxyUrl) {
    try {
      const dispatcher = new ProxyAgent(proxyUrl);
      return await undiciFetch(url, {
        method: init.method,
        headers: init.headers,
        body: init.body,
        signal,
        dispatcher,
      });
    } catch (proxyErr) {
      // If proxy itself failed to connect, fall back to direct fetch
      const msg = proxyErr instanceof Error ? proxyErr.message : "";
      if (/ECONNREFUSED|proxy/i.test(msg)) {
        return await undiciFetch(url, {
          method: init.method,
          headers: init.headers,
          body: init.body,
          signal,
        });
      }
      throw proxyErr;
    }
  }

  return await undiciFetch(url, {
    method: init.method,
    headers: init.headers,
    body: init.body,
    signal,
  });
}
