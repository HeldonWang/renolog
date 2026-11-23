import { matchProviderId, publicProviders } from "./providers.ts";

export type LlmSettings = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

export type PublicSettings = {
  baseUrl: string;
  model: string;
  hasKey: boolean;
  keyPreview: string;
  agentStatus: "hold" | "need_key" | "ready";
  agentName: string;
  providerId: string;
  providers: Array<{
    id: string;
    name: string;
    hint: string;
    baseUrl: string;
    hosts: string[];
    models: Array<{ id: string; label: string }>;
  }>;
};

const MASK = "…";

export function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 8) return "••••";
  return `${key.slice(0, 5)}${MASK}${key.slice(-4)}`;
}

export function looksMasked(value: string, previous: string): boolean {
  if (!value) return false;
  if (value.includes(MASK) || value.includes("•")) return true;
  if (previous && maskKey(previous) === value) return true;
  return false;
}

export function applySettingsPatch(previous: LlmSettings, patch: Partial<LlmSettings>): LlmSettings {
  const nextKey = patch.apiKey ?? "";
  const keepOld = looksMasked(nextKey, previous.apiKey) || nextKey.trim() === "";
  return {
    baseUrl: (patch.baseUrl ?? previous.baseUrl).replace(/\/$/, ""),
    apiKey: keepOld ? previous.apiKey : nextKey.trim(),
    model: (patch.model ?? previous.model).trim()
  };
}

export function publicSettings(settings: LlmSettings): PublicSettings {
  return {
    baseUrl: settings.baseUrl,
    model: settings.model,
    hasKey: Boolean(settings.apiKey),
    keyPreview: maskKey(settings.apiKey),
    agentStatus: settings.apiKey ? "ready" : "need_key",
    agentName: "灯师傅",
    providerId: matchProviderId(settings.baseUrl),
    providers: publicProviders()
  };
}
