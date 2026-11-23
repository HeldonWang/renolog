/** 低压铜线和照明回路。压降用 IEC 60228，回路条数用 GB 51348。 */

/** 20°C 铜导体直流电阻，Ω/m。来源：IEC 60228。 */
export const COPPER_OHM_PER_M: Record<number, number> = {
  0.75: 0.0245,
  1: 0.0181,
  1.5: 0.0121,
  2.5: 0.00741,
  4: 0.00461
};

export const VOLTAGE_DROP = {
  okPct: 3,
  warnPct: 5
} as const;

export const STRIP_FEED = {
  maxM12: 5,
  maxM24: 10
} as const;

/** GB 51348-2019 10.6.8 */
export const LIGHTING_CIRCUIT = {
  voltage: 220,
  /** 工程上长期负荷不宜顶满空开，按 80% 留。不是国标硬条文。 */
  breakerDerate: 0.8,
  maxBranchA: 16,
  maxLedCount: 25
} as const;

export function copperOhmPerM(sectionMm2: number): number {
  return COPPER_OHM_PER_M[sectionMm2] ?? 0.0175 / sectionMm2;
}
