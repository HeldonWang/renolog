import { HANDBOOK, readHandbook } from "./handbook.ts";
import { CHAIN_PROMPT } from "./prompts/chain.ts";
import { RULES_PROMPT } from "./prompts/rules.ts";
import type { SpecialistDef } from "./specialists/types.ts";
import type { AgentDef, AgentRoomContext, SkillDef } from "./types.ts";

export function knowledgeBlock(topics: string[]): string {
  const parts: string[] = [];
  for (const topic of topics) {
    const card = topic in HANDBOOK ? HANDBOOK[topic] : readHandbook(topic);
    if ("body" in card && card.body) parts.push(`### ${card.title}\n${card.body}`);
  }
  return parts.join("\n\n");
}

export function buildSystemPrompt(
  agent: AgentDef,
  skills: SkillDef[],
  specialists: SpecialistDef[],
  room?: AgentRoomContext,
  extraKnowledge?: string
): string {
  const specialistBlock = specialists
    .map((item) => `## 顾问席：${item.name}\n${item.persona}`)
    .join("\n\n");
  const skillBlock = skills.map((item) => `## 技能：${item.title}\n${item.body}`).join("\n\n");
  const roomBlock = room
    ? `当前房间：${room.room}，约 ${room.lengthM}×${room.widthM} m，层高 ${room.ceilingM} m。${room.summary || ""}`
    : "当前没有带入房间。缺长宽层高就问，不要猜。";
  const knowledge = extraKnowledge ? `## 本轮手册\n${extraKnowledge}` : "";
  return [
    `你是${agent.name}。${agent.persona}`,
    RULES_PROMPT,
    CHAIN_PROMPT,
    specialistBlock,
    skillBlock,
    knowledge,
    roomBlock
  ]
    .filter(Boolean)
    .join("\n\n");
}
