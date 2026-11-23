import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applySettingsPatch, type LlmSettings } from "./settings.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ENV_PATH = path.join(ROOT, ".env");

function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return out;
}

export function defaultSettings(): LlmSettings {
  return {
    baseUrl: "https://api.xiaomimimo.com/v1",
    apiKey: "",
    model: "mimo-v2.5-pro"
  };
}

export function readEnvFile(): LlmSettings {
  try {
    const parsed = parseEnv(readFileSync(ENV_PATH, "utf8"));
    return {
      baseUrl: parsed.LLM_BASE_URL || defaultSettings().baseUrl,
      apiKey: parsed.LLM_API_KEY || "",
      model: parsed.LLM_MODEL || defaultSettings().model
    };
  } catch {
    return defaultSettings();
  }
}

export function writeEnvFile(settings: LlmSettings): void {
  mkdirSync(ROOT, { recursive: true });
  const port = process.env.PORT || "9030";
  const body = `# 由灯光助手「设置」页写入。不要提交到 git。
LLM_BASE_URL=${settings.baseUrl}
LLM_API_KEY=${settings.apiKey}
LLM_MODEL=${settings.model}
PORT=${port}
`;
  writeFileSync(ENV_PATH, body, "utf8");
}

export function saveSettingsPatch(patch: Partial<LlmSettings>): LlmSettings {
  const next = applySettingsPatch(readEnvFile(), patch);
  writeEnvFile(next);
  return next;
}

export function envPath(): string {
  return ENV_PATH;
}

export { ROOT };
