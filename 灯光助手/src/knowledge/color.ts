import type { RoomKey } from "./illuminance.ts";

export const COLOR: Record<RoomKey, { cct: string; cri: string }> = {
  living: { cct: "2700–3000K", cri: "80+" },
  bedroom: { cct: "2700K", cri: "80+" },
  kitchen: { cct: "3000–4000K", cri: "90+" },
  bathroom: { cct: "3000–4000K", cri: "90+" },
  dining: { cct: "2700–3000K", cri: "90+" },
  hallway: { cct: "2700–3000K", cri: "80+" },
  study: { cct: "3500–4000K", cri: "90+" }
};
