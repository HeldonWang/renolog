import { describe, expect, it } from "vitest";
import {
  lumensFromLux,
  lumensFromWatts,
  luxFromLumens,
  wattsFromLumens
} from "../src/calc/convert.ts";

describe("lm / W", () => {
  it("turns 800 lm LED into about 9 W", () => {
    expect(wattsFromLumens(800, 90)).toBe(8.9);
  });

  it("turns 9 W LED into 810 lm", () => {
    expect(lumensFromWatts(9, 90)).toBe(810);
  });
});

describe("lux / lm", () => {
  it("uses the lumen method for 20 m2 at 125 lux", () => {
    expect(lumensFromLux({ lux: 125, areaM2: 20, cu: 0.7, mf: 0.8 })).toBe(4464);
  });

  it("can reverse lumens back to lux", () => {
    expect(luxFromLumens({ lumens: 4464, areaM2: 20, cu: 0.7, mf: 0.8 })).toBe(125);
  });

  it("defaults to CU 0.55 for a 20 m2 living room at 150 lux", () => {
    expect(lumensFromLux({ lux: 150, areaM2: 20 })).toBe(6818);
  });
});
