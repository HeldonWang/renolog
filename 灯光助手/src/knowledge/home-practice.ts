/** 902 / 家装现场已经拍板的经验。计算可以引用，Agent 以后也读这里。 */

export const HOME_PRACTICE = {
  noCobStrip: "灯带买普通 24V LED，不要买 COB（烫、费电、不如 LED 耐用）。",
  alwaysHot: "筒射和灯带在吊顶里常通电，墙面按键只发信号。主灯可以走开关通断。",
  psuHeadroom: 1.2,
  defaultRateYuan: 0.5,
  defaultHours: 4,
  voltage: 220,
  /** GB/T 50034：一般活动参考面为 0.75 m 水平面。 */
  workPlaneM: 0.75,
  /**
   * 光斑重叠。间距 = 2 × 安装高 × tan(半角) × 0.85。
   * 0.85 落在行业常用 0.8–0.9，避免光斑岛屿。
   */
  spacingOverlap: 0.85,
  /** 第一排离墙大约这个范围，不要贴墙，也不要当成洗墙灯。 */
  wallOffsetM: { min: 0.4, max: 0.6 },
  disclaimer: "这是家装估算，不能当水电施工图签字用。"
};

export const ROOM_PRESETS = [
  { id: "demo-living", label: "示例客厅 5×4", room: "living", lengthM: 5, widthM: 4, ceilingM: 2.8 },
  { id: "902-ld", label: "902 客餐厅（约）", room: "living", lengthM: 6.8, widthM: 4.2, ceilingM: 2.7 },
  { id: "902-master", label: "902 主卧（约）", room: "bedroom", lengthM: 3.8, widthM: 3.6, ceilingM: 2.7 },
  { id: "902-second", label: "902 次卧（约 6㎡）", room: "bedroom", lengthM: 3.0, widthM: 2.0, ceilingM: 2.7 },
  { id: "902-study", label: "902 多功能（约）", room: "study", lengthM: 3.2, widthM: 2.8, ceilingM: 2.7 },
  { id: "902-kitchen", label: "902 厨房（约）", room: "kitchen", lengthM: 3.0, widthM: 2.2, ceilingM: 2.7 },
  { id: "902-bath-m", label: "902 主卫（约）", room: "bathroom", lengthM: 2.4, widthM: 2.0, ceilingM: 2.7 },
  { id: "902-bath-s", label: "902 次卫（约）", room: "bathroom", lengthM: 2.2, widthM: 1.6, ceilingM: 2.7 },
  { id: "902-entry", label: "902 玄关（约）", room: "hallway", lengthM: 1.8, widthM: 1.4, ceilingM: 2.7 }
] as const;
