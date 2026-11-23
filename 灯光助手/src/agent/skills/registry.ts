import type { AgentDef, SkillDef } from "../types.ts";
import { CIRCUIT_SKILL } from "./circuit.ts";
import { COLOR_SKILL } from "./color.ts";
import { LAYERS_SKILL } from "./layers.ts";
import { ROOM_SKILL } from "./room.ts";
import { SITE_SKILL } from "./site.ts";
import { STRIP_SKILL } from "./strip.ts";

const SKILLS: Record<string, SkillDef> = {
  [ROOM_SKILL.id]: ROOM_SKILL,
  [COLOR_SKILL.id]: COLOR_SKILL,
  [LAYERS_SKILL.id]: LAYERS_SKILL,
  [STRIP_SKILL.id]: STRIP_SKILL,
  [CIRCUIT_SKILL.id]: CIRCUIT_SKILL,
  [SITE_SKILL.id]: SITE_SKILL
};

export function getSkill(id: string): SkillDef | undefined {
  return SKILLS[id];
}

export function pickSkills(agent: AgentDef, userText: string): SkillDef[] {
  const chosen = new Set(agent.alwaysSkillIds);
  for (const id of agent.skillIds) {
    const skill = SKILLS[id];
    if (skill?.match(userText)) chosen.add(id);
  }
  return [...chosen].map((id) => SKILLS[id]).filter((item): item is SkillDef => Boolean(item));
}
