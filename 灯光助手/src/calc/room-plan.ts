import { COLOR } from "../knowledge/color.ts";
import {
  ACCENT_SPOTS,
  AMBIENT_DOWNLIGHTS,
  BED_PENDANTS,
  CEILING_LIGHTS,
  FLOOR_LAMPS,
  HOME_STRIP,
  PENDANT_LIGHTS,
  SCONCE_LIGHTS,
  TRACK_SPOTS,
  WALLWASH_LIGHTS,
  cuBaseForKind,
  type CeilingSpec,
  type Cleanliness,
  type DownlightSpec,
  type FixtureKind
} from "../knowledge/fixtures.ts";
import { HOME_PRACTICE } from "../knowledge/home-practice.ts";
import { getTargetLux, ROOMS, type BrightnessLevel, type RoomKey, type Standard } from "../knowledge/illuminance.ts";
import {
  CEILING_R,
  FLOOR_R,
  WALL_R,
  type CeilingFinish,
  type FloorFinish,
  type WallFinish
} from "../knowledge/reflectance.ts";
import {
  DEFAULT_LAYERS,
  normalizeRoleFixtures,
  splitAmong,
  splitLayers,
  weightedCuBase,
  type AmbientDelivery,
  type LayerKey,
  type RoleFixtures
} from "./layers.ts";
import { layoutForCount, svgSchemePlan, downlightSpacing } from "./layout.ts";
import { luxFromLumens } from "./convert.ts";
import { maintenanceFactor, neededLumens, roomIndex, utilizationFactor } from "./lumen-method.ts";

export type RoomPlanInput = {
  lengthM: number;
  widthM: number;
  ceilingM: number;
  room: RoomKey;
  standard?: Standard;
  level?: BrightnessLevel;
  ceiling?: CeilingFinish;
  wall?: WallFinish;
  floor?: FloorFinish;
  cleanliness?: Cleanliness;
  layers: LayerKey[];
  /** @deprecated 用 roleFixtures.ambient。ceiling = 吸顶，downlight = 宽角筒灯。 */
  ambientDelivery?: AmbientDelivery;
  roleFixtures?: RoleFixtures;
  stripMeters?: number;
  rateYuan?: number;
  hoursPerDay?: number;
};

export type FixturePick = {
  neededLumens: number;
  count: number;
  lumensEach: number;
  watts: number;
  cutoutMm: number;
  beamDeg: number;
  label: string;
};

export type RolePick = {
  role: LayerKey;
  kind: FixtureKind;
  neededLumens: number;
  deliveredLumens: number;
  count: number;
  meters: number;
  watts: number;
  lumensEach: number;
  efficacy: number;
  contribLux: number;
  cutoutMm: number;
  beamDeg: number;
  cct: string;
  cri: string;
  label: string;
  qtyLabel: string;
};

export type RoomPlan = {
  targetLux: number;
  areaM2: number;
  roomIndex: number;
  cu: number;
  mf: number;
  totalLumens: number;
  totalWatts: number;
  split: ReturnType<typeof splitLayers>;
  roleFixtures: Record<LayerKey, FixtureKind[]>;
  ambientDelivery: AmbientDelivery;
  picks: RolePick[];
  ceiling: { neededLumens: number; watts: number; label: string };
  downlight: FixturePick;
  accent: FixturePick;
  strip: { neededLumens: number; meters: number; watts: number; psuWatts: number; label: string };
  layout: {
    rows: number;
    cols: number;
    count: number;
    spacingX: number;
    spacingY: number;
    svg: string;
    legend: Array<{ kind: FixtureKind; label: string; qty: string }>;
  };
  cct: string;
  cri: string;
  yearKwh: number;
  yearCostYuan: number;
  deliveredLumens: number;
  estimatedLux: number;
  efficacy: number;
  roomLabel: string;
  reflectancePct: { ceiling: number; wall: number; floor: number };
  notes: string[];
};

function emptyPick(label: string, beamDeg: number): FixturePick {
  return {
    neededLumens: 0,
    count: 0,
    lumensEach: 0,
    watts: 0,
    cutoutMm: 75,
    beamDeg,
    label
  };
}

function clampCount(area: number, count: number, kind: "ambient" | "accent"): number {
  if (kind === "accent") {
    if (area < 8) return Math.max(1, Math.min(2, count));
    if (area < 16) return Math.max(1, Math.min(4, count));
    return Math.max(2, Math.min(8, count));
  }
  if (area < 8) return Math.max(1, Math.min(4, count));
  if (area < 16) return Math.max(2, Math.min(6, count));
  if (area < 30) return Math.max(4, Math.min(9, count));
  return Math.max(6, Math.min(16, count));
}

