import type { LayerKey } from "../calc/layers.ts";
import type { BrightnessLevel, RoomKey, Standard } from "../knowledge/illuminance.ts";

export type AgentId = string;
export type SkillId = string;

export type AgentRoomContext = {
  lengthM: number;
  widthM: number;
  ceilingM: number;
  room: RoomKey;
  standard?: Standard;
  level?: BrightnessLevel;
  layers?: LayerKey[];
  summary?: string;
};

export type HistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type SkillDef = {
  id: SkillId;
  title: string;
  when: string;
  body: string;
  match: (text: string) => boolean;
};

export type AgentDef = {
  id: AgentId;
  name: string;
  persona: string;
  skillIds: SkillId[];
  alwaysSkillIds: SkillId[];
  toolNames: string[];
};

export type ToolJsonSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties?: boolean;
};

export type ToolDef = {
  name: string;
  description: string;
  label: string;
  parameters: ToolJsonSchema;
  execute: (args: Record<string, unknown>) => unknown;
};
