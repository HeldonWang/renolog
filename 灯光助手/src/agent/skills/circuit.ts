import type { SkillDef } from "../types.ts";

export const CIRCUIT_SKILL: SkillDef = {
  id: "circuit",
  title: "回路和常通电",
  when: "问空开、回路、常通电",
  match: (text) => /回路|空开|常通电|16A|25只|配电/.test(text),
  body: `调用 circuit_load。220V，空开按 80% 余量，单相照明不宜超过 16A，LED 不宜超过 25 只。
筒射灯带在吊顶里常通电，墙面按键只发信号。这是估算，不是施工图。`
};
