import { describe, expect, it } from "vitest";
import { roomIndex, utilizationFactor, neededLumens } from "../src/calc/lumen-method.ts";

describe("lumen method", () => {
  it("computes room index from area and mounting height above the 0.75 m work plane", () => {
    const ri = roomIndex({ lengthM: 5, widthM: 4, ceilingM: 2.8 });
    expect(ri).toBeCloseTo(20 / (2.05 * 9), 4);
  });

  it("raises CU for a wide low room with light surfaces, then clamps between 0.3 and 0.9", () => {
    const cu = utilizationFactor({
      roomIndex: 1.08,
      fixtureKey: "downlight",
      ceiling: "white",
      wall: "beige",
      floor: "light_wood"
    });
    expect(cu).toBeGreaterThanOrEqual(0.3);
    expect(cu).toBeLessThanOrEqual(0.9);
    expect(cu).toBeCloseTo(0.545, 2);
  });

  it("divides target lux times area by CU and MF", () => {
    const lumens = neededLumens({
      targetLux: 150,
      areaM2: 20,
      cu: 0.545,
      mf: 0.8
    });
    expect(lumens).toBe(Math.round(3000 / (0.545 * 0.8)));
  });
});
