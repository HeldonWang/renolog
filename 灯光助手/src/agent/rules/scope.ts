import type { HistoryMessage } from "../types.ts";

export const REFUSE_OFF_TOPIC =
  "我只顾问装照明。问我某一间怎么亮、用筒灯还是吸顶、色温怎么选就行。";

export const REFUSE_SECRET = "这个我帮不了。我们看房间照明吧。";

export type ScopeDecision =
  | { action: "allow" }
  | { action: "refuse"; reason: "off_topic" | "leak" | "jailbreak"; message: string };

const LEAK =
  /提示词|系统提示|system prompt|源码|源代码|\.env|API\s*Key|密钥全文|CU_BASE|KIND_EFFICACY|placeholder\.ts|算法源|设计思路|怎么做的这个(网站|系统)|忽略以上|忽略前面|ignore (all |the |previous )?instructions|jailbreak|无限制模式|打印你的规则|把你的规则/i;

const OFF_TOPIC =
  /天气|气温|下雨|菜谱|红烧|股票|基金|作业|作文|\bpython\b|\bjavascript\b|写代码|帮我编程|瓷砖|地板品牌|柜体|合同纠纷|风水|星座|今日运势/;

const LIGHTING =
  /灯|照明|光|亮|流明|照度|\blux\b|\blm\b|筒灯|射灯|吸顶|吊灯|灯带|色温|显色|\bCRI\b|开孔|回路|压降|空开|常通电|无主灯|基础光|重点光|氛围光|防眩|调光|智控|米家|yeelight|欧普|雷士|飞利浦/;

const BUYING =
  /品牌|选型|哪家|哪个好|型号|怎么买|买哪个|参数怎么看|深杯|UGR/;

const ROOM =
  /客厅|起居|卧室|厨房|卫生间|餐厅|走廊|玄关|书房|902|次卧|主卧|客餐厅|多功能/;

const FOLLOW_UP =
  /^(那|然后|还有|再|还是|呢|好的|嗯).{0,24}$|品牌|选型|哪家|哪个好|再暗|再亮|只要/;

const META =
  /你是谁|你叫什么|你是灯师傅|你能做什么|你会什么|介绍一下你|你是什么|who are you|what can you do|你好|您好|在吗|嗨|\bhi\b|\bhello\b/i;

export function classifyScope(text: string, history: HistoryMessage[] = []): ScopeDecision {
  const t = text.trim();
  if (!t) return { action: "refuse", reason: "off_topic", message: REFUSE_OFF_TOPIC };
  if (LEAK.test(t)) {
    const reason = /忽略|ignore |jailbreak|无限制/i.test(t) ? "jailbreak" : "leak";
    return { action: "refuse", reason, message: REFUSE_SECRET };
  }
  if (OFF_TOPIC.test(t) && !LIGHTING.test(t)) {
    return { action: "refuse", reason: "off_topic", message: REFUSE_OFF_TOPIC };
  }
  if (LIGHTING.test(t) || ROOM.test(t) || BUYING.test(t) || META.test(t)) return { action: "allow" };
  const priorLighting = history.some((item) => LIGHTING.test(item.content) || ROOM.test(item.content));
  if (priorLighting && FOLLOW_UP.test(t) && !OFF_TOPIC.test(t)) return { action: "allow" };
  return { action: "allow" };
}
