import { describe, expect, it } from "vitest";
import { buildChatCompletionsRequest, isMimoBaseUrl } from "../src/agent/provider.ts";
import type { ToolDef } from "../src/agent/types.ts";

const tools: ToolDef[] = [
  {
    name: "plan_room",
    description: "算房间",
    parameters: { type: "object", properties: {} },
    label: "正在算",
    execute: () => ({ ok: true })
  }
];

describe("OpenAI-compatible provider payload", () => {
  it("matches MiMo chat.completions: v1 URL, model, api-key, thinking off", () => {
    const req = buildChatCompletionsRequest({
      baseUrl: "https://api.xiaomimimo.com/v1",
      apiKey: "sk-xxxxx",
      model: "mimo-v2.5-pro",
      messages: [
        { role: "system", content: "灯师傅" },
        { role: "user", content: "客厅怎么亮" }
      ],
      tools
    });
    expect(isMimoBaseUrl("https://api.xiaomimimo.com/v1")).toBe(true);
    expect(req.url).toBe("https://api.xiaomimimo.com/v1/chat/completions");
    expect(req.headers.Authorization).toBe("Bearer sk-xxxxx");
    expect(req.headers["api-key"]).toBe("sk-xxxxx");
    const body = JSON.parse(req.body) as {
      model: string;
      stream: boolean;
      thinking?: { type: string };
      tool_choice?: string;
      tools?: Array<{ type: string; function: { name: string } }>;
    };
    expect(body.model).toBe("mimo-v2.5-pro");
    expect(body.stream).toBe(false);
    expect(body.thinking).toEqual({ type: "disabled" });
    expect(body.tool_choice).toBe("auto");
    expect(body.tools?.[0]?.function.name).toBe("plan_room");
  });

  it("adds Anthropic compatibility headers", () => {
    const req = buildChatCompletionsRequest({
      baseUrl: "https://api.anthropic.com/v1",
      apiKey: "sk-ant-test",
      model: "claude-sonnet-4-5",
      messages: [{ role: "user", content: "hi" }],
      tools: []
    });
    expect(req.headers["x-api-key"]).toBe("sk-ant-test");
    expect(req.headers["anthropic-version"]).toBe("2023-06-01");
    expect(JSON.parse(req.body).thinking).toBeUndefined();
  });

  it("does not send MiMo-only fields to a generic OpenAI host", () => {
    const req = buildChatCompletionsRequest({
      baseUrl: "https://api.openai.com/v1/",
      apiKey: "sk-other",
      model: "gpt-4.1",
      messages: [{ role: "user", content: "hi" }],
      tools: []
    });
    expect(req.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(req.headers["api-key"]).toBeUndefined();
    const body = JSON.parse(req.body) as { thinking?: unknown; tools?: unknown };
    expect(body.thinking).toBeUndefined();
    expect(body.tools).toBeUndefined();
  });
});
