import { lumensFromWatts, wattsFromLumens } from "../../calc/convert.ts";
import { KIND_EFFICACY } from "../../knowledge/fixtures.ts";
import type { ToolDef } from "../types.ts";

function num(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export const CONVERT_TOOL: ToolDef = {
  name: "convert_lm_w",
  description: "流明和瓦互换。kind 可选 downlight/ceiling/spot，默认筒灯 90 lm/W。",
  label: "正在换算流明和瓦",
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      lumens: { type: "number" },
      watts: { type: "number" },
      kind: { type: "string", enum: ["downlight", "ceiling", "spot"] }
    }
  },
  execute(args) {
    const kind = String(args.kind || "downlight");
    const lmPerW =
      kind === "ceiling" ? KIND_EFFICACY.ceiling : kind === "spot" ? KIND_EFFICACY.spot : KIND_EFFICACY.downlight;
    const lumens = num(args.lumens, Number.NaN);
    const watts = num(args.watts, Number.NaN);
    if (Number.isFinite(lumens) && lumens >= 0) {
      return { kind, lmPerW, lumens, watts: wattsFromLumens(lumens, lmPerW) };
    }
    if (Number.isFinite(watts) && watts >= 0) {
      return { kind, lmPerW, watts, lumens: lumensFromWatts(watts, lmPerW) };
    }
    return { error: "请提供流明或瓦数。" };
  }
};
