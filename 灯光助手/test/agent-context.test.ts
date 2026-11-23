import { describe, expect, it } from "vitest";
import { LIGHTING_AGENT } from "../src/agent/agents/lighting.ts";
import { buildSystemPrompt, knowledgeBlock } from "../src/agent/context.ts";
import { pickSkills } from "../src/agent/skills/registry.ts";
import { pickSpecialists } from "../src/agent/specialists/registry.ts";

describe("agent prompts are actually applied", () => {
  it("puts rules, decision chain, specialists and handbook into the system prompt", () => {
    const text = "卧室用暖光还是冷光";
    const specialists = pickSpecialists(text);
    const skills = pickSkills(LIGHTING_AGENT, text);
    const prompt = buildSystemPrompt(
      LIGHTING_AGENT,
      skills,
      specialists,
      undefined,
      knowledgeBlock(["color", "layers"])
    );
    expect(prompt).toContain("四步");
    expect(prompt).toContain("绝口不提");
    expect(prompt).toContain("观感顾问");
    expect(prompt).toContain("色温和显色");
    expect(prompt).toContain("灯师傅");
  });
});
