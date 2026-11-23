import { getAgent, routeAgent } from "./agents/registry.ts";
import { buildSystemPrompt, knowledgeBlock } from "./context.ts";
import type { ChatMessage, ChatProvider, OpenAIToolCall } from "./provider.ts";
import { asksForRoomQuantities, quantitiesCovered } from "./rules/numbers.ts";
import { scrubSecrets } from "./rules/secrets.ts";
import { classifyScope } from "./rules/scope.ts";
import { pickSkills } from "./skills/registry.ts";
import { pickSpecialists, specialistTopics, specialistToolNames } from "./specialists/registry.ts";
import { executeTool, getTool, toolsFor } from "./tools/registry.ts";
import type { AgentRoomContext, HistoryMessage } from "./types.ts";

const MAX_ROUNDS = 8;
const NEED_SIZE = "我需要先算。请告诉我房间长宽层高，或从计算器点「问灯师傅」。";

export type AgentTurnInput = {
  userText: string;
  history: HistoryMessage[];
  roomContext?: AgentRoomContext;
  provider: ChatProvider;
  model: string;
  agentId?: string;
  onStatus?: (text: string) => void;
};

export type AgentTurnResult = {
  reply: string;
  usedTools: string[];
  refused: boolean;
  agentId: string;
};

function parseArgs(raw: string): Record<string, unknown> {
  try {
    const value = JSON.parse(raw || "{}") as unknown;
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function mergePlanArgs(args: Record<string, unknown>, room?: AgentRoomContext): Record<string, unknown> {
  if (!room) return args;
  return {
    lengthM: room.lengthM,
    widthM: room.widthM,
    ceilingM: room.ceilingM,
    room: room.room,
    standard: room.standard,
    level: room.level,
    layers: room.layers,
    ...args
  };
}

function stringifyTool(data: unknown): string {
  return JSON.stringify(data);
}

function fallbackFromPlan(raw: string): string | null {
  try {
    const plan = JSON.parse(raw) as {
      targetLux?: number;
      estimatedLux?: number;
      totalLumens?: number;
      picks?: Array<{ label?: string; qty?: string }>;
    };
    if (!plan.totalLumens) return null;
    const pick = (plan.picks || [])
      .map((item) => `${item.qty || ""} ${item.label || ""}`.trim())
      .filter(Boolean)
      .join("，");
    return `这一间按家装舒适大约 ${plan.targetLux} lux，估算落到桌面约 ${plan.estimatedLux} lux，需要大约 ${plan.totalLumens} 流明。${pick ? `建议：${pick}。` : ""}这是家装估算，不能当施工图。`;
  } catch {
    return null;
  }
}

function seedRoomPlan(
  room: AgentRoomContext | undefined,
  usedTools: string[],
  payloads: string[]
): string | null {
  if (!room || !(room.lengthM > 0 && room.widthM > 0 && room.ceilingM > 0)) return null;
  const result = executeTool("plan_room", mergePlanArgs({}, room));
  const payload = stringifyTool(result);
  usedTools.push("plan_room");
  payloads.push(payload);
  return payload;
}

export async function runAgentTurn(input: AgentTurnInput): Promise<AgentTurnResult> {
  const scoped = classifyScope(input.userText, input.history);
  if (scoped.action === "refuse") {
    return { reply: scoped.message, usedTools: [], refused: true, agentId: "lighting" };
  }

  const agent = input.agentId ? getAgent(input.agentId) : routeAgent(input.userText);
  const specialists = pickSpecialists(input.userText);
  const skills = pickSkills(agent, input.userText);
  const toolNames = [...new Set([...agent.toolNames, ...specialistToolNames(specialists)])];
  const tools = toolsFor(toolNames);
  const usedTools: string[] = [];
  const payloads: string[] = [];
  const seeded = seedRoomPlan(input.roomContext, usedTools, payloads);
  const knowledge = knowledgeBlock(specialistTopics(specialists));
  const allowedBlob = [input.userText, JSON.stringify(input.roomContext || {}), knowledge];
  input.onStatus?.(`顾问席：${specialists.map((item) => item.name).join("、")}`);
  if (seeded) input.onStatus?.("正在算这一间");

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: buildSystemPrompt(agent, skills, specialists, input.roomContext, knowledge)
    },
    ...(seeded
      ? [
          {
            role: "system" as const,
            content: `本间计算器结果，数字必须照抄，不要改。然后用顾问判断把人话讲清楚：\n${seeded}`
          }
        ]
      : []),
    ...input.history.map((item) => ({ role: item.role, content: item.content })),
    { role: "user", content: input.userText }
  ];

  let askedFix = false;
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const response = await input.provider.chat({ model: input.model, messages, tools });
    if (response.toolCalls.length) {
      const assistant: ChatMessage = {
        role: "assistant",
        content: response.content,
        tool_calls: response.toolCalls.map((call) => ({
          id: call.id,
          type: "function",
          function: { name: call.name, arguments: call.arguments }
        }))
      };
      if (response.reasoningContent) assistant.reasoning_content = response.reasoningContent;
      messages.push(assistant);
      for (const call of response.toolCalls) {
        await handleToolCall(call, input, usedTools, payloads, messages);
        const last = messages[messages.length - 1];
        if (last?.role === "tool" && last.content?.includes('"refused":true')) {
          const parsed = JSON.parse(last.content) as { message?: string };
          return {
            reply: parsed.message || last.content,
            usedTools,
            refused: true,
            agentId: agent.id
          };
        }
      }
      continue;
    }

    const drafted = (response.content || "").trim() || "我没听清。请再说一次这一间怎么亮。";
    const clean = scrubSecrets(drafted);
    if (clean.blocked) {
      return { reply: clean.text, usedTools, refused: true, agentId: agent.id };
    }
    if (!quantitiesCovered(clean.text, payloads, allowedBlob)) {
      if (!askedFix && payloads.length) {
        askedFix = true;
        messages.push({ role: "assistant", content: drafted });
        messages.push({
          role: "user",
          content: "刚才有的流明/lux/瓦/只数不在工具结果里。删掉对不上的数，只用工具里的数字重说。"
        });
        continue;
      }
      if (seeded) {
        const fallback = fallbackFromPlan(seeded);
        if (fallback) return { reply: fallback, usedTools, refused: false, agentId: agent.id };
      }
      if (asksForRoomQuantities(input.userText)) {
        return { reply: NEED_SIZE, usedTools, refused: false, agentId: agent.id };
      }
      return { reply: clean.text, usedTools, refused: false, agentId: agent.id };
    }
    return { reply: clean.text, usedTools, refused: false, agentId: agent.id };
  }

  return { reply: "这次步骤有点多。请把问题拆成一间房再问。", usedTools, refused: false, agentId: agent.id };
}

async function handleToolCall(
  call: OpenAIToolCall,
  input: AgentTurnInput,
  usedTools: string[],
  payloads: string[],
  messages: ChatMessage[]
): Promise<void> {
  const tool = getTool(call.name);
  input.onStatus?.(tool?.label || "正在查");
  usedTools.push(call.name);
  let args = parseArgs(call.arguments);
  if (call.name === "plan_room" || call.name === "layout_downlights") {
    args = mergePlanArgs(args, input.roomContext);
  }
  const result = executeTool(call.name, args);
  const payload = stringifyTool(result);
  payloads.push(payload);
  messages.push({
    role: "tool",
    tool_call_id: call.id,
    content: payload
  });
}