/** 家装更常见的瓦数：小房间 5–7W，客厅 7–9W，大空间 9–12W；射灯略低一档。 */
function typicalCatalogIndex(area: number, kind: "ambient" | "accent", n: number): number {
  if (n <= 1) return 0;
  if (kind === "accent") {
    if (area < 10) return Math.min(1, n - 1);
    if (area < 20) return Math.min(2, n - 1);
    return Math.min(3, n - 1);
  }
  if (area < 8) return 0;
  if (area < 24) return Math.min(1, n - 1);
  return Math.min(2, n - 1);
}

function specCovering(catalog: DownlightSpec[], count: number, needed: number): DownlightSpec {
  return catalog.find((item) => item.lumens * count >= needed) ?? catalog[catalog.length - 1];
}

function pickFromCatalog(
  needed: number,
  area: number,
  preferredCount: number,
  catalog: DownlightSpec[],
  kind: "ambient" | "accent",
  emptyLabel: string
): FixturePick {
  if (needed <= 0) return emptyPick(emptyLabel, catalog[0]?.beamDeg ?? 60);
  const typical = catalog[typicalCatalogIndex(area, kind, catalog.length)];
  const fromSpacing = clampCount(area, Math.max(1, preferredCount), kind);
  const fromWatts = clampCount(area, Math.max(1, Math.round(needed / typical.lumens)), kind);
  let count = fromSpacing;
  let spec = specCovering(catalog, count, needed);
  if (spec.watts < typical.watts) {
    count = fromWatts;
    spec =
      catalog.find((item) => item.watts >= typical.watts && item.lumens * count >= needed) ??
      specCovering(catalog, count, needed);
  }
  if (spec.lumens * count < needed) {
    const more = clampCount(area, Math.ceil(needed / spec.lumens), kind);
    if (spec.lumens * more >= needed) {
      count = more;
    } else {
      spec = specCovering(catalog, count, needed);
      count = clampCount(area, Math.max(count, Math.ceil(needed / spec.lumens)), kind);
    }
  }
  return {
    neededLumens: needed,
    count,
    lumensEach: spec.lumens,
    watts: spec.watts,
    cutoutMm: spec.cutoutMm,
    beamDeg: spec.beamDeg,
    label: spec.label
  };
}

function pickCeilingLike(
  needed: number,
  catalog: CeilingSpec[],
  emptyLabel: string,
  maxCount: number
): FixturePick {
  if (needed <= 0) return emptyPick(emptyLabel, 120);
  const one = catalog.find((item) => item.lumens >= needed * 0.97);
  if (one) {
    return {
      neededLumens: needed,
      count: 1,
      lumensEach: one.lumens,
      watts: one.watts,
      cutoutMm: 0,
      beamDeg: 120,
      label: one.label
    };
  }
  const mid = catalog[Math.max(0, catalog.length - 3)] ?? catalog[catalog.length - 1];
  const count = Math.min(maxCount, Math.max(1, Math.ceil(needed / mid.lumens)));
  const spec = catalog.find((item) => item.lumens * count >= needed) ?? catalog[catalog.length - 1];
  return {
    neededLumens: needed,
    count,
    lumensEach: spec.lumens,
    watts: spec.watts,
    cutoutMm: 0,
    beamDeg: 120,
    label: spec.label
  };
}

function pickPlugCatalog(
  needed: number,
  catalog: CeilingSpec[],
  maxCount: number,
  emptyLabel: string
): FixturePick {
  if (needed <= 0) return emptyPick(emptyLabel, 0);
  const mid = catalog[Math.min(1, catalog.length - 1)];
  let count = Math.min(maxCount, Math.max(1, Math.ceil(needed / mid.lumens)));
  let spec = mid;
  if (spec.lumens * count < needed) {
    spec = catalog.find((item) => item.lumens * count >= needed) ?? catalog[catalog.length - 1];
    count = Math.min(maxCount, Math.max(count, Math.ceil(needed / spec.lumens)));
  }
  return {
    neededLumens: needed,
    count,
    lumensEach: spec.lumens,
    watts: spec.watts,
    cutoutMm: 0,
    beamDeg: 0,
    label: spec.label
  };
}

