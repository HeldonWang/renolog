import { describe, expect, it } from "vitest";
import { asksForRoomQuantities, quantitiesCovered } from "../src/agent/rules/numbers.ts";

describe("quantity gate", () => {
  it("does not treat rounded spacing in meters as invented lumens", () => {
    expect(quantitiesCovered("间距大约 1.8 米，总共 6887 流明", ["{\"totalLumens\":6887}"])).toBe(true);
  });

  it("does not keep invented lumens", () => {
    expect(quantitiesCovered("给你 99999 流明", ["{\"totalLumens\":6887}"])).toBe(false);
  });

  it("treats shopping talk as not a room-lumen request", () => {
    expect(asksForRoomQuantities("筒灯选购还要注意什么，角度一般都是24度")).toBe(false);
    expect(asksForRoomQuantities("客厅要多少流明")).toBe(true);
  });
});
