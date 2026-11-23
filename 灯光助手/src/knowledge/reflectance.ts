/** 表面反射率。用于修正利用系数 CU。 */

export type CeilingFinish = "white" | "cream" | "light_gray" | "medium_gray" | "dark_gray";
export type WallFinish = "white" | "beige" | "light_yellow" | "medium" | "dark";
export type FloorFinish =
  | "light_wood"
  | "light_tile"
  | "medium_wood"
  | "carpet_light"
  | "dark_wood"
  | "dark_tile";

export const CEILING_R: Record<CeilingFinish, number> = {
  white: 0.8,
  cream: 0.7,
  light_gray: 0.6,
  medium_gray: 0.5,
  dark_gray: 0.3
};

export const WALL_R: Record<WallFinish, number> = {
  white: 0.75,
  beige: 0.65,
  light_yellow: 0.6,
  medium: 0.4,
  dark: 0.2
};

export const FLOOR_R: Record<FloorFinish, number> = {
  light_wood: 0.35,
  light_tile: 0.3,
  medium_wood: 0.25,
  carpet_light: 0.2,
  dark_wood: 0.15,
  dark_tile: 0.1
};

const CU_REFLECTANCE: Record<string, number> = {
  "80-75-35": 1.15,
  "80-65-35": 1.1,
  "80-55-35": 1.05,
  "70-65-30": 1.0,
  "70-55-30": 0.95,
  "60-55-25": 0.9,
  "50-40-20": 0.85,
  "30-20-10": 0.75
};

export function reflectanceKey(ceiling: CeilingFinish, wall: WallFinish, floor: FloorFinish): string {
  const c = Math.round(CEILING_R[ceiling] * 100);
  const w = Math.round(WALL_R[wall] * 100);
  const f = Math.round(FLOOR_R[floor] * 100);
  return `${c}-${w}-${f}`;
}

export function reflectanceModifier(ceiling: CeilingFinish, wall: WallFinish, floor: FloorFinish): number {
  const exact = CU_REFLECTANCE[reflectanceKey(ceiling, wall, floor)];
  if (exact !== undefined) return exact;
  const avg = (CEILING_R[ceiling] + WALL_R[wall] + FLOOR_R[floor]) / 1.75;
  return Math.min(1.15, Math.max(0.75, Math.round(avg * 20) / 20));
}
