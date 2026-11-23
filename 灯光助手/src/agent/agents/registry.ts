import type { AgentDef } from "../types.ts";
import { LIGHTING_AGENT } from "./lighting.ts";

/** 以后加电气顾问、看图顾问：在这里多登记一条，再改 routeAgent。 */
const AGENTS: Record<string, AgentDef> = {
  [LIGHTING_AGENT.id]: LIGHTING_AGENT
};

export function listAgents(): AgentDef[] {
  return Object.values(AGENTS);
}

export function getAgent(id: string): AgentDef {
  return AGENTS[id] ?? LIGHTING_AGENT;
}

export function routeAgent(_text: string): AgentDef {
  return LIGHTING_AGENT;
}
