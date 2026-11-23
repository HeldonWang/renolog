import { describe, expect, it } from "vitest";
import { HANDBOOK_KEYS, readHandbook } from "../src/agent/handbook.ts";

describe("handbook cards", () => {
  it("has the starter cards a lighting agent needs", () => {
    expect(HANDBOOK_KEYS.sort()).toEqual(
      ["902", "buy", "color", "efficacy", "layers", "practice", "rooms"].sort()
    );
  });

  it("returns a living-room lux card without source paths or factory tables", () => {
    const card = readHandbook("rooms");
    expect(card).toMatchObject({ title: expect.any(String), body: expect.stringContaining("客厅") });
    if ("body" in card) {
      expect(card.body).toContain("150");
      expect(card.body).not.toMatch(/src\/|Lithonia|CU_BASE|\.ts\b/);
    }
  });

  it("lists allowed keys when the topic is unknown", () => {
    const miss = readHandbook("secret-algo");
    expect(miss).toMatchObject({ error: expect.stringContaining("rooms") });
  });
});
