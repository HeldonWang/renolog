import type { SkillDef } from "../types.ts";

export const STRIP_SKILL: SkillDef = {
  id: "strip",
  title: "灯带和电源",
  when: "问灯带、补电、烫、COB",
  match: (text) => /灯带|补电|COB|变压器|灯带电源/.test(text),
  body: `灯带用 24V 普通 LED，不要 COB。电源调用 strip_psu，按负载 1.2 倍。
单端太长就说补电或两端供电。有功率、长度、线径再调用 voltage_drop。`
};
