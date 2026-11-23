import { describe, expect, it } from "vitest";
import { downlightSpacing, layoutGrid } from "../src/calc/layout.ts";

describe("downlight layout", () => {
  it("spaces fixtures from beam angle and mounting height with 15% overlap", () => {
    const spacing = downlightSpacing({ mountingM: 2.05, beamDeg: 36 });
    const geometric = 2 * 2.05 * Math.tan((36 * Math.PI) / 360);
    expect(spacing).toBeCloseTo(geometric * 0.85, 4);
  });

  it("builds a rectangular grid that fits the room and stays inside max spacing", () => {
    const grid = layoutGrid({ lengthM: 5, widthM: 4, maxSpacingM: 1.13 });
    expect(grid.rows).toBeGreaterThanOrEqual(2);
    expect(grid.cols).toBeGreaterThanOrEqual(2);
    expect(grid.count).toBe(grid.rows * grid.cols);
    expect(grid.spacingX).toBeLessThanOrEqual(1.13 * 1.05);
    expect(grid.spacingY).toBeLessThanOrEqual(1.13 * 1.05);
  });
});
