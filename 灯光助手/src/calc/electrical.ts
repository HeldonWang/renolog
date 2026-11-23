import { HOME_PRACTICE } from "../knowledge/home-practice.ts";
import {
  LIGHTING_CIRCUIT,
  STRIP_FEED,
  VOLTAGE_DROP,
  copperOhmPerM
} from "../knowledge/electrical.ts";

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function stripPsu(input: {
  wattsPerM: number;
  meters: number;
  volts: 12 | 24;
  headroom?: number;
}): {
  loadW: number;
  psuW: number;
  amps: number;
  volts: 12 | 24;
  feedOk: boolean;
  feedNote: string;
} {
  if (!(input.wattsPerM > 0 && input.meters > 0)) throw new Error("请填写灯带每米功率和长度。");
  const loadW = input.wattsPerM * input.meters;
  const headroom = input.headroom ?? HOME_PRACTICE.psuHeadroom;
  const maxM = input.volts === 12 ? STRIP_FEED.maxM12 : STRIP_FEED.maxM24;
  const feedOk = input.meters <= maxM;
  return {
    loadW: round1(loadW),
    psuW: Math.ceil((loadW * headroom) / 10) * 10,
    amps: round2(loadW / input.volts),
    volts: input.volts,
    feedOk,
    feedNote: feedOk
      ? `${input.volts}V 单端供电建议不超过 ${maxM} m。`
      : `${input.volts}V 单端超过 ${maxM} m，末端容易暗。改两端供电或中间补电。`
  };
}

export function voltageDrop(input: {
  watts: number;
  volts: 12 | 24;
  lengthM: number;
  sectionMm2: number;
}): { amps: number; dropV: number; dropPct: number; ok: boolean; warn: boolean; note: string } {
  if (!(input.watts > 0 && input.lengthM > 0 && input.sectionMm2 > 0)) {
    throw new Error("请填写功率、长度和线径。");
  }
  const amps = input.watts / input.volts;
  const dropV = 2 * amps * copperOhmPerM(input.sectionMm2) * input.lengthM;
  const dropPct = (dropV / input.volts) * 100;
  const ok = dropPct <= VOLTAGE_DROP.okPct;
  const warn = dropPct > VOLTAGE_DROP.okPct && dropPct <= VOLTAGE_DROP.warnPct;
  return {
    amps: round2(amps),
    dropV: round2(dropV),
    dropPct: round1(dropPct),
    ok,
    warn,
    note: ok
      ? "压降在 3% 以内（低压灯带行业习惯）。"
      : warn
        ? "压降 3–5%，一般还能用，末端可能略暗或略偏色。"
        : "压降超过 5%。加粗线、缩短单段，或从两端 / 中间再供电。"
  };
}

export function circuitLoad(input: {
  watts: number;
  breakerA: number;
  voltage?: number;
  fixtureCount?: number;
}): {
  amps: number;
  maxW: number;
  loadPct: number;
  ok: boolean;
  note: string;
} {
  const voltage = input.voltage ?? LIGHTING_CIRCUIT.voltage;
  if (!(input.watts >= 0 && input.breakerA > 0)) throw new Error("请填写回路功率和空开电流。");
  const amps = input.watts / voltage;
  const maxW = voltage * input.breakerA * LIGHTING_CIRCUIT.breakerDerate;
  const loadPct = maxW > 0 ? (input.watts / maxW) * 100 : 0;
  const remain = Math.max(0, Math.round(maxW - input.watts));
  const over16 = amps > LIGHTING_CIRCUIT.maxBranchA;
  const overCount =
    input.fixtureCount !== undefined && input.fixtureCount > LIGHTING_CIRCUIT.maxLedCount;
  const ok = input.watts <= maxW && !over16 && !overCount;
  const bits = [
    input.watts <= maxW
      ? `按 ${voltage}V、空开 ${input.breakerA}A 的 80% 余量，大约还能再加 ${remain} W。`
      : "已经超过空开 80% 负荷。拆回路或换更大空开，最终以电工图纸为准。",
    over16 ? `GB 51348 建议单相照明支路不宜超过 ${LIGHTING_CIRCUIT.maxBranchA}A。` : "",
    overCount ? `同一支路 LED 灯具不宜超过 ${LIGHTING_CIRCUIT.maxLedCount} 个。` : ""
  ].filter(Boolean);
  return {
    amps: round2(amps),
    maxW: Math.round(maxW),
    loadPct: round1(loadPct),
    ok,
    note: bits.join(" ")
  };
}
