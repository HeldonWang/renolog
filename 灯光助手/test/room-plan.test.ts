import { describe, expect, it } from "vitest";
import { planRoom } from "../src/calc/room-plan.ts";

const livingBase = {
  lengthM: 5,
  widthM: 4,
  ceilingM: 2.8,
  room: "living" as const,
  standard: "comfort" as const,
  level: "standard" as const,
  ceiling: "white" as const,
  wall: "beige" as const,
  floor: "light_wood" as const,
  cleanliness: "normal" as const,
  layers: ["ambient"] as Array<"ambient" | "accent" | "mood">,
  rateYuan: 0.5,
  hoursPerDay: 4
};

describe("room plan", () => {
  it("returns the same numbers when called twice with the same input", () => {
    const a = planRoom(livingBase);
    const b = planRoom(livingBase);
    expect(a).toEqual(b);
  });

  it("needs a few thousand lumens for a 5 by 4 living room at comfort", () => {
    const plan = planRoom(livingBase);
    expect(plan.targetLux).toBe(150);
    expect(plan.areaM2).toBe(20);
    expect(plan.totalLumens).toBeGreaterThan(5000);
    expect(plan.totalLumens).toBeLessThan(8000);
    expect(plan.cu).toBeGreaterThan(0.5);
    expect(plan.mf).toBe(0.8);
  });

  it("recommends a downlight grid instead of one oversized fixture", () => {
    const plan = planRoom(livingBase);
    expect(plan.downlight.count).toBeGreaterThanOrEqual(4);
    expect(plan.downlight.cutoutMm).toBeGreaterThanOrEqual(75);
    expect(plan.layout.svg).toContain("pl-downlight");
  });

  it("does not increase total lumens when a mood layer is added", () => {
    const downOnly = planRoom(livingBase);
    const withMood = planRoom({
      ...livingBase,
      layers: ["ambient", "mood"],
      stripMeters: 8
    });
    expect(withMood.totalLumens).toBe(downOnly.totalLumens);
    expect(withMood.downlight.neededLumens).toBeLessThan(downOnly.downlight.neededLumens);
    expect(withMood.strip.neededLumens).toBeGreaterThan(0);
  });

  it("sizes a ceiling light to cover the ambient lumen budget", () => {
    const plan = planRoom({
      ...livingBase,
      roleFixtures: { ambient: ["ceiling"] }
    });
    expect(plan.downlight.count).toBe(0);
    const ceil = plan.picks.find((item) => item.kind === "ceiling");
    expect(ceil).toBeTruthy();
    expect(ceil!.deliveredLumens).toBeGreaterThanOrEqual(plan.split.ambient);
    expect(plan.layout.svg).toContain("pl-ceiling");
  });

  it("sizes mixed ambient fixtures from common wattages, not one undersized ceiling", () => {
    const plan = planRoom({
      ...livingBase,
      roleFixtures: { ambient: ["ceiling", "downlight"] }
    });
    const ceil = plan.picks.find((item) => item.kind === "ceiling");
    const down = plan.picks.find((item) => item.kind === "downlight");
    expect(ceil?.count).toBeGreaterThanOrEqual(1);
    expect(ceil?.watts).toBeGreaterThanOrEqual(18);
    expect(down?.count).toBeGreaterThanOrEqual(4);
    expect(down!.watts).toBeGreaterThanOrEqual(7);
    expect(ceil!.deliveredLumens + down!.deliveredLumens).toBeGreaterThanOrEqual(plan.split.ambient);
  });

  it("draws every selected fixture type on the ceiling plan", () => {
    const plan = planRoom({
      ...livingBase,
      layers: ["ambient", "accent", "mood"],
      roleFixtures: { ambient: ["ceiling", "downlight"], accent: ["spot"], mood: ["strip", "floor"] }
    });
    const kinds = plan.picks.map((item) => item.kind).sort();
    expect(kinds).toEqual(["ceiling", "downlight", "floor", "spot", "strip"]);
    expect(plan.layout.svg).toContain("pl-ceiling");
    expect(plan.layout.svg).toContain("pl-downlight");
    expect(plan.layout.svg).toContain("pl-spot");
    expect(plan.layout.svg).toContain("pl-strip");
    expect(plan.layout.svg).toContain("pl-floor");
    expect(plan.deliveredLumens).toBeGreaterThan(0);
    expect(plan.estimatedLux).toBeGreaterThan(0);
    expect(plan.efficacy).toBeGreaterThanOrEqual(88);
    expect(plan.efficacy).toBeLessThanOrEqual(115);
  });

  it("can use wide downlights as accent, not only spots", () => {
    const plan = planRoom({
      ...livingBase,
      layers: ["ambient", "accent"],
      roleFixtures: { ambient: ["ceiling"], accent: ["downlight"] }
    });
    const accentDown = plan.picks.find((item) => item.role === "accent" && item.kind === "downlight");
    expect(accentDown?.count).toBeGreaterThan(0);
    expect(plan.ceiling.watts).toBeGreaterThan(0);
  });

  it("can mix a floor lamp and a strip on the mood layer", () => {
    const plan = planRoom({
      ...livingBase,
      layers: ["ambient", "mood"],
      roleFixtures: { ambient: ["downlight"], mood: ["strip", "floor"] }
    });
    const mood = plan.picks.filter((item) => item.role === "mood");
    expect(mood.map((item) => item.kind).sort()).toEqual(["floor", "strip"]);
    expect(mood.reduce((sum, item) => sum + item.neededLumens, 0)).toBe(plan.split.mood);
  });

  it("uses about 90 lm/W for wide downlights and 100 for ceiling lights", () => {
    const downPlan = planRoom(livingBase);
    const down = downPlan.picks.find((item) => item.kind === "downlight");
    expect(down?.efficacy).toBe(90);
    expect(downPlan.efficacy).toBe(90);
    const ceilPlan = planRoom({ ...livingBase, roleFixtures: { ambient: ["ceiling"] } });
    const ceil = ceilPlan.picks.find((item) => item.kind === "ceiling");
    expect(ceil?.efficacy).toBe(100);
  });

  it("rejects a ceiling lower than 2 meters", () => {
    expect(() => planRoom({ ...livingBase, ceilingM: 1.8 })).toThrow(/层高/);
  });
});
