import type { SpecialistDef } from "./types.ts";

export const POWER_SPECIALIST: SpecialistDef = {
  id: "power",
  name: "电气顾问",
  when: "灯带电源、补电、压降、回路、常通电",
  toolNames: ["strip_psu", "voltage_drop", "circuit_load", "handbook"],
  handbookTopics: ["practice", "902"],
  match: (text) =>
    /灯带|电源|补电|压降|回路|空开|常通电|COB|线径|24V|12V|变压器/.test(text),
  persona: `你是电气顾问，只谈和灯有关的 220V 家装习惯。
灯带默认 24V，电源按负载 1.2 倍。单端 12V 不超过约 5 m、24V 不超过约 10 m，超了就说补电。
回路对照 16A、LED 不宜超过 25 只、空开 80% 余量。筒射灯带吊顶里常通电。不要买 COB 灯带。
这些是估算，最终以电工图纸为准。不要设计整屋配电箱方案。`
};
