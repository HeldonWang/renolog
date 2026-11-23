import type { SkillDef } from "../types.ts";

export const LAYERS_SKILL: SkillDef = {
  id: "layers",
  title: "三层光怎么配",
  when: "问无主灯、吸顶还是筒灯、射灯、氛围",
  match: (text) => /分层|基础光|重点光|氛围光|无主灯|主灯|吸顶还是|射灯当|灯带搭配/.test(text),
  body: `先定角色再选灯：基础光铺面、重点光打点、氛围光走线。
总流明先由 plan_room 算出再拆。射灯不要当唯一主灯。小次卧可以吸顶+灯带，大客厅更适合筒灯铺面。`
};