function pickStrip(
  needed: number,
  lengthM: number,
  widthM: number,
  userMeters: number | undefined
): { neededLumens: number; meters: number; watts: number; psuWatts: number; label: string } {
  if (needed <= 0) {
    return { neededLumens: 0, meters: 0, watts: 0, psuWatts: 0, label: HOME_STRIP.label };
  }
  const perimeter = 2 * (lengthM + widthM);
  const fromLumens = needed / HOME_STRIP.lumensPerM;
  const meters = Number(
    (userMeters && userMeters > 0 ? userMeters : Math.min(perimeter, Math.max(2, fromLumens))).toFixed(1)
  );
  const stripWatts = meters * HOME_STRIP.wattsPerM;
  return {
    neededLumens: needed,
    meters,
    watts: Math.round(stripWatts * 10) / 10,
    psuWatts: Math.ceil((stripWatts * HOME_PRACTICE.psuHeadroom) / 10) * 10,
    label: HOME_STRIP.label
  };
}

function unitWord(kind: FixtureKind): string {
  if (kind === "ceiling" || kind === "pendant" || kind === "floor" || kind === "sconce" || kind === "bed_pendant") {
    return "盏";
  }
  if (kind === "strip") return "m";
  return "只";
}

function qtyLabel(kind: FixtureKind, pick: FixturePick, meters: number): string {
  if (kind === "strip") return meters ? `${meters} m 灯带` : "—";
  if (!pick.count) return "—";
  const extra =
    pick.cutoutMm > 0 ? ` · 开孔 ${pick.cutoutMm} mm` : pick.beamDeg > 0 && kind !== "ceiling" && kind !== "pendant" ? ` · ${pick.beamDeg}°` : "";
  return `${pick.count} ${unitWord(kind)}${extra}`;
}

function toRolePick(
  role: LayerKey,
  kind: FixtureKind,
  pick: FixturePick,
  extra: {
    meters?: number;
    stripWatts?: number;
    areaM2: number;
    mf: number;
    cuKind: number;
    cct: string;
    cri: string;
  }
): RolePick {
  const meters = extra.meters ?? 0;
  const deliveredLumens =
    kind === "strip" ? Math.round(meters * HOME_STRIP.lumensPerM) : pick.lumensEach * pick.count;
  const totalWatts = kind === "strip" ? extra.stripWatts ?? 0 : pick.watts * pick.count;
  return {
    role,
    kind,
    neededLumens: pick.neededLumens,
    deliveredLumens,
    count: pick.count,
    meters,
    watts: totalWatts,
    lumensEach: pick.lumensEach,
    efficacy: totalWatts > 0 ? Math.round(deliveredLumens / totalWatts) : 0,
    contribLux: extra.areaM2 > 0 ? Math.round((deliveredLumens * extra.cuKind * extra.mf) / extra.areaM2) : 0,
    cutoutMm: pick.cutoutMm,
    beamDeg: pick.beamDeg,
    cct: extra.cct,
    cri: extra.cri,
    label: pick.label,
    qtyLabel: qtyLabel(kind, pick, meters)
  };
}

type PickCtx = {
  role: LayerKey;
  kind: FixtureKind;
  needed: number;
  area: number;
  preferredAmbient: number;
  totalLumens: number;
  lengthM: number;
  widthM: number;
  stripMeters?: number;
  mf: number;
  cuKind: number;
  cct: string;
  cri: string;
};

function pickKind(input: PickCtx): RolePick {
  const { role, kind, needed, area, preferredAmbient } = input;
  const extra = {
    areaM2: area,
    mf: input.mf,
    cuKind: input.cuKind,
    cct: input.cct,
    cri: input.cri
  };
  const gridKind = role === "accent" ? "accent" : "ambient";
  const share = needed / Math.max(input.totalLumens, needed, 1);
  const preferred = Math.max(1, Math.round(preferredAmbient * share));
  if (kind === "downlight") {
    const pick = pickFromCatalog(needed, area, preferred, AMBIENT_DOWNLIGHTS, gridKind, "不用筒灯");
    return toRolePick(role, kind, pick, extra);
  }
  if (kind === "spot") {
    return toRolePick(role, kind, pickFromCatalog(needed, area, preferred, ACCENT_SPOTS, "accent", "不用射灯"), extra);
  }
  if (kind === "wallwash") {
    return toRolePick(role, kind, pickFromCatalog(needed, area, preferred, WALLWASH_LIGHTS, "accent", "不用洗墙灯"), extra);
  }
  if (kind === "track") {
    return toRolePick(role, kind, pickFromCatalog(needed, area, preferred, TRACK_SPOTS, "accent", "不用磁吸轨道"), extra);
  }
  if (kind === "ceiling") {
    return toRolePick(role, kind, pickCeilingLike(needed, CEILING_LIGHTS, "不用吸顶灯", 3), extra);
  }
  if (kind === "pendant") {
    return toRolePick(role, kind, pickCeilingLike(needed, PENDANT_LIGHTS, "不用吊灯", 2), extra);
  }
  if (kind === "floor") {
    return toRolePick(role, kind, pickPlugCatalog(needed, FLOOR_LAMPS, 3, "不用落地灯"), extra);
  }
  if (kind === "sconce") {
    return toRolePick(role, kind, pickPlugCatalog(needed, SCONCE_LIGHTS, 4, "不用壁灯"), extra);
  }
  if (kind === "bed_pendant") {
    return toRolePick(role, kind, pickPlugCatalog(needed, BED_PENDANTS, 2, "不用床头吊灯"), extra);
  }
  const strip = pickStrip(needed, input.lengthM, input.widthM, input.stripMeters);
  return toRolePick(
    role,
    "strip",
    {
      neededLumens: strip.neededLumens,
      count: 0,
      lumensEach: HOME_STRIP.lumensPerM,
      watts: 0,
      cutoutMm: 0,
      beamDeg: 0,
      label: strip.label
    },
    { ...extra, meters: strip.meters, stripWatts: strip.watts }
  );
}

