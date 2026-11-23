import { randomUUID } from "node:crypto";
import type { AgentRoomContext, HistoryMessage } from "./types.ts";

export type AgentSession = {
  id: string;
  messages: HistoryMessage[];
  roomContext?: AgentRoomContext;
};

const sessions = new Map<string, AgentSession>();

export function createSessionId(): string {
  return randomUUID();
}

export function getSession(id: string): AgentSession {
  const existing = sessions.get(id);
  if (existing) return existing;
  const created: AgentSession = { id, messages: [] };
  sessions.set(id, created);
  return created;
}

export function resetSession(id: string): AgentSession {
  const created: AgentSession = { id, messages: [] };
  sessions.set(id, created);
  return created;
}

export function rememberTurn(session: AgentSession, userText: string, reply: string): void {
  session.messages.push({ role: "user", content: userText });
  session.messages.push({ role: "assistant", content: reply });
  if (session.messages.length > 24) {
    session.messages = session.messages.slice(-24);
  }
}
