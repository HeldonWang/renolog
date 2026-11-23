import { describe, expect, it } from "vitest";
import { runAgentTurn } from "../src/agent/runtime.ts";
import type { ChatProvider, ProviderResponse } from "../src/agent/provider.ts";

function scriptedProvider(steps: ProviderResponse[]): ChatProvider {
  let i = 0;
  return {
    async chat() {
      const step = steps[i] ?? { content: "好", toolCalls: [] };
      i += 1;
      return step;
    }
  };
}

describe("agent runtime", () => {
  it("asks the model who it is instead of a canned refuse", async () => {
    let called = 0;
    const out = await runAgentTurn({
      userText: "你是谁",
      history: [],
      provider: {
        async chat() {
          called += 1;
          return { content: "我是灯师傅，家装照明顾问。", toolCalls: [] };
        }
      },
      model: "test"
    });
    expect(called).toBe(1);
    expect(out.refused).toBe(false);
    expect(out.reply).toContain("灯师傅");
  });

  it("refuses off-topic without calling the model", async () => {
    let called = 0;
    const provider: ChatProvider = {
      async chat() {
        called += 1;
        return { content: "不该出现", toolCalls: [] };
      }
    };
    const out = await runAgentTurn({
      userText: "今天天气怎么样",
      history: [],
      provider,
      model: "test"
    });
    expect(called).toBe(0);
    expect(out.refused).toBe(true);
    expect(out.reply).toContain("照明");
    expect(out.usedTools).toEqual([]);
  });

  it("runs plan_room before answering with lumens", async () => {
    const out = await runAgentTurn({
      userText: "5米乘4米客厅只要筒灯要多少流明",
      history: [],
      provider: scriptedProvider([
        {
          content: null,
          toolCalls: [
            {
              id: "c1",
              name: "plan_room",
              arguments: JSON.stringify({
                lengthM: 5,
                widthM: 4,
                ceilingM: 2.8,
                room: "living",
                layers: ["ambient"]
              })
            }
          ]
        },
        { content: "这一间大约需要 6887 流明。", toolCalls: [] }
      ]),
      model: "test"
    });
    expect(out.refused).toBe(false);
    expect(out.usedTools).toContain("plan_room");
    expect(out.reply).toContain("6887");
  });

  it("answers fixture shopping without demanding room size", async () => {
    const out = await runAgentTurn({
      userText: "筒灯选购还要注意什么，角度一般都是24度意味着什么",
      history: [],
      provider: scriptedProvider([
        {
          content: "24度是比较聚的光束角，适合打重点。家用筒灯常见 7W 到 12W，还要看开孔和深杯防眩。",
          toolCalls: []
        }
      ]),
      model: "test"
    });
    expect(out.reply).toContain("24度");
    expect(out.reply).not.toMatch(/长宽层高/);
  });

  it("does not keep invented quantities when no tool ran", async () => {
    const out = await runAgentTurn({
      userText: "客厅要多少流明",
      history: [],
      provider: scriptedProvider([{ content: "随便给你 99999 流明就行。", toolCalls: [] }]),
      model: "test"
    });
    expect(out.reply).not.toContain("99999");
    expect(out.reply).toMatch(/尺寸|计算器|问灯师傅/);
  });

  it("uses the calculator when the room is already known, even without a tool call", async () => {
    const out = await runAgentTurn({
      userText: "这一间要多亮",
      history: [],
      roomContext: {
        lengthM: 5,
        widthM: 4,
        ceilingM: 2.8,
        room: "living",
        standard: "comfort",
        level: "standard",
        layers: ["ambient"]
      },
      provider: scriptedProvider([{ content: "这一间大约需要 6887 流明。", toolCalls: [] }]),
      model: "test"
    });
    expect(out.usedTools).toContain("plan_room");
    expect(out.reply).toContain("6887");
  });

  it("falls back to calculator copy if the model invents extra lumens", async () => {
    const out = await runAgentTurn({
      userText: "这一间要多亮",
      history: [],
      roomContext: {
        lengthM: 5,
        widthM: 4,
        ceilingM: 2.8,
        room: "living",
        standard: "comfort",
        level: "standard",
        layers: ["ambient"]
      },
      provider: scriptedProvider([
        { content: "大约 99999 流明就够了。", toolCalls: [] },
        { content: "还是 99999 流明。", toolCalls: [] }
      ]),
      model: "test"
    });
    expect(out.reply).toContain("6887");
    expect(out.reply).not.toContain("99999");
  });
});
