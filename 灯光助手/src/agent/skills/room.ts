import type { SkillDef } from "../types.ts";

export const ROOM_SKILL: SkillDef = {
  id: "room",
  title: "房间怎么亮",
  when: "问某一间要多亮、买几盏、要不要吸顶",
  match: (text) => /客厅|卧室|厨房|卫生间|餐厅|走廊|玄关|书房|流明|lux|照度|筒灯|吸顶|几盏|多亮|902|次卧|主卧/.test(text),
  body: `问某一间怎么亮时：
1. 有长宽层高就用 plan_room（系统已算过就直接用那些数）。
2. 没有尺寸就问，或用 902 卡片请人确认预填。
3. 先说亮不亮、建议什么灯，再跟数字。
4. 可以判断吸顶还是筒灯更合适，但流明不能口算。`
};
