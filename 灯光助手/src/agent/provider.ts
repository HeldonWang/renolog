import type { ToolDef } from "./types.ts";

export type OpenAIToolCall = {
  id: string;
  name: string;
  arguments: string;
};

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
  reasoning_content?: string | null;
};

export type ProviderResponse = {
  content: string | null;
  toolCalls: OpenAIToolCall[];
  reasoningContent?: string | null;
};

export type ChatProvider = {
  chat: (input: {
    model: string;
    messages: ChatMessage[];
    tools: ToolDef[];
  }) => Promise<ProviderResponse>;
};

export type ChatCompletionsRequest = {
  url: string;
  headers: Record<string, string>;
  body: string;
};

export function isMimoBaseUrl(baseUrl: string): boolean {
  try {
    return new URL(baseUrl).hostname.toLowerCase().includes("xiaomimimo.com");
  } catch {
    return /xiaomimimo\.com/i.test(baseUrl);
  }
}

export function isAnthropicBaseUrl(baseUrl: string): boolean {
  try {
    return new URL(baseUrl).hostname.toLowerCase().includes("anthropic.com");
  } catch {
    return /anthropic\.com/i.test(baseUrl);
  }
}

export function chatAuthHeaders(baseUrl: string, apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`
  };
  if (isMimoBaseUrl(baseUrl)) headers["api-key"] = apiKey;
  if (isAnthropicBaseUrl(baseUrl)) {
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
  }
  return headers;
}

export function toOpenAITools(tools: ToolDef[]) {
  return tools.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters
    }
  }));
}

export function buildChatCompletionsRequest(input: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  tools: ToolDef[];
}): ChatCompletionsRequest {
  const root = input.baseUrl.replace(/\/$/, "");
  const mimo = isMimoBaseUrl(root);
  const headers = chatAuthHeaders(root, input.apiKey);

  const payload: Record<string, unknown> = {
    model: input.model,
    messages: input.messages,
    stream: false
  };
  if (input.tools.length) {
    payload.tools = toOpenAITools(input.tools);
    payload.tool_choice = "auto";
  }
  if (mimo) {
    payload.thinking = { type: "disabled" };
  }

  return {
    url: `${root}/chat/completions`,
    headers,
    body: JSON.stringify(payload)
  };
}

export function createOpenAIProvider(input: { baseUrl: string; apiKey: string }): ChatProvider {
  return {
    async chat(req) {
      const built = buildChatCompletionsRequest({
        baseUrl: input.baseUrl,
        apiKey: input.apiKey,
        model: req.model,
        messages: req.messages,
        tools: req.tools
      });
      const res = await fetch(built.url, {
        method: "POST",
        headers: built.headers,
        body: built.body
      });
      const raw = await res.text();
      if (!res.ok) {
        throw new Error(`模型接口 ${res.status}：${raw.slice(0, 280) || "请求失败"}`);
      }
      const data = JSON.parse(raw) as {
        choices?: Array<{
          message?: {
            content?: string | null;
            reasoning_content?: string | null;
            tool_calls?: Array<{
              id: string;
              function?: { name?: string; arguments?: string };
            }>;
          };
        }>;
      };
      const message = data.choices?.[0]?.message;
      const toolCalls = (message?.tool_calls || [])
        .filter((item) => item.function?.name)
        .map((item) => ({
          id: item.id,
          name: item.function?.name || "",
          arguments: item.function?.arguments || "{}"
        }));
      return {
        content: message?.content ?? null,
        reasoningContent: message?.reasoning_content ?? null,
        toolCalls
      };
    }
  };
}

export async function listRemoteModels(input: { baseUrl: string; apiKey: string }): Promise<string[]> {
  const root = input.baseUrl.replace(/\/$/, "");
  const res = await fetch(`${root}/models`, {
    headers: chatAuthHeaders(root, input.apiKey)
  });
  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`模型列表 ${res.status}：${raw.slice(0, 180) || "读不到"}`);
  }
  const data = JSON.parse(raw) as { data?: Array<{ id?: string }> };
  return (data.data || [])
    .map((item) => item.id || "")
    .filter((id) => id && !/(?:^|[-_])(asr|tts|whisper|embed|embedding|image|video|audio|voiceclone|voicedesign|moderation|realtime|transcribe)(?:$|[-_])/i.test(id));
}
