export { planRoom } from "./room-plan.ts";
export type { RoomPlan, RoomPlanInput } from "./room-plan.ts";
export { neededLumens, roomIndex, utilizationFactor } from "./lumen-method.ts";
export {
  splitLayers,
  splitAmong,
  normalizeRoleFixtures,
  LAYER_WEIGHT,
  LAYER_LABELS,
  DEFAULT_LAYERS,
  ROLE_FIXTURES,
  DEFAULT_ROLE_FIXTURES,
  FIXTURE_KIND_LABELS
} from "./layers.ts";
export type { LayerKey, FixtureKind, RoleFixtures } from "./layers.ts";
export {
  LED_LM_PER_W,
  EFFICACY_PRESETS,
  wattsFromLumens,
  lumensFromWatts,
  lumensFromLux,
  luxFromLumens
} from "./convert.ts";
export { stripPsu, voltageDrop, circuitLoad } from "./electrical.ts";
export { roomFromPlan, sumHouse } from "./house.ts";
export type { HouseRoom, HouseSummary } from "./house.ts";
export { downlightSpacing, layoutGrid, layoutForCount, svgCeilingPlan, svgSchemePlan } from "./layout.ts";
