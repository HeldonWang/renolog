/** 家装常见灯具规格。开孔用国内 75 / 90 mm，不做英美 inch trim。 */

export type FixtureGroup = "led";

export type DownlightSpec = {
  cutoutMm: 75 | 90;
  lumens: number;
  watts: number;
  beamDeg: number;
  label: string;
};

export type CeilingSpec = {
  lumens: number;
  watts: number;
  label: string;
};

export type StripSpec = {
  wattsPerM: number;
  lumensPerM: number;
  volts: 12 | 24;
  injectM: number;
  label: string;
};

/**
 * 利用系数基数。精确值应查灯具配光表。
 * 筒灯 0.55：Lithonia 浅杯 wafer 在客厅 RCR≈4–5、白天花浅墙时 CU 约 0.70。
 * 中国无主灯深杯防眩会吃掉更多上半球，基数取 0.55，再按室形指数和墙面修正。
 * 吸顶 0.60：灯盘类常见 0.55–0.75，住宅扁房间取中偏低。
 * 射灯 0.50：窄配光，工作面平均照度贡献低于宽角筒灯。
 * 灯带 0.45：洗墙/回光，落到工作面的比例更低。
 */
export const DOWNLIGHT_CU_BASE = 0.55;
export const CEILING_CU_BASE = 0.6;
export const ACCENT_CU_BASE = 0.5;
export const STRIP_CU_BASE = 0.45;

export type FixtureKind =
  | "downlight"
  | "ceiling"
  | "pendant"
  | "spot"
  | "wallwash"
  | "bed_pendant"
  | "track"
  | "strip"
  | "floor"
  | "sconce";

/**
 * 家装保守族标定 lm/W。规格流明 = 瓦数 × 这个数。
 * 筒灯 90：高显色暖光深杯，靠近 GB 30255-2026 宽角暖光 2 级扣 Ra≥90。
 * 吸顶 100：家用暖光 2 级（T/ZSLED 01-2018）；120 是办公冷白面板 1 级，不拿来当家用吸顶。
 * 射灯 90、灯带 110。
 */
export const KIND_EFFICACY: Record<FixtureKind, number> = {
  downlight: 90,
  ceiling: 100,
  pendant: 100,
  spot: 90,
  wallwash: 90,
  bed_pendant: 90,
  track: 90,
  strip: 110,
  floor: 90,
  sconce: 90
};

function lmOf(kind: FixtureKind, watts: number): number {
  return watts * KIND_EFFICACY[kind];
}

/** 国内家装常见规格。流明按族标定光效算。 */
export const AMBIENT_DOWNLIGHTS: DownlightSpec[] = [
  { cutoutMm: 75, lumens: lmOf("downlight", 5), watts: 5, beamDeg: 60, label: "5W 筒灯" },
  { cutoutMm: 75, lumens: lmOf("downlight", 7), watts: 7, beamDeg: 60, label: "7W 筒灯" },
  { cutoutMm: 75, lumens: lmOf("downlight", 9), watts: 9, beamDeg: 60, label: "9W 筒灯" },
  { cutoutMm: 90, lumens: lmOf("downlight", 12), watts: 12, beamDeg: 60, label: "12W 筒灯" },
  { cutoutMm: 90, lumens: lmOf("downlight", 15), watts: 15, beamDeg: 60, label: "15W 筒灯" }
];

export const CEILING_LIGHTS: CeilingSpec[] = [
  { lumens: lmOf("ceiling", 12), watts: 12, label: "12W 吸顶灯" },
  { lumens: lmOf("ceiling", 18), watts: 18, label: "18W 吸顶灯" },
  { lumens: lmOf("ceiling", 24), watts: 24, label: "24W 吸顶灯" },
  { lumens: lmOf("ceiling", 36), watts: 36, label: "36W 吸顶灯" },
  { lumens: lmOf("ceiling", 48), watts: 48, label: "48W 吸顶灯" },
  { lumens: lmOf("ceiling", 60), watts: 60, label: "60W 吸顶灯" },
  { lumens: lmOf("ceiling", 72), watts: 72, label: "72W 吸顶灯" },
  { lumens: lmOf("ceiling", 96), watts: 96, label: "96W 吸顶灯" }
];

export const ACCENT_SPOTS: DownlightSpec[] = [
  { cutoutMm: 75, lumens: lmOf("spot", 5), watts: 5, beamDeg: 15, label: "5W 射灯 15°" },
  { cutoutMm: 75, lumens: lmOf("spot", 7), watts: 7, beamDeg: 24, label: "7W 射灯 24°" },
  { cutoutMm: 75, lumens: lmOf("spot", 8), watts: 8, beamDeg: 36, label: "8W 射灯 36°" },
  { cutoutMm: 90, lumens: lmOf("spot", 10), watts: 10, beamDeg: 36, label: "10W 射灯 36°" },
  { cutoutMm: 90, lumens: lmOf("spot", 12), watts: 12, beamDeg: 36, label: "12W 射灯 36°" }
];

