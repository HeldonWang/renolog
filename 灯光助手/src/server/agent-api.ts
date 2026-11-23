import type http from "node:http";
import { AGENT_NAME } from "../agent/placeholder.ts";
import { createOpenAIProvider } from "../agent/provider.ts";
import { classifyScope } from "../agent/rules/scope.ts";
import { runAgentTurn } from "../agent/runtime.ts";
import { createSessionId, getSession, rememberTurn, resetSession } from "../agent/session.ts";
import type { AgentRoomContext } from "../agent/types.ts";
import { readEnvFile } from "./env.ts";
import { publicSettings } from "./settings.ts";

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(data)
  });
  res.end(data);
}

function sse(res: http.ServerResponse, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function chunkText(text: string, size = 14): string[] {
  const parts: string[] = [];
  for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size));
  return parts.length ? parts : [text];
}

type ChatBody = {
  message?: string;
  sessionId?: string;
  roomContext?: AgentRoomContext;
  reset?: boolean;
};

export async function handleAgentApi(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  readBody: () => Promise<string>
): Promise<boolean> {
  if (url.pathname === "/api/agent/status") {
    const settings = publicSettings(readEnvFile());
    json(res, 200, {
      status: settings.agentStatus,
      name: AGENT_NAME,
      hasKey: settings.hasKey,
      message: settings.hasKey
        ? `${AGENT_NAME}可以问家装照明。数字会走计算器。`
        : "还没填 API Key。去设置页粘贴接口后就能聊。"
    });
    return true;
  }

  if (url.pathname === "/api/agent/session" && req.method === "POST") {
    const body = JSON.parse((await readBody()) || "{}") as ChatBody;
    if (body.reset && body.sessionId) resetSession(body.sessionId);
    const session = getSession(body.sessionId || createSessionId());
    if (body.roomContext) session.roomContext = body.roomContext;
    json(res, 200, { sessionId: session.id, hasRoom: Boolean(session.roomContext) });
    return true;
  }

  if (url.pathname === "/api/agent/chat" && req.method === "POST") {
    const body = JSON.parse((await readBody()) || "{}") as ChatBody;
    const text = String(body.message || "").trim();
    if (!text) {
      json(res, 400, { error: "请先写一句照明问题。" });
      return true;
    }
    const session = getSession(body.sessionId || createSessionId());
    if (body.roomContext) session.roomContext = body.roomContext;

    const scoped = classifyScope(text, session.messages);
    if (scoped.action === "refuse") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive"
      });
      sse(res, "session", { sessionId: session.id });
      rememberTurn(session, text, scoped.message);
      for (const part of chunkText(scoped.message)) sse(res, "token", { text: part });
      sse(res, "done", { refused: true, usedTools: [], agentId: "lighting" });
      res.end();
      return true;
    }

    const settings = readEnvFile();
    if (!settings.apiKey) {
      json(res, 401, { error: "还没填 API Key。去设置页粘贴后再聊。" });
      return true;
    }

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    });
    sse(res, "session", { sessionId: session.id });

    try {
      const result = await runAgentTurn({
        userText: text,
        history: session.messages,
        roomContext: session.roomContext,
        provider: createOpenAIProvider({ baseUrl: settings.baseUrl, apiKey: settings.apiKey }),
        model: settings.model,
        onStatus: (status) => sse(res, "status", { text: status })
      });
      rememberTurn(session, text, result.reply);
      for (const part of chunkText(result.reply)) sse(res, "token", { text: part });
      sse(res, "done", { refused: result.refused, usedTools: result.usedTools, agentId: result.agentId });
    } catch (err) {
      sse(res, "error", { message: err instanceof Error ? err.message : "灯师傅这次没接上。" });
    }
    res.end();
    return true;
  }

  return false;
}
