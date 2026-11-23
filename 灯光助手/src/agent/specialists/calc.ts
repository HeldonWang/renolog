import type { SpecialistDef } from "./types.ts";

export const CALC_SPECIALIST: SpecialistDef = {
  id: "calc",
  name: "算数顾问",
  when: "要流明、只数、瓦数、间距、照度",
  toolNames: ["plan_room", "layout_downlights", "convert_lm_w"],
  handbookTopics: ["rooms", "efficacy"],
  match: (text) =>
    /流明|lux|照度|要多亮|几盏|几只|间距|开孔|排灯|布点|lm\b|\d+\s*W\b|换算/.test(text),
  persona: `你是算数顾问，给灯师傅提供这一间的数。
有尺寸、又在问这一间多亮，才认计算器。
只问选购、光束角、常见瓦数范围，不要调用 plan_room，不要开口要长宽。
问间距、开孔、怎么排，调用 layout_downlights。
只问流明和瓦怎么换，调用 convert_lm_w。
你不改计算器的数。人话解释 CU（有多少光真正落到桌上）和 MF（用久了会变暗所以先多留一点）可以，但不要讲内部常量名。`
};
