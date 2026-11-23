/**
 * 按照明角色分层，不按灯具型号。
 * IES 住宅三层：ambient / task / accent。家装无主灯把天花拆成面、点、线：
 * 基础光 = 一般照明（吸顶、吊灯、或一组宽角筒灯）
 * 重点光 = 重点照明（射灯、洗墙、床头小吊灯）
 * 氛围光 = 装饰/间接（灯带、落地灯、壁灯）
 * 作业光（台灯、镜前、灶台）是国标混合照明的局部，另加，不进天花流明分摊。
 */

import { cuBaseForKind, type FixtureKind } from "../knowledge/fixtures.ts";

export type LayerKey = "ambient" | "accent" | "mood";
export type AmbientDelivery = "downlight" | "ceiling";
export type { FixtureKind };

export const LAYER_KEYS = ["ambient", "accent", "mood"] as const;

export const LAYER_LABELS: Record<
  LayerKey,
  { title: string; hint: string; examples: string }
> = {
  ambient: { title: "基础光", hint: "吸顶 · 筒灯 · 吊灯", examples: "吸顶 · 吊灯 · 宽角筒灯" },
  accent: { title: "重点光", hint: "射灯 · 筒灯 · 洗墙", examples: "射灯 · 洗墙 · 床头" },
  mood: { title: "氛围光", hint: "灯带 · 落地灯 · 壁灯", examples: "灯带 · 落地灯 · 壁灯" }
};

export const FIXTURE_KIND_LABELS: Record<FixtureKind, string> = {
  downlight: "宽角筒灯",
  ceiling: "吸顶灯",
  pendant: "吊灯",
  spot: "射灯",
  wallwash: "洗墙灯",
  bed_pendant: "床头吊灯",
  track: "磁吸轨道",
  strip: "灯带",
  floor: "落地灯",
  sconce: "壁灯"
};

/** 每个角色允许的灯具。同一型号可以在不同角色里出现，比如筒灯既能铺面也能打点。 */
export const ROLE_FIXTURES: Record<LayerKey, FixtureKind[]> = {
  ambient: ["downlight", "ceiling", "pendant"],
  accent: ["spot", "downlight", "wallwash", "bed_pendant", "track"],
  mood: ["strip", "floor", "sconce"]
};

export const DEFAULT_ROLE_FIXTURES: Record<LayerKey, FixtureKind[]> = {
  ambient: ["downlight"],
  accent: ["spot"],
  mood: ["strip"]
};

export type RoleFixtures = Partial<Record<LayerKey, FixtureKind[]>>;

/** 全选时的默认权重。勾几项就按勾选的权重重归一。 */
export const LAYER_WEIGHT: Record<LayerKey, number> = {
  ambient: 0.55,
  accent: 0.25,
  mood: 0.2
};

export const DEFAULT_LAYERS: LayerKey[] = ["ambient"];

export type LayerSplit = Record<LayerKey, number>;

export function splitLayers(input: { totalLumens: number; layers: LayerKey[] }): LayerSplit {
  const unique = Array.from(new Set(input.layers));
  const out: LayerSplit = { ambient: 0, accent: 0, mood: 0 };
  if (unique.length === 0 || input.totalLumens <= 0) return out;
  const weightSum = unique.reduce((sum, key) => sum + LAYER_WEIGHT[key], 0);
  const raw = unique.map((key) => (input.totalLumens * LAYER_WEIGHT[key]) / weightSum);
  const rounded = raw.map((n) => Math.round(n));
  let drift = input.totalLumens - rounded.reduce((a, b) => a + b, 0);
  const biggest = unique.reduce((a, b) => (LAYER_WEIGHT[b] > LAYER_WEIGHT[a] ? b : a));
  unique.forEach((key, i) => {
    out[key] = rounded[i];
  });
  out[biggest] += drift;
  return out;
}

export function normalizeRoleFixtures(input: {
  layers: LayerKey[];
  roleFixtures?: RoleFixtures;
  ambientDelivery?: AmbientDelivery;
}): Record<LayerKey, FixtureKind[]> {
  const incoming: RoleFixtures = { ...(input.roleFixtures ?? {}) };
  if (!incoming.ambient && input.ambientDelivery === "ceiling") incoming.ambient = ["ceiling"];
  if (!incoming.ambient && input.ambientDelivery === "downlight") incoming.ambient = ["downlight"];
  const out: Record<LayerKey, FixtureKind[]> = { ambient: [], accent: [], mood: [] };
  for (const role of LAYER_KEYS) {
    const allowed = ROLE_FIXTURES[role];
    const raw = incoming[role] ?? DEFAULT_ROLE_FIXTURES[role];
    const unique = Array.from(new Set(raw)).filter((kind) => allowed.includes(kind));
    out[role] = unique.length ? unique : [...DEFAULT_ROLE_FIXTURES[role]];
  }
  return out;
}

export function splitAmong(total: number, keys: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!keys.length || total <= 0) {
    keys.forEach((key) => {
      out[key] = 0;
    });
    return out;
  }
  const raw = keys.map(() => total / keys.length);
  const rounded = raw.map((n) => Math.round(n));
  rounded[0] += total - rounded.reduce((a, b) => a + b, 0);
  keys.forEach((key, i) => {
    out[key] = (out[key] ?? 0) + rounded[i];
  });
  return out;
}

export function weightedCuBase(layers: LayerKey[], roleFixtures: Record<LayerKey, FixtureKind[]>): number {
  const unique = Array.from(new Set(layers));
  const primary = unique.includes("ambient") ? "ambient" : unique[0];
  if (!primary) return 0.55;
  const kinds = roleFixtures[primary];
  if (!kinds.length) return 0.55;
  return kinds.reduce((sum, kind) => sum + cuBaseForKind(kind), 0) / kinds.length;
}
