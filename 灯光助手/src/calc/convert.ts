import { KIND_EFFICACY } from "../knowledge/fixtures.ts";

/** 家装常用换算。默认按筒灯保守 90 lm/W。 */

export const LED_LM_PER_W = KIND_EFFICACY.downlight;

export const EFFICACY_PRESETS = [
  { id: "led", label: "LED 筒灯（约 90 lm/W）", lmPerW: KIND_EFFICACY.downlight },
  { id: "panel", label: "LED 吸顶灯（约 100 lm/W）", lmPerW: KIND_EFFICACY.ceiling },
  { id: "spot", label: "LED 射灯（约 90 lm/W）", lmPerW: KIND_EFFICACY.spot },
  { id: "warm_led", label: "暖光 / 高 CRI（略低）", lmPerW: 80 },
  { id: "incandescent", label: "老白炽灯对照", lmPerW: 15 }
] as const;

export function wattsFromLumens(lumens: number, lmPerW = LED_LM_PER_W): number {
  if (!(lumens >= 0) || !(lmPerW > 0)) throw new Error("请填写大于 0 的流明和光效。");
  return Math.round((lumens / lmPerW) * 10) / 10;
}

export function lumensFromWatts(watts: number, lmPerW = LED_LM_PER_W): number {
  if (!(watts >= 0) || !(lmPerW > 0)) throw new Error("请填写大于 0 的瓦数和光效。");
  return Math.round(watts * lmPerW);
}

export function lumensFromLux(input: { lux: number; areaM2: number; cu?: number; mf?: number }): number {
  const cu = input.cu ?? 0.55;
  const mf = input.mf ?? 0.8;
  if (!(input.lux > 0 && input.areaM2 > 0 && cu > 0 && mf > 0)) {
    throw new Error("请填写大于 0 的照度、面积、CU 和 MF。");
  }
  return Math.round((input.lux * input.areaM2) / (cu * mf));
}

export function luxFromLumens(input: { lumens: number; areaM2: number; cu?: number; mf?: number }): number {
  const cu = input.cu ?? 0.55;
  const mf = input.mf ?? 0.8;
  if (!(input.lumens > 0 && input.areaM2 > 0 && cu > 0 && mf > 0)) {
    throw new Error("请填写大于 0 的流明、面积、CU 和 MF。");
  }
  return Math.round((input.lumens * cu * mf) / input.areaM2);
}
