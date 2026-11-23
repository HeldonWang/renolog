import { cuBaseFor } from "../knowledge/fixtures.ts";
import { LED_MF, type Cleanliness } from "../knowledge/fixtures.ts";
import {
  reflectanceModifier,
  type CeilingFinish,
  type FloorFinish,
  type WallFinish
} from "../knowledge/reflectance.ts";
import { HOME_PRACTICE } from "../knowledge/home-practice.ts";

export type FixtureKey = "downlight" | "ceiling" | "strip" | "accent";

/** GB/T 50034-2024 室形指数：RI = 面积 / (计算高度 × (长 + 宽))。 */
export function roomIndex(input: { lengthM: number; widthM: number; ceilingM: number }): number {
  const area = input.lengthM * input.widthM;
  const mounting = Math.max(0.5, input.ceilingM - HOME_PRACTICE.workPlaneM);
  return area / (mounting * (input.lengthM + input.widthM));
}

export function cuRoomIndexModifier(ri: number): number {
  if (ri > 5) return 1.1;
  if (ri > 3) return 1.05;
  if (ri > 1.5) return 1;
  if (ri > 1) return 0.9;
  return 0.8;
}

export function utilizationFactor(input: {
  roomIndex: number;
  fixtureKey?: FixtureKey;
  cuBase?: number;
  ceiling: CeilingFinish;
  wall: WallFinish;
  floor: FloorFinish;
}): number {
  const cu =
    (input.cuBase ?? cuBaseFor(input.fixtureKey ?? "downlight")) *
    reflectanceModifier(input.ceiling, input.wall, input.floor) *
    cuRoomIndexModifier(input.roomIndex);
  return Math.min(0.9, Math.max(0.3, cu));
}

export function maintenanceFactor(clean: Cleanliness = "normal"): number {
  return LED_MF[clean];
}

export function neededLumens(input: {
  targetLux: number;
  areaM2: number;
  cu: number;
  mf: number;
}): number {
  return Math.round((input.targetLux * input.areaM2) / (input.cu * input.mf));
}
