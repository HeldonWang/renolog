/**
 * 住宅照度。
 * gb：已核实的国标一般活动下限（2013 表 5.1.1；2024 改动见 gbNote）。
 * task：书写 / 操作台 / 化妆等局部。标了混合照明的，国标本身就要求另加台灯或镜前灯。
 * comfort：把筒灯当基础照明时的家装目标，高于国标、低于办公室。
 * 参考面：一般活动 0.75 m 水平面。
 */

export const ROOM_KEYS = [
  "living",
  "bedroom",
  "kitchen",
  "bathroom",
  "dining",
  "hallway",
  "study"
] as const;

export type RoomKey = (typeof ROOM_KEYS)[number];
export type Standard = "gb" | "comfort";
export type BrightnessLevel = "standard" | "low" | "high" | "task";

export type RoomIlluminance = {
  label: string;
  gb: number;
  comfort: number;
  task: number;
  gbNote: string;
};

export const ROOMS: Record<RoomKey, RoomIlluminance> = {
  living: {
    label: "客厅 / 起居",
    gb: 100,
    comfort: 150,
    task: 300,
    gbNote: "国标一般活动 100 lx；书写阅读 300 lx（混合照明）。无主灯客厅日常常见 100–150，活动区 200–300。"
  },
  bedroom: {
    label: "卧室",
    gb: 75,
    comfort: 120,
    task: 150,
    gbNote: "国标一般活动 75 lx。床头阅读 2013 为 150 lx（混合）；2024 提高了此项，任务仍按 150 起算，不够再加床头灯。"
  },
  kitchen: {
    label: "厨房",
    gb: 100,
    comfort: 200,
    task: 300,
    gbNote: "国标一般活动 100 lx；操作台 150 lx（混合照明）。家装整体取 200，切菜再加局部到约 300。"
  },
  bathroom: {
    label: "卫生间",
    gb: 100,
    comfort: 150,
    task: 300,
    gbNote: "国标一般活动 100 lx（2013 已核实；不是 75）。2024 新增化妆台。化妆按任务 300，靠镜前灯，不要只靠天花。"
  },
  dining: {
    label: "餐厅",
    gb: 150,
    comfort: 150,
    task: 200,
    gbNote: "国标餐桌面 150 lx"
  },
  hallway: {
    label: "走廊 / 玄关",
    gb: 30,
    comfort: 100,
    task: 125,
    gbNote: "2013 走道、楼梯间地面 30 lx。2024 提高了走廊/楼梯间，公开解析未公布新数字，国标模式仍用 30；玄关换鞋按舒适 100。"
  },
  study: {
    label: "书房 / 多功能",
    gb: 300,
    comfort: 400,
    task: 500,
    gbNote: "住宅表没有单独书房，按起居书写阅读 300 lx 起。长时间看书、屏幕工作取舒适 400。"
  }
};

export function getTargetLux(input: {
  room: RoomKey;
  standard?: Standard;
  level?: BrightnessLevel;
}): number {
  const spec = ROOMS[input.room];
  const standard = input.standard ?? "comfort";
  const level = input.level ?? "standard";
  if (standard === "gb") return spec.gb;
  if (level === "task") return spec.task;
  if (level === "low") return Math.round(spec.comfort * 0.8);
  if (level === "high") return Math.round(spec.comfort * 1.2);
  return spec.comfort;
}
