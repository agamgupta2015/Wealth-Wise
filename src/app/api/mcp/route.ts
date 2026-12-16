import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import {
  callMcpTool,
  MCP_PROTOCOL_VERSION,
  MCP_RESOURCES,
  MCP_TOOLS,
  readMcpResource,
} from "@/services/mcp-server";

/**
 * GET /api/mcp
 * Returns MCP Server capabilities, tool catalog, resources, and the signed-in user's MCP audit trail.
 */
export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const logs = await db.listMcpActionLogs(auth.session.userId);
    return NextResponse.json({
      protocolVersion: MCP_PROTOCOL_VERSION,
      serverInfo: {
        name: "paytm-wealthwise-mcp",
        version: "1.0.0",
        mode: "Paytm Ecosystem Sandbox",
      },
      tools: MCP_TOOLS,
      resources: MCP_RESOURCES,
      logs,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * POST /api/mcp
 * Standards-compliant JSON-RPC 2.0 Model Context Protocol (MCP) Server endpoint.
 * Supports: initialize, tools/list, tools/call, resources/list, resources/read
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const body = (await req.json()) as {
      jsonrpc?: string;
      id?: string | number | null;
      method?: string;
      params?: Record<string, unknown>;
    };

    const id = body.id ?? 1;
    const method = body.method;

    if (!method) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          error: { code: -32600, message: "Invalid JSON-RPC request: missing method" },
        },
        { status: 400 }
      );
    }

    if (method === "initialize") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          serverInfo: { name: "paytm-wealthwise-mcp", version: "1.0.0" },
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
          },
        },
      });
    }

    if (method === "tools/list") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          tools: MCP_TOOLS.map((t) => ({
            name: t.name,
            description: t.description,
            inputSchema: t.inputSchema,
          })),
        },
      });
    }

    if (method === "tools/call") {
      const toolName = String(body.params?.name || "");
      const args = (body.params?.arguments as Record<string, unknown>) || {};
      const analysis = await callMcpTool(auth.session.userId, toolName, args);

      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: `${analysis.headline}\n\n${analysis.findings.join("\n")}\n\nProposed Action: ${analysis.proposedAction.label}: ${analysis.proposedAction.description}`,
            },
          ],
          structuredContent: analysis,
          isError: false,
        },
      });
    }

    if (method === "resources/list") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: { resources: MCP_RESOURCES },
      });
    }

    if (method === "resources/read") {
      const uri = String(body.params?.uri || "");
      const resource = await readMcpResource(auth.session.userId, uri);
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri: resource.uri,
              mimeType: resource.mimeType,
              text: JSON.stringify(resource.data, null, 2),
            },
          ],
        },
      });
    }

    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      },
      { status: 404 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
