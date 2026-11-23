import { COLOR } from "../knowledge/color.ts";
import { KIND_EFFICACY } from "../knowledge/fixtures.ts";
import { HOME_PRACTICE, ROOM_PRESETS } from "../knowledge/home-practice.ts";
import { ROOMS } from "../knowledge/illuminance.ts";

export type HandbookCard = { title: string; body: string };
export type HandbookResult = HandbookCard | { error: string };

const ROOM_LINES = Object.values(ROOMS)
  .map((item) => `${item.label}：国标一般 ${item.gb} lux，家装舒适 ${item.comfort} lux，任务/局部 ${item.task} lux。`)
  .join("\n");

const COLOR_LINES = Object.entries(COLOR)
  .map(([key, item]) => `${ROOMS[key as keyof typeof ROOMS].label}：色温 ${item.cct}，显色 ${item.cri}。`)
  .join("\n");

const PRESET_LINES = ROOM_PRESETS.filter((item) => item.id.startsWith("902"))
  .map((item) => `${item.label}：约 ${item.lengthM}×${item.widthM} m，层高 ${item.ceilingM} m。`)
  .join("\n");

export const HANDBOOK: Record<string, HandbookCard> = {
  rooms: {
    title: "房间亮多少",
    body: `${ROOM_LINES}\n参考面大约 0.75 m。国标是下限，家里日常按舒适档更舒服。台灯、镜前灯是作业光，另加。`
  },
  color: {
    title: "色温和显色",
    body: `${COLOR_LINES}\n吃饭、化妆、切菜建议显色 90+。卧室偏暖黄，书房可以更白一点。`
  },
  layers: {
    title: "三层光",
    body: "基础光铺面（吸顶、吊灯或宽角筒灯），重点光打点（射灯、洗墙），氛围光走线（灯带、落地灯、壁灯）。总流明先算出来再拆，不要把射灯和筒灯按满分各加一遍。射灯不要当唯一主灯。"
  },
  efficacy: {
    title: "光效估算",
    body: `家里按保守整灯估算：筒灯约 ${KIND_EFFICACY.downlight} lm/W，家用吸顶约 ${KIND_EFFICACY.ceiling} lm/W，射灯约 ${KIND_EFFICACY.spot} lm/W。买灯仍看包装上流明÷瓦数。`
  },
  practice: {
    title: "家装习惯",
    body: `${HOME_PRACTICE.noCobStrip}\n${HOME_PRACTICE.alwaysHot}\n电源按负载的 ${HOME_PRACTICE.psuHeadroom} 倍留余量。电压 ${HOME_PRACTICE.voltage}V。\n${HOME_PRACTICE.disclaimer}`
  },
  buy: {
    title: "怎么挑灯",
    body: "先看包装：流明、瓦数、光效、色温、CRI、开孔、光束角。防眩看深杯、遮光角，不要只看亮。光束角数字越小光斑越聚：24° 比较窄，适合打画、台面、重点；铺一间房的基础光常用 36°–60° 或更宽，不要把 24° 射灯当满屋主灯。品牌可以比较档次和售后，同一牌子不同型号差很多，不要背型号流明。家装常见是雷士、欧普、飞利浦、米家这类；最终以这一颗灯的参数为准。"
  },
  "902": {
    title: "902 预填",
    body: `${PRESET_LINES}\n尺寸是大约值，现场能量过再改。`
  }
};

export const HANDBOOK_KEYS = Object.keys(HANDBOOK);

export function readHandbook(topic: string): HandbookResult {
  const key = topic.trim();
  const card = HANDBOOK[key];
  if (!card) return { error: `没有「${topic}」这张卡片。可选：${HANDBOOK_KEYS.join("、")}` };
  return card;
}
