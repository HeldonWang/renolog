import { HANDBOOK_KEYS, readHandbook } from "../handbook.ts";
import type { ToolDef } from "../types.ts";

export const HANDBOOK_TOOL: ToolDef = {
  name: "handbook",
  description: `查照明手册短卡片。topic 只能是：${HANDBOOK_KEYS.join("、")}。色温、分层、902 习惯用这个，不要编数字。`,
  label: "正在查照明手册",
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      topic: { type: "string", description: `卡片名：${HANDBOOK_KEYS.join("、")}` }
    },
    required: ["topic"]
  },
  execute(args) {
    return readHandbook(String(args.topic || ""));
  }
};
