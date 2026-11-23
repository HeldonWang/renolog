import { describe, expect, it } from "vitest";
import { pickSpecialists } from "../src/agent/specialists/registry.ts";

describe("specialist seating", () => {
  it("seats calc for lumen questions", () => {
    expect(pickSpecialists("5米客厅要多少流明").map((item) => item.id)).toEqual(["calc"]);
  });

  it("seats ambience for brand and color", () => {
    const ids = pickSpecialists("筒灯品牌怎么选，色温用2700还是4000").map((item) => item.id);
    expect(ids).toContain("ambience");
  });

  it("seats ambience for shopping and beam angle, not the calculator", () => {
    const ids = pickSpecialists("筒灯选购还要注意什么，角度一般都是24度").map((item) => item.id);
    expect(ids).toContain("ambience");
    expect(ids).not.toContain("calc");
  });

  it("seats power for strip and circuit", () => {
    const ids = pickSpecialists("次卧灯带要不要补电，回路怎么分").map((item) => item.id);
    expect(ids).toContain("power");
  });
});
