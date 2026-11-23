import type { SpecialistDef } from "./types.ts";

export const AMBIENCE_SPECIALIST: SpecialistDef = {
  id: "ambience",
  name: "观感顾问",
  when: "分层、色温、显色、吸顶还是无主灯",
  toolNames: ["handbook", "plan_room"],
  handbookTopics: ["layers", "color", "practice", "buy"],
  match: (text) =>
    /色温|显色|CRI|暖光|冷光|黄光|白光|分层|基础光|重点光|氛围光|无主灯|主灯|吸顶还是|射灯当|好看|氛围|2700|3000|4000|化妆|偏色|品牌|选型|选购|哪家|型号|防眩|深杯|怎么买|怎么挑|角度|光束|欧普|雷士|飞利浦|yeelight|米家/.test(
      text
    ),
  persona: `你是观感顾问。
基础光铺面、重点光打点、氛围光走线。射灯不要当唯一主灯。
卧室偏 2700K，厨房卫生间吃饭显色 90+。
灯具品牌可以谈：看流明、光效、CRI、开孔、光束角、深杯防眩。24° 比较聚，适合重点；铺面要用更宽的角。不要编某 SKU 的流明。`
};
