import { describe, expect, it } from "vitest";
import { getTargetLux, ROOMS } from "../src/knowledge/illuminance.ts";

describe("illuminance knowledge", () => {
  it("uses the verified residential general value for a living room", () => {
    expect(ROOMS.living.gb).toBe(100);
    expect(getTargetLux({ room: "living", standard: "gb" })).toBe(100);
  });

  it("uses a higher comfort target so a living room is not designed to the legal minimum", () => {
    expect(ROOMS.living.comfort).toBe(150);
    expect(getTargetLux({ room: "living", standard: "comfort" })).toBe(150);
  });

  it("keeps the verified bathroom general value of 100 lux, not 75", () => {
    expect(ROOMS.bathroom.gb).toBe(100);
  });

  it("uses the verified 2013 corridor floor of 30 lux", () => {
    expect(ROOMS.hallway.gb).toBe(30);
    expect(ROOMS.hallway.comfort).toBe(100);
  });

  it("scales comfort for low and high brightness without changing the GB floor", () => {
    expect(getTargetLux({ room: "living", standard: "comfort", level: "low" })).toBe(120);
    expect(getTargetLux({ room: "living", standard: "comfort", level: "high" })).toBe(180);
    expect(getTargetLux({ room: "living", standard: "gb", level: "high" })).toBe(100);
  });

  it("uses task lux for reading or cooking", () => {
    expect(getTargetLux({ room: "bedroom", standard: "comfort", level: "task" })).toBe(150);
    expect(getTargetLux({ room: "kitchen", standard: "comfort", level: "task" })).toBe(300);
  });
});
