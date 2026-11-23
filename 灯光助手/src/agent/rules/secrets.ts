import { REFUSE_SECRET } from "./scope.ts";

const OUT_LEAK =
  /src\/agent|placeholder\.ts|CU_BASE|KIND_EFFICACY|system prompt|LLM_API_KEY|docs\/灯师傅|\.env\b|tool_calls|chat\/completions/i;

export function scrubSecrets(text: string): { text: string; blocked: boolean } {
  if (OUT_LEAK.test(text)) return { text: REFUSE_SECRET, blocked: true };
  return { text, blocked: false };
}
