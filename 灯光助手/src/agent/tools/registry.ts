import type { ToolDef } from "../types.ts";
import { CONVERT_TOOL } from "./convert.ts";
import { CIRCUIT_LOAD_TOOL, STRIP_PSU_TOOL, VOLTAGE_DROP_TOOL } from "./electrical.ts";
import { HANDBOOK_TOOL } from "./handbook.ts";
import { LAYOUT_TOOL } from "./layout.ts";
import { PLAN_ROOM_TOOL } from "./plan-room.ts";
import { REFUSE_TOOL } from "./refuse.ts";

const TOOLS: Record<string, ToolDef> = {
  [PLAN_ROOM_TOOL.name]: PLAN_ROOM_TOOL,
  [LAYOUT_TOOL.name]: LAYOUT_TOOL,
  [CONVERT_TOOL.name]: CONVERT_TOOL,
  [STRIP_PSU_TOOL.name]: STRIP_PSU_TOOL,
  [VOLTAGE_DROP_TOOL.name]: VOLTAGE_DROP_TOOL,
  [CIRCUIT_LOAD_TOOL.name]: CIRCUIT_LOAD_TOOL,
  [HANDBOOK_TOOL.name]: HANDBOOK_TOOL,
  [REFUSE_TOOL.name]: REFUSE_TOOL
};

export function getTool(name: string): ToolDef | undefined {
  return TOOLS[name];
}

export function listToolNames(): string[] {
  return Object.keys(TOOLS);
}

export function toolsFor(names: string[]): ToolDef[] {
  return names.map((name) => TOOLS[name]).filter((item): item is ToolDef => Boolean(item));
}

export function executeTool(name: string, args: Record<string, unknown>): unknown {
  const tool = getTool(name);
  if (!tool) return { error: `没有「${name}」这个工具。` };
  try {
    return tool.execute(args || {});
  } catch (err) {
    return { error: err instanceof Error ? err.message : "工具执行失败" };
  }
}
