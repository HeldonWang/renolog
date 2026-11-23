import { AMBIENCE_SPECIALIST } from "./ambience.ts";
import { CALC_SPECIALIST } from "./calc.ts";
import { POWER_SPECIALIST } from "./power.ts";
import type { SpecialistDef } from "./types.ts";

const SPECIALISTS: SpecialistDef[] = [CALC_SPECIALIST, AMBIENCE_SPECIALIST, POWER_SPECIALIST];

export function listSpecialists(): SpecialistDef[] {
  return SPECIALISTS;
}

export function pickSpecialists(text: string): SpecialistDef[] {
  const hit = SPECIALISTS.filter((item) => item.match(text));
  if (hit.length) return hit;
  return [CALC_SPECIALIST];
}

export function specialistToolNames(specialists: SpecialistDef[]): string[] {
  const names = new Set<string>(["handbook", "refuse"]);
  for (const item of specialists) {
    for (const name of item.toolNames) names.add(name);
  }
  return [...names];
}

export function specialistTopics(specialists: SpecialistDef[]): string[] {
  const topics = new Set<string>();
  for (const item of specialists) {
    for (const topic of item.handbookTopics) topics.add(topic);
  }
  return [...topics];
}
