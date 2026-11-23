import { describe, expect, it } from "vitest";
import { circuitLoad, stripPsu, voltageDrop } from "../src/calc/electrical.ts";
import { COPPER_OHM_PER_M, LIGHTING_CIRCUIT } from "../src/knowledge/electrical.ts";
import { sumHouse } from "../src/calc/house.ts";

describe("strip PSU", () => {
  it("adds 20 percent headroom and rounds the supply up to 10 W", () => {
    const result = stripPsu({ wattsPerM: 10, meters: 8, volts: 24 });
    expect(result.loadW).toBe(80);
    expect(result.psuW).toBe(100);
    expect(result.amps).toBe(3.33);
    expect(result.feedOk).toBe(true);
  });

  it("warns when a 24 V strip is longer than 10 m", () => {
    expect(stripPsu({ wattsPerM: 10, meters: 12, volts: 24 }).feedOk).toBe(false);
  });
});

describe("voltage drop", () => {
  it("keeps an 8 m 24 V run on 1.5 mm2 under 3 percent", () => {
    const result = voltageDrop({ watts: 80, volts: 24, lengthM: 8, sectionMm2: 1.5 });
    expect(result.ok).toBe(true);
    expect(result.dropPct).toBeLessThanOrEqual(3);
  });

  it("flags a long thin 12 V run", () => {
    const result = voltageDrop({ watts: 60, volts: 12, lengthM: 12, sectionMm2: 0.75 });
    expect(result.ok).toBe(false);
  });
});

describe("circuit load", () => {
  it("uses 220 V and 80 percent of the breaker", () => {
    const result = circuitLoad({ watts: 400, breakerA: 10 });
    expect(result.maxW).toBe(1760);
    expect(result.ok).toBe(true);
  });

  it("flags more than 25 LED fixtures on one branch", () => {
    const result = circuitLoad({ watts: 200, breakerA: 16, fixtureCount: 26 });
    expect(result.ok).toBe(false);
    expect(LIGHTING_CIRCUIT.maxLedCount).toBe(25);
  });
});

describe("IEC 60228 copper", () => {
  it("matches class 1/2 plain copper ohms per metre", () => {
    expect(COPPER_OHM_PER_M[1.5]).toBe(0.0121);
    expect(COPPER_OHM_PER_M[2.5]).toBe(0.00741);
    expect(COPPER_OHM_PER_M[4]).toBe(0.00461);
  });
});

describe("whole house", () => {
  it("adds rooms together", () => {
    const sum = sumHouse([
      {
        id: "a",
        name: "客厅",
        lengthM: 5,
        widthM: 4,
        totalLumens: 4500,
        totalWatts: 54,
        downlightCount: 6,
        stripMeters: 8
      },
      {
        id: "b",
        name: "卧室",
        lengthM: 3,
        widthM: 3,
        totalLumens: 1800,
        totalWatts: 21,
        downlightCount: 4,
        stripMeters: 0
      }
    ]);
    expect(sum.rooms).toBe(2);
    expect(sum.totalLumens).toBe(6300);
    expect(sum.totalWatts).toBe(75);
    expect(sum.downlightCount).toBe(10);
    expect(sum.stripMeters).toBe(8);
  });
});
