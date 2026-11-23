import type { SkillDef } from "../types.ts";

export const COLOR_SKILL: SkillDef = {
  id: "color",
  title: "色温和显色",
  when: "问黄白、显色、化妆、吃饭",
  match: (text) => /色温|显色|CRI|暖光|冷光|黄光|白光|2700|3000|4000|化妆|偏色/.test(text),
  body: `问色温或显色时先 handbook topic=color。
卧室偏 2700K，厨房卫生间吃饭建议显色 90+。
不要编出国标里没有的「必须 6500K」。`
};
