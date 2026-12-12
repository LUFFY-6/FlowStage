import { NextResponse } from "next/server";
import crypto from "node:crypto";
import {
  FLOWSTAGE_MCP_PROMPTS,
  FLOWSTAGE_MCP_RESOURCES,
  FLOWSTAGE_MCP_TOOLS,
  executeFlowStageMcpToolAsync,
  getFlowStageMcpPrompt,
  readFlowStageMcpResource,
  type AgentToolContext,
} from "@/lib/mcp/flowstage-tools";
import { readVerifiedSessionFromRequest } from "@/lib/security/session-auth";

function isMcpAuthorized(request: Request): boolean {
  const configuredToken = (process.env.FLOWSTAGE_MCP_API_TOKEN || "").trim();
  // Open for local competition / MCP Inspector verification when no server token is enforced
  if (!configuredToken) return true;

  // Accept either Bearer token or valid HMAC session cookie
  const session = readVerifiedSessionFromRequest(request);
  if (session) return true;

  const authHeader = (request.headers.get("authorization") || "").trim();
  const provided = authHeader.replace(/^Bearer\s+/i, "");
  if (!provided) return false;

  const ha = crypto.createHash("sha256").update(provided).digest();
  const hb = crypto.createHash("sha256").update(configuredToken).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/**
 * Full-Spectrum Model Context Protocol (MCP) JSON-RPC 2.0 Endpoint
 * Supports: initialize, ping, notifications/*, tools/list, tools/call,
 *           resources/list, resources/read, prompts/list, prompts/get
 */
export async function GET() {
  return NextResponse.json({
    protocol: "MCP",
    protocolVersion: "2024-11-05",
    serverInfo: {
      name: "flowstage-mcp-server",
      version: "2.0.0",
    },
    capabilities: {
      tools: { listChanged: false },
      resources: { subscribe: false, listChanged: false },
      prompts: { listChanged: false },
    },
    authProtected: Boolean((process.env.FLOWSTAGE_MCP_API_TOKEN || "").trim()),
    toolCount: FLOWSTAGE_MCP_TOOLS.length,
    resourceCount: FLOWSTAGE_MCP_RESOURCES.length,
    promptCount: FLOWSTAGE_MCP_PROMPTS.length,
    tools: FLOWSTAGE_MCP_TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
    })),
    resources: FLOWSTAGE_MCP_RESOURCES,
    prompts: FLOWSTAGE_MCP_PROMPTS,
  });
}

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: {
    name?: string;
    uri?: string;
    arguments?: Record<string, unknown>;
    context?: AgentToolContext;
  };
}

export async function POST(request: Request) {
  if (!isMcpAuthorized(request)) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32001,
          message: "Unauthorized MCP request: provide valid Bearer token or session cookie.",
        },
      },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as JsonRpcRequest;
    const id = body.id ?? null;
    const method = body.method || "";

    if (method === "initialize") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
            prompts: { listChanged: false },
          },
          serverInfo: { name: "flowstage-mcp-server", version: "2.0.0" },
        },
      });
    }

    if (
      method === "notifications/initialized" ||
      method.startsWith("notifications/")
    ) {
      return new NextResponse(null, { status: 202 });
    }

    if (method === "ping") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {},
      });
    }

    if (method === "tools/list") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          tools: FLOWSTAGE_MCP_TOOLS,
        },
      });
    }

    if (method === "tools/call") {
      const toolName = body.params?.name || "";
      const args = body.params?.arguments || {};
      const ctx = body.params?.context || {};

      const execution = await executeFlowStageMcpToolAsync(toolName, args, ctx);
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(execution),
            },
          ],
          isError: !execution.ok,
          structuredContent: execution,
        },
      });
    }

    if (method === "resources/list") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          resources: FLOWSTAGE_MCP_RESOURCES,
        },
      });
    }

    if (method === "resources/read") {
      const uri = String(body.params?.uri || "");
      const res = readFlowStageMcpResource(uri, body.params?.context || {});
      if (!res.ok) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: res.text },
          },
          { status: 404 }
        );
      }
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri: res.uri,
              mimeType: res.mimeType,
              text: res.text,
            },
          ],
        },
      });
    }

    if (method === "prompts/list") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          prompts: FLOWSTAGE_MCP_PROMPTS,
        },
      });
    }

    if (method === "prompts/get") {
      const promptName = String(body.params?.name || "");
      const rawArgs = (body.params?.arguments || {}) as Record<string, string>;
      const promptRes = getFlowStageMcpPrompt(promptName, rawArgs);
      if (!promptRes.ok) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: promptRes.description },
          },
          { status: 404 }
        );
      }
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          description: promptRes.description,
          messages: promptRes.messages,
        },
      });
    }

    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message:
            err instanceof Error ? err.message : "Invalid JSON-RPC payload",
        },
      },
      { status: 400 }
    );
  }
}
