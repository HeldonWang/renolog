import type { SkillDef } from "../types.ts";

export const SITE_SKILL: SkillDef = {
  id: "902",
  title: "902 预填",
  when: "提到 902、次卧 6 平、客餐厅",
  match: (text) => /902|次卧|客餐厅|主卫|次卫/.test(text),
  body: `提到 902 时，用手册 902 卡片的大约尺寸请人确认，不要假装量过。
次卧大约 3×2 m，可以吸顶+灯带，不一定上满筒灯。`
};
