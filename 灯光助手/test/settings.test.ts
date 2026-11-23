import { describe, expect, it } from "vitest";
import { maskKey, publicSettings, applySettingsPatch } from "../src/server/settings.ts";
import { defaultSettings } from "../src/server/env.ts";

describe("LLM settings", () => {
  it("masks an API key so the page never shows the middle characters", () => {
    expect(maskKey("sk-abcdefghijklmnop")).toBe("sk-ab…mnop");
    expect(maskKey("")).toBe("");
    expect(maskKey("short")).toBe("••••");
  });

  it("keeps the previous key when the form sends a masked placeholder", () => {
    const next = applySettingsPatch(
      {
        baseUrl: "https://api.openai.com/v1",
        apiKey: "sk-old-secret-key-123456",
        model: "gpt-4.1"
      },
      {
        baseUrl: "https://api.deepseek.com/v1",
        apiKey: "sk-ab…3456",
        model: "deepseek-chat"
      }
    );
    expect(next.baseUrl).toBe("https://api.deepseek.com/v1");
    expect(next.apiKey).toBe("sk-old-secret-key-123456");
    expect(next.model).toBe("deepseek-chat");
  });

  it("tells the UI the expert is ready when a key is saved", () => {
    const view = publicSettings({
      baseUrl: "https://api.openai.com/v1",
      apiKey: "sk-abcdefghijklmnop",
      model: "gpt-4.1"
    });
    expect(view.hasKey).toBe(true);
    expect(view.agentStatus).toBe("ready");
    expect(view.apiKey).toBeUndefined();
    expect(view.keyPreview).toContain("…");
  });

  it("asks for a key when none is stored", () => {
    const view = publicSettings({
      baseUrl: "https://api.openai.com/v1",
      apiKey: "",
      model: "gpt-4.1"
    });
    expect(view.hasKey).toBe(false);
    expect(view.agentStatus).toBe("need_key");
  });

  it("defaults to MiMo OpenAI-compatible endpoint", () => {
    const defaults = defaultSettings();
    expect(defaults.baseUrl).toBe("https://api.xiaomimimo.com/v1");
    expect(defaults.model).toBe("mimo-v2.5-pro");
    expect(defaults.apiKey).toBe("");
  });

  it("exposes the provider catalog on the public settings view", () => {
    const view = publicSettings({
      baseUrl: "https://api.xiaomimimo.com/v1",
      apiKey: "",
      model: "mimo-v2.5-pro"
    });
    expect(view.providerId).toBe("mimo");
    expect(view.providers.some((item) => item.id === "openai")).toBe(true);
    expect(view.providers.some((item) => item.id === "anthropic")).toBe(true);
  });
});