function legacyFromPicks(picks: RolePick[]): {
  downlight: FixturePick;
  ceiling: { neededLumens: number; watts: number; label: string };
  accent: FixturePick;
  strip: { neededLumens: number; meters: number; watts: number; psuWatts: number; label: string };
  ambientDelivery: AmbientDelivery;
} {
  const ambientDown = picks.find((item) => item.role === "ambient" && item.kind === "downlight");
  const ambientCeil = picks.find((item) => item.role === "ambient" && (item.kind === "ceiling" || item.kind === "pendant"));
  const firstAccent = picks.find((item) => item.role === "accent");
  const stripPick = picks.find((item) => item.kind === "strip");
  const downlight = ambientDown
    ? {
        neededLumens: ambientDown.neededLumens,
        count: ambientDown.count,
        lumensEach: ambientDown.lumensEach,
        watts: ambientDown.count ? ambientDown.watts / ambientDown.count : 0,
        cutoutMm: (ambientDown.cutoutMm || 75) as 75 | 90,
        beamDeg: ambientDown.beamDeg,
        label: ambientDown.label
      }
    : emptyPick("基础光不用筒灯", 60);
  const ceiling = ambientCeil
    ? { neededLumens: ambientCeil.neededLumens, watts: ambientCeil.watts, label: ambientCeil.label }
    : { neededLumens: 0, watts: 0, label: "基础光不用吸顶" };
  const accent = firstAccent
    ? {
        neededLumens: firstAccent.neededLumens,
        count: firstAccent.count,
        lumensEach: firstAccent.lumensEach,
        watts: firstAccent.count ? firstAccent.watts / Math.max(1, firstAccent.count) : 0,
        cutoutMm: (firstAccent.cutoutMm || 75) as 75 | 90,
        beamDeg: firstAccent.beamDeg,
        label: firstAccent.label
      }
    : emptyPick("未使用重点光", 36);
  const stripWatts = stripPick?.watts ?? 0;
  const strip = {
    neededLumens: stripPick?.neededLumens ?? 0,
    meters: stripPick?.meters ?? 0,
    watts: stripWatts,
    psuWatts: stripWatts ? Math.ceil((stripWatts * HOME_PRACTICE.psuHeadroom) / 10) * 10 : 0,
    label: stripPick?.label ?? HOME_STRIP.label
  };
  const ambientDelivery: AmbientDelivery = ambientDown ? "downlight" : ambientCeil ? "ceiling" : "downlight";
  return { downlight, ceiling, accent, strip, ambientDelivery };
}

