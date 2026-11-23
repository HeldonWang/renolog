import { downlightSpacing, layoutGrid } from "../../calc/layout.ts";
import type { ToolDef } from "../types.ts";

function num(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export const LAYOUT_TOOL: ToolDef = {
  name: "layout_downlights",
  description: "按层高和光束角估算筒灯间距和行列。有房间长宽时调用。",
  label: "正在排筒灯间距",
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      lengthM: { type: "number" },
      widthM: { type: "number" },
      ceilingM: { type: "number" },
      beamDeg: { type: "number", description: "光束角，常见 60" }
    },
    required: ["lengthM", "widthM", "ceilingM"]
  },
  execute(args) {
    const ceilingM = num(args.ceilingM, 2.7);
    const mountingM = Math.max(0.5, ceilingM - 0.75);
    const beamDeg = num(args.beamDeg, 60);
    const spacingM = Math.round(downlightSpacing({ mountingM, beamDeg }) * 100) / 100;
    const grid = layoutGrid({
      lengthM: num(args.lengthM, 0),
      widthM: num(args.widthM, 0),
      maxSpacingM: spacingM
    });
    return {
      mountingM: Math.round(mountingM * 100) / 100,
      beamDeg,
      spacingM,
      rows: grid.rows,
      cols: grid.cols,
      count: grid.count,
      cutoutMm: [75, 90]
    };
  }
};
