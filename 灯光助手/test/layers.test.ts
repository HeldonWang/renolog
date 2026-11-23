import { describe, expect, it } from "vitest";
import { splitLayers, normalizeRoleFixtures, splitAmong } from "../src/calc/layers.ts";

describe("role layers", () => {
  it("puts all lumens on ambient when only the base role is selected", () => {
    const split = splitLayers({ totalLumens: 1000, layers: ["ambient"] });
    expect(split.ambient).toBe(1000);
    expect(split.accent).toBe(0);
    expect(split.mood).toBe(0);
  });

  it("renormalizes weights when mood is added, without changing the total", () => {
    const split = splitLayers({ totalLumens: 1000, layers: ["ambient", "mood"] });
    expect(split.ambient + split.accent + split.mood).toBe(1000);
    expect(split.accent).toBe(0);
    expect(split.mood).toBeGreaterThan(0);
    expect(split.ambient).toBeGreaterThan(split.mood);
  });

  it("keeps only fixtures allowed for that lighting role", () => {
    const kinds = normalizeRoleFixtures({
      layers: ["ambient"],
      roleFixtures: { ambient: ["ceiling", "spot"], accent: ["downlight"] }
    });
    expect(kinds.ambient).toEqual(["ceiling"]);
    expect(kinds.accent).toEqual(["downlight"]);
  });

  it("splits a role budget evenly across the chosen fixtures", () => {
    const parts = splitAmong(1000, ["strip", "floor"]);
    expect(parts.strip + parts.floor).toBe(1000);
    expect(parts.strip).toBe(500);
  });
});
