import { describe, expect, it } from "vitest";
import { planRoom } from "../src/calc/room-plan.ts";
import { executeTool, listToolNames } from "../src/agent/tools/registry.ts";

const living = {
  lengthM: 5,
  widthM: 4,
  ceilingM: 2.8,
  room: "living",
  layers: ["ambient"]
};

describe("agent tools", () => {
  it("starts with a tool set covering room, layout, convert and electrical", () => {
    expect(listToolNames().sort()).toEqual(
      [
        "circuit_load",
        "convert_lm_w",
        "handbook",
        "layout_downlights",
        "plan_room",
        "refuse",
        "strip_psu",
        "voltage_drop"
      ].sort()
    );
  });

  it("plan_room matches the calculator for the same room", () => {
    const calc = planRoom({ ...living, layers: ["ambient"] });
    const tool = executeTool("plan_room", living);
    expect(tool).toMatchObject({
      targetLux: calc.targetLux,
      totalLumens: calc.totalLumens,
      deliveredLumens: calc.deliveredLumens,
      totalWatts: calc.totalWatts
    });
    expect(JSON.stringify(tool)).not.toContain("<svg");
  });

  it("strip_psu keeps 1.2 headroom", () => {
    const out = executeTool("strip_psu", { wattsPerM: 10, meters: 8, volts: 24 }) as { psuW: number };
    expect(out.psuW).toBeGreaterThanOrEqual(96);
  });

  it("refuse returns the short off-topic copy", () => {
    const out = executeTool("refuse", { reason: "off_topic" });
    expect(out).toMatchObject({ refused: true, message: expect.stringContaining("照明") });
  });
});
