import { describe, expect, it } from "vitest";
import { getProvider, matchProviderId, PROVIDER_PRESETS } from "../src/server/providers.ts";

describe("LLM provider catalog", () => {
  it("recognizes common hosts", () => {
    expect(matchProviderId("https://api.xiaomimimo.com/v1")).toBe("mimo");
    expect(matchProviderId("https://api.openai.com/v1")).toBe("openai");
    expect(matchProviderId("https://api.anthropic.com/v1")).toBe("anthropic");
    expect(matchProviderId("https://api.deepseek.com/v1")).toBe("deepseek");
    expect(matchProviderId("https://api.minimax.io/v1")).toBe("minimax");
    expect(matchProviderId("https://api.minimaxi.com/v1")).toBe("minimax");
    expect(matchProviderId("https://example.com/v1")).toBe("custom");
  });

  it("lists ChatGPT, Claude, DeepSeek and MiniMax with models", () => {
    const ids = PROVIDER_PRESETS.map((item) => item.id);
    expect(ids).toEqual(expect.arrayContaining(["openai", "anthropic", "deepseek", "minimax", "mimo", "custom"]));
    expect(getProvider("openai").models.length).toBeGreaterThan(0);
    expect(getProvider("anthropic").models[0]?.id).toMatch(/claude/);
    expect(getProvider("minimax").models[0]?.id).toMatch(/MiniMax/);
  });
});