export function planRoom(input: RoomPlanInput): RoomPlan {
  if (!(input.lengthM > 0 && input.widthM > 0)) throw new Error("请填写大于 0 的房间长宽。");
  if (!(input.ceilingM >= 2)) throw new Error("层高不能低于 2 米。");
  const layers = input.layers.length ? input.layers : DEFAULT_LAYERS;
  const roleFixtures = normalizeRoleFixtures({
    layers,
    roleFixtures: input.roleFixtures,
    ambientDelivery: input.ambientDelivery
  });
  const ceilingFinish = input.ceiling ?? "white";
  const wall = input.wall ?? "beige";
  const floor = input.floor ?? "light_wood";
  const areaM2 = input.lengthM * input.widthM;
  const targetLux = getTargetLux({
    room: input.room,
    standard: input.standard ?? "comfort",
    level: input.level ?? "standard"
  });
  const ri = roomIndex(input);
  const cu = utilizationFactor({
    roomIndex: ri,
    cuBase: weightedCuBase(layers, roleFixtures),
    ceiling: ceilingFinish,
    wall,
    floor
  });
  const mf = maintenanceFactor(input.cleanliness ?? "normal");
  const totalLumens = neededLumens({ targetLux, areaM2, cu, mf });
  const split = splitLayers({ totalLumens, layers });
  const mounting = Math.max(0.5, input.ceilingM - HOME_PRACTICE.workPlaneM);
  const ambientBeam = AMBIENT_DOWNLIGHTS[1].beamDeg;
  const ambientSpacing = downlightSpacing({ mountingM: mounting, beamDeg: ambientBeam });
  const preferredAmbient = Math.max(
    1,
    Math.ceil(input.widthM / ambientSpacing) * Math.ceil(input.lengthM / ambientSpacing)
  );
  const color = COLOR[input.room];
  const picks: RolePick[] = [];
  for (const role of layers) {
    const kinds = roleFixtures[role];
    const parts = splitAmong(split[role], kinds);
    for (const kind of kinds) {
      const cuKind = utilizationFactor({
        roomIndex: ri,
        cuBase: cuBaseForKind(kind),
        ceiling: ceilingFinish,
        wall,
        floor
      });
      picks.push(
        pickKind({
          role,
          kind,
          needed: parts[kind] ?? 0,
          area: areaM2,
          preferredAmbient,
          totalLumens,
          lengthM: input.lengthM,
          widthM: input.widthM,
          stripMeters: input.stripMeters,
          mf,
          cuKind,
          cct: color.cct,
          cri: color.cri
        })
      );
    }
  }
  const legacy = legacyFromPicks(picks);
  const downGrid = picks.find((item) => item.kind === "downlight");
  const layout =
    downGrid && downGrid.count > 0
      ? layoutForCount({ lengthM: input.lengthM, widthM: input.widthM, count: downGrid.count })
      : { rows: 0, cols: 0, count: 0, spacingX: 0, spacingY: 0, wallOffsetX: 0, wallOffsetY: 0 };
  const scheme = svgSchemePlan({
    lengthM: input.lengthM,
    widthM: input.widthM,
    marks: picks.map((item) => ({
      kind: item.kind,
      count: item.count,
      meters: item.meters,
      label: item.label
    }))
  });
  const totalWatts = picks.reduce((sum, item) => sum + item.watts, 0);
  const deliveredLumens = picks.reduce((sum, item) => sum + item.deliveredLumens, 0);
  const efficacy = totalWatts > 0 ? Math.round(deliveredLumens / totalWatts) : 0;
  const estimatedLux =
    deliveredLumens > 0 ? luxFromLumens({ lumens: deliveredLumens, areaM2, cu, mf }) : 0;
  const hours = input.hoursPerDay ?? HOME_PRACTICE.defaultHours;
  const rate = input.rateYuan ?? HOME_PRACTICE.defaultRateYuan;
  const yearKwh = (totalWatts * hours * 365) / 1000;
  const notes = [
    `需要 ${totalLumens.toLocaleString("zh-CN")} lm = ${targetLux} lux × ${areaM2.toFixed(1)} m² ÷ (CU ${cu.toFixed(2)} × MF ${mf.toFixed(2)})。`,
    `方案通光量 ${deliveredLumens.toLocaleString("zh-CN")} lm，估算地面 ${estimatedLux} lux。`
  ];
  return {
    targetLux,
    areaM2,
    roomIndex: ri,
    cu,
    mf,
    totalLumens,
    totalWatts: Math.round(totalWatts),
    split,
    roleFixtures,
    ambientDelivery: legacy.ambientDelivery,
    picks,
    ceiling: legacy.ceiling,
    downlight: legacy.downlight,
    accent: legacy.accent,
    strip: legacy.strip,
    layout: {
      ...layout,
      count: picks.reduce((sum, item) => sum + (item.kind === "strip" ? (item.meters ? 1 : 0) : item.count), 0),
      svg: scheme.svg,
      legend: scheme.legend
    },
    cct: color.cct,
    cri: color.cri,
    yearKwh,
    yearCostYuan: yearKwh * rate,
    deliveredLumens,
    estimatedLux,
    efficacy,
    roomLabel: ROOMS[input.room].label,
    reflectancePct: {
      ceiling: Math.round(CEILING_R[ceilingFinish] * 100),
      wall: Math.round(WALL_R[wall] * 100),
      floor: Math.round(FLOOR_R[floor] * 100)
    },
    notes
  };
}
