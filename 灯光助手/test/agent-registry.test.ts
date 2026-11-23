import { describe, expect, it } from "vitest";
import { getAgent, listAgents, routeAgent } from "../src/agent/agents/registry.ts";
import { pickSkills } from "../src/agent/skills/registry.ts";

describe("agent and skill registries", () => {
  it("registers only the lighting agent for now", () => {
    expect(listAgents().map((item) => item.id)).toEqual(["lighting"]);
    expect(getAgent("lighting").name).toBe("灯师傅");
  });

  it("routes every allowed turn to lighting until more agents exist", () => {
    expect(routeAgent("次卧灯带要不要补电").id).toBe("lighting");
  });

  it("always loads the room skill and adds color or power skills when asked", () => {
    const agent = getAgent("lighting");
    const roomOnly = pickSkills(agent, "客厅要几只筒灯");
    expect(roomOnly.map((item) => item.id)).toContain("room");
    expect(roomOnly.map((item) => item.id)).not.toContain("color");
    const withColor = pickSkills(agent, "卧室色温用2700还是4000");
    expect(withColor.map((item) => item.id)).toEqual(expect.arrayContaining(["color", "room"]));
    const withStrip = pickSkills(agent, "灯带要不要补电");
    expect(withStrip.map((item) => item.id)).toContain("strip");
  });
});