export const HOME_STRIP: StripSpec = {
  wattsPerM: 10,
  lumensPerM: lmOf("strip", 10),
  volts: 24,
  injectM: 10,
  label: "24V 灯带 10W/m"
};

/** 住宅清洁场所 LED 常用 0.80。应按 GB/T 50034-2024 表 4.1.4 的场所清洁度选用，不能一律锁死。 */
export const LED_MF = {
  very_clean: 0.9,
  clean: 0.85,
  normal: 0.8,
  dirty: 0.7
} as const;

export type Cleanliness = keyof typeof LED_MF;

export const PENDANT_LIGHTS: CeilingSpec[] = [
  { lumens: lmOf("pendant", 12), watts: 12, label: "12W 吊灯" },
  { lumens: lmOf("pendant", 18), watts: 18, label: "18W 吊灯" },
  { lumens: lmOf("pendant", 24), watts: 24, label: "24W 吊灯" },
  { lumens: lmOf("pendant", 36), watts: 36, label: "36W 吊灯" },
  { lumens: lmOf("pendant", 48), watts: 48, label: "48W 吊灯" },
  { lumens: lmOf("pendant", 60), watts: 60, label: "60W 吊灯" }
];

export const WALLWASH_LIGHTS: DownlightSpec[] = [
  { cutoutMm: 90, lumens: lmOf("wallwash", 9), watts: 9, beamDeg: 60, label: "9W 洗墙灯" },
  { cutoutMm: 90, lumens: lmOf("wallwash", 12), watts: 12, beamDeg: 60, label: "12W 洗墙灯" },
  { cutoutMm: 90, lumens: lmOf("wallwash", 15), watts: 15, beamDeg: 60, label: "15W 洗墙灯" }
];

export const TRACK_SPOTS: DownlightSpec[] = [
  { cutoutMm: 75, lumens: lmOf("track", 7), watts: 7, beamDeg: 24, label: "7W 磁吸射灯" },
  { cutoutMm: 75, lumens: lmOf("track", 8), watts: 8, beamDeg: 36, label: "8W 磁吸射灯" },
  { cutoutMm: 90, lumens: lmOf("track", 10), watts: 10, beamDeg: 36, label: "10W 磁吸射灯" }
];

export const FLOOR_LAMPS: CeilingSpec[] = [
  { lumens: lmOf("floor", 8), watts: 8, label: "8W 落地灯" },
  { lumens: lmOf("floor", 12), watts: 12, label: "12W 落地灯" },
  { lumens: lmOf("floor", 16), watts: 16, label: "16W 落地灯" }
];

export const SCONCE_LIGHTS: CeilingSpec[] = [
  { lumens: lmOf("sconce", 4), watts: 4, label: "4W 壁灯" },
  { lumens: lmOf("sconce", 6), watts: 6, label: "6W 壁灯" },
  { lumens: lmOf("sconce", 8), watts: 8, label: "8W 壁灯" }
];

export const BED_PENDANTS: CeilingSpec[] = [
  { lumens: lmOf("bed_pendant", 5), watts: 5, label: "5W 床头吊灯" },
  { lumens: lmOf("bed_pendant", 7), watts: 7, label: "7W 床头吊灯" }
];

export const FLOOR_CU_BASE = 0.4;

export function cuBaseFor(fixtureKey: "downlight" | "ceiling" | "strip" | "accent"): number {
  if (fixtureKey === "ceiling") return CEILING_CU_BASE;
  if (fixtureKey === "strip") return STRIP_CU_BASE;
  if (fixtureKey === "accent") return ACCENT_CU_BASE;
  return DOWNLIGHT_CU_BASE;
}

/** 灯具扮演某角色时，落到工作面的比例。落地灯/壁灯更偏家具，基数低于天花。 */
export function cuBaseForKind(kind: FixtureKind): number {
  if (kind === "ceiling" || kind === "pendant") return CEILING_CU_BASE;
  if (kind === "strip") return STRIP_CU_BASE;
  if (kind === "spot" || kind === "wallwash" || kind === "bed_pendant" || kind === "track") {
    return ACCENT_CU_BASE;
  }
  if (kind === "floor" || kind === "sconce") return FLOOR_CU_BASE;
  return DOWNLIGHT_CU_BASE;
}
