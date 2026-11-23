import { HOME_PRACTICE } from "../../knowledge/home-practice.ts";
import { planRoom, type RoomPlan, type RoomPlanInput } from "../../calc/room-plan.ts";
import type { LayerKey } from "../../calc/layers.ts";
import type { RoomKey } from "../../knowledge/illuminance.ts";
import type { ToolDef } from "../types.ts";

function asNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asRoom(value: unknown): RoomKey {
  const key = String(value || "living");
  const allowed: RoomKey[] = ["living", "bedroom", "kitchen", "bathroom", "dining", "hallway", "study"];
  return (allowed.includes(key as RoomKey) ? key : "living") as RoomKey;
}

function asLayers(value: unknown): LayerKey[] {
  if (!Array.isArray(value) || value.length === 0) return ["ambient"];
  const allowed: LayerKey[] = ["ambient", "accent", "mood"];
  const layers = value.filter((item): item is LayerKey => allowed.includes(item as LayerKey));
  return layers.length ? layers : ["ambient"];
}

export function slimPlan(plan: RoomPlan) {
  return {
    targetLux: plan.targetLux,
    areaM2: plan.areaM2,
    totalLumens: plan.totalLumens,
    deliveredLumens: plan.deliveredLumens,
    estimatedLux: plan.estimatedLux,
    totalWatts: plan.totalWatts,
    efficacy: plan.efficacy,
    cu: plan.cu,
    mf: plan.mf,
    picks: plan.picks.map((item) => ({
      role: item.role,
      label: item.label,
      qty: item.qtyLabel,
      count: item.count,
      lumens: item.deliveredLumens,
      lumensEach: item.lumensEach,
      watts: item.watts,
      efficacy: item.efficacy,
      cutoutMm: item.cutoutMm
    })),
    disclaimer: HOME_PRACTICE.disclaimer
  };
}

export const PLAN_ROOM_TOOL: ToolDef = {
  name: "plan_room",
  description: "按房间尺寸和照明角色算出目标照度、所需流明和推荐规格。有具体长宽层高时必须先调用。",
  label: "正在算这一间",
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      lengthM: { type: "number", description: "房间长度，米" },
      widthM: { type: "number", description: "房间宽度，米" },
      ceilingM: { type: "number", description: "层高，米" },
      room: {
        type: "string",
        enum: ["living", "bedroom", "kitchen", "bathroom", "dining", "hallway", "study"]
      },
      standard: { type: "string", enum: ["comfort", "gb"] },
      level: { type: "string", enum: ["standard", "low", "high", "task"] },
      layers: { type: "array", items: { type: "string", enum: ["ambient", "accent", "mood"] } }
    },
    required: ["lengthM", "widthM", "ceilingM", "room"]
  },
  execute(args) {
    const input: RoomPlanInput = {
      lengthM: asNumber(args.lengthM, 0),
      widthM: asNumber(args.widthM, 0),
      ceilingM: asNumber(args.ceilingM, 2.7),
      room: asRoom(args.room),
      standard: args.standard === "gb" ? "gb" : "comfort",
      level:
        args.level === "low" || args.level === "high" || args.level === "task" ? args.level : "standard",
      layers: asLayers(args.layers)
    };
    return {
      ...slimPlan(planRoom(input)),
      lengthM: input.lengthM,
      widthM: input.widthM,
      ceilingM: input.ceilingM
    };
  }
};
