import { circuitLoad, stripPsu, voltageDrop } from "../../calc/electrical.ts";
import type { ToolDef } from "../types.ts";

function num(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export const STRIP_PSU_TOOL: ToolDef = {
  name: "strip_psu",
  description: "按灯带每米瓦数和长度选电源。默认 24V。",
  label: "正在选灯带电源",
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      wattsPerM: { type: "number" },
      meters: { type: "number" },
      volts: { type: "number", description: "12 或 24" }
    },
    required: ["wattsPerM", "meters"]
  },
  execute(args) {
    const volts = num(args.volts, 24) === 12 ? 12 : 24;
    return stripPsu({
      wattsPerM: num(args.wattsPerM, 0),
      meters: num(args.meters, 0),
      volts
    });
  }
};

export const VOLTAGE_DROP_TOOL: ToolDef = {
  name: "voltage_drop",
  description: "低压灯带铜线往返压降。需要功率、长度、线径。",
  label: "正在算压降",
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      watts: { type: "number" },
      lengthM: { type: "number" },
      sectionMm2: { type: "number" },
      volts: { type: "number" }
    },
    required: ["watts", "lengthM", "sectionMm2"]
  },
  execute(args) {
    const volts = num(args.volts, 24) === 12 ? 12 : 24;
    return voltageDrop({
      watts: num(args.watts, 0),
      volts,
      lengthM: num(args.lengthM, 0),
      sectionMm2: num(args.sectionMm2, 0)
    });
  }
};

export const CIRCUIT_LOAD_TOOL: ToolDef = {
  name: "circuit_load",
  description: "220V 照明回路负荷。空开电流和灯具总瓦、只数。",
  label: "正在看回路",
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      watts: { type: "number" },
      breakerA: { type: "number" },
      fixtureCount: { type: "number" }
    },
    required: ["watts", "breakerA"]
  },
  execute(args) {
    return circuitLoad({
      watts: num(args.watts, 0),
      breakerA: num(args.breakerA, 16),
      fixtureCount: args.fixtureCount === undefined ? undefined : num(args.fixtureCount, 0)
    });
  }
};
