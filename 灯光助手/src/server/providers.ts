export type ModelOption = {
  id: string;
  label: string;
};

export type ProviderPreset = {
  id: string;
  name: string;
  hint: string;
  baseUrl: string;
  hosts: string[];
  models: ModelOption[];
};

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "mimo",
    name: "小米 MiMo",
    hint: "",
    baseUrl: "https://api.xiaomimimo.com/v1",
    hosts: ["api.xiaomimimo.com"],
    models: [
      { id: "mimo-v2.5-pro", label: "mimo-v2.5-pro" },
      { id: "mimo-v2.5", label: "mimo-v2.5" }
    ]
  },
  {
    id: "openai",
    name: "ChatGPT / OpenAI",
    hint: "",
    baseUrl: "https://api.openai.com/v1",
    hosts: ["api.openai.com"],
    models: [
      { id: "gpt-4.1", label: "gpt-4.1" },
      { id: "gpt-4.1-mini", label: "gpt-4.1-mini" },
      { id: "gpt-4o", label: "gpt-4o" },
      { id: "gpt-4o-mini", label: "gpt-4o-mini" }
    ]
  },
  {
    id: "anthropic",
    name: "Claude / Anthropic",
    hint: "OpenAI 兼容 /v1，不是 /messages。",
    baseUrl: "https://api.anthropic.com/v1",
    hosts: ["api.anthropic.com"],
    models: [
      { id: "claude-sonnet-4-5", label: "claude-sonnet-4-5" },
      { id: "claude-opus-4-1", label: "claude-opus-4-1" },
      { id: "claude-haiku-4-5", label: "claude-haiku-4-5" }
    ]
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    hint: "",
    baseUrl: "https://api.deepseek.com/v1",
    hosts: ["api.deepseek.com"],
    models: [
      { id: "deepseek-chat", label: "deepseek-chat" },
      { id: "deepseek-reasoner", label: "deepseek-reasoner" }
    ]
  },
  {
    id: "minimax",
    name: "MiniMax",
    hint: "国内地址 api.minimaxi.com/v1。",
    baseUrl: "https://api.minimax.io/v1",
    hosts: ["api.minimax.io", "api.minimaxi.com"],
    models: [
      { id: "MiniMax-M2.5", label: "MiniMax-M2.5" },
      { id: "MiniMax-M2.5-highspeed", label: "MiniMax-M2.5-highspeed" },
      { id: "MiniMax-M3", label: "MiniMax-M3" }
    ]
  },
  {
    id: "moonshot",
    name: "Kimi / Moonshot",
    hint: "",
    baseUrl: "https://api.moonshot.cn/v1",
    hosts: ["api.moonshot.cn"],
    models: [
      { id: "kimi-k2-turbo-preview", label: "kimi-k2-turbo-preview" },
      { id: "moonshot-v1-auto", label: "moonshot-v1-auto" }
    ]
  },
  {
    id: "qwen",
    name: "通义千问",
    hint: "",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    hosts: ["dashscope.aliyuncs.com"],
    models: [
      { id: "qwen-plus", label: "qwen-plus" },
      { id: "qwen-max", label: "qwen-max" },
      { id: "qwen-turbo", label: "qwen-turbo" }
    ]
  },
  {
    id: "zhipu",
    name: "智谱 GLM",
    hint: "",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    hosts: ["open.bigmodel.cn"],
    models: [
      { id: "glm-4.5", label: "glm-4.5" },
      { id: "glm-4-flash", label: "glm-4-flash" }
    ]
  },
  {
    id: "custom",
    name: "其他（自己填）",
    hint: "填对方的 /v1 地址。",
    baseUrl: "",
    hosts: [],
    models: []
  }
];

export const CUSTOM_MODEL = "__custom__";

function hostOf(baseUrl: string): string {
  try {
    return new URL(baseUrl).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function matchProviderId(baseUrl: string): string {
  const host = hostOf(baseUrl);
  if (!host) return "custom";
  for (const preset of PROVIDER_PRESETS) {
    if (preset.hosts.some((item) => host === item || host.endsWith(`.${item}`))) {
      return preset.id;
    }
  }
  return "custom";
}

export function getProvider(id: string): ProviderPreset {
  return PROVIDER_PRESETS.find((item) => item.id === id) || PROVIDER_PRESETS[PROVIDER_PRESETS.length - 1];
}

export function publicProviders(): ProviderPreset[] {
  return PROVIDER_PRESETS;
}
