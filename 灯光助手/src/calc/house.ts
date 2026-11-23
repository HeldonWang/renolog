import type { RoomPlan } from "./room-plan.ts";

export type HouseRoom = {
  id: string;
  name: string;
  lengthM: number;
  widthM: number;
  totalLumens: number;
  totalWatts: number;
  downlightCount: number;
  stripMeters: number;
};

export type HouseSummary = {
  rooms: number;
  totalLumens: number;
  totalWatts: number;
  downlightCount: number;
  stripMeters: number;
};

export function roomFromPlan(input: { id: string; name: string; lengthM: number; widthM: number; plan: RoomPlan }): HouseRoom {
  return {
    id: input.id,
    name: input.name,
    lengthM: input.lengthM,
    widthM: input.widthM,
    totalLumens: input.plan.totalLumens,
    totalWatts: input.plan.totalWatts,
    downlightCount: input.plan.picks
      .filter((item) => item.kind === "downlight")
      .reduce((sum, item) => sum + item.count, 0),
    stripMeters: input.plan.picks
      .filter((item) => item.kind === "strip")
      .reduce((sum, item) => sum + item.meters, 0)
  };
}

export function sumHouse(rooms: HouseRoom[]): HouseSummary {
  return {
    rooms: rooms.length,
    totalLumens: rooms.reduce((sum, room) => sum + room.totalLumens, 0),
    totalWatts: rooms.reduce((sum, room) => sum + room.totalWatts, 0),
    downlightCount: rooms.reduce((sum, room) => sum + room.downlightCount, 0),
    stripMeters: Math.round(rooms.reduce((sum, room) => sum + room.stripMeters, 0) * 10) / 10
  };
}
