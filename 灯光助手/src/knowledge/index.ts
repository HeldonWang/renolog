export { ROOMS, ROOM_KEYS, getTargetLux } from "./illuminance.ts";
export type { RoomKey, Standard, BrightnessLevel } from "./illuminance.ts";
export {
  CEILING_R,
  WALL_R,
  FLOOR_R,
  reflectanceModifier
} from "./reflectance.ts";
export type { CeilingFinish, WallFinish, FloorFinish } from "./reflectance.ts";
export {
  AMBIENT_DOWNLIGHTS,
  ACCENT_SPOTS,
  CEILING_LIGHTS,
  PENDANT_LIGHTS,
  WALLWASH_LIGHTS,
  TRACK_SPOTS,
  FLOOR_LAMPS,
  SCONCE_LIGHTS,
  BED_PENDANTS,
  HOME_STRIP,
  KIND_EFFICACY,
  LED_MF,
  cuBaseFor,
  cuBaseForKind
} from "./fixtures.ts";
export type { Cleanliness, DownlightSpec, FixtureKind } from "./fixtures.ts";
export { COLOR } from "./color.ts";
export { HOME_PRACTICE, ROOM_PRESETS } from "./home-practice.ts";
export { KNOWLEDGE_SOURCES } from "./sources.ts";
export {
  COPPER_OHM_PER_M,
  VOLTAGE_DROP,
  STRIP_FEED,
  LIGHTING_CIRCUIT,
  copperOhmPerM
} from "./electrical.ts";
