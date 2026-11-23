import { $, mountChrome, toast } from "./nav.ts";

mountChrome("settings");

type Provider = {
  id: string;
  name: string;
  hint: string;
  baseUrl: string;
  hosts: string[];
  models: Array<{ id: string; label: string }>;
};

type SettingsView = {
  baseUrl: string;
  model: string;
  hasKey: boolean;
  keyPreview: string;
  agentStatus: string;
  providerId: string;
  providers: Provider[];
};

const CUSTOM = "__custom__";
let providers: Provider[] = [];
let remoteModels: string[] = [];
let syncing = false;

function providerSel(): HTMLSelectElement {
  return $<HTMLSelectElement>("provider");
}
function modelPick(): HTMLSelectElement {
  return $<HTMLSelectElement>("modelPick");
}
function modelInput(): HTMLInputElement {
  return $<HTMLInputElement>("model");
}
function baseInput(): HTMLInputElement {
  return $<HTMLInputElement>("baseUrl");
}

function currentProvider(): Provider | undefined {
  return providers.find((item) => item.id === providerSel().value);
}

function fillProviders(selectedId: string): void {
  providerSel().innerHTML = providers
    .map((item) => `<option value="${item.id}">${item.name}</option>`)
    .join("");
  providerSel().value = providers.some((item) => item.id === selectedId) ? selectedId : "custom";
}

function isChatModel(id: string): boolean {
  return !/(?:^|[-_])(asr|tts|whisper|embed|embedding|image|video|audio|voiceclone|voicedesign|moderation|realtime|transcribe)(?:$|[-_])/i.test(id);
}

function modelChoices(provider: Provider | undefined, current: string): Array<{ id: string; label: string }> {
  const seen = new Set<string>();
  const list: Array<{ id: string; label: string }> = [];
  for (const item of provider?.models || []) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    list.push(item);
  }
  for (const id of remoteModels) {
    if (!isChatModel(id) || seen.has(id)) continue;
    seen.add(id);
    list.push({ id, label: `${id}（接口里的）` });
  }
  if (current && !seen.has(current)) list.unshift({ id: current, label: `${current}（当前）` });
  list.push({ id: CUSTOM, label: "自己填写…" });
  return list;
}

function fillModels(current: string): void {
  const choices = modelChoices(currentProvider(), current);
  modelPick().innerHTML = choices.map((item) => `<option value="${item.id}">${item.label}</option>`).join("");
  const known = choices.some((item) => item.id === current);
  modelPick().value = known ? current : CUSTOM;
  modelInput().value = current;
  $("modelCustomWrap").hidden = modelPick().value !== CUSTOM;
}

function applyHint(): void {
  const preset = currentProvider();
  $("providerHint").textContent = preset?.hint || "";
}

function applyProvider(id: string, keep?: { model?: string; baseUrl?: string }): void {
  syncing = true;
  const preset = providers.find((item) => item.id === id);
  providerSel().value = preset?.id || "custom";
  if (keep?.baseUrl) baseInput().value = keep.baseUrl;
  else if (preset?.baseUrl) baseInput().value = preset.baseUrl;
  const nextModel = keep?.model || preset?.models[0]?.id || modelInput().value;
  fillModels(nextModel);
  applyHint();
  syncing = false;
}

async function loadRemoteModels(): Promise<void> {
  try {
    const res = await fetch("/api/settings/models");
    const data = (await res.json()) as { models?: string[] };
    remoteModels = data.models || [];
    fillModels(modelInput().value.trim());
  } catch {
    remoteModels = [];
  }
}

async function load(): Promise<void> {
  const res = await fetch("/api/settings");
  const data = (await res.json()) as SettingsView;
  providers = data.providers || [];
  fillProviders(data.providerId);
  applyProvider(data.providerId, { model: data.model, baseUrl: data.baseUrl });
  $("keyState").textContent = data.hasKey ? `已保存 ${data.keyPreview}` : "未填 Key";
  if (data.hasKey) void loadRemoteModels();
}

providerSel().addEventListener("change", () => {
  remoteModels = [];
  applyProvider(providerSel().value);
});

modelPick().addEventListener("change", () => {
  const custom = modelPick().value === CUSTOM;
  $("modelCustomWrap").hidden = !custom;
  if (!custom) modelInput().value = modelPick().value;
});

baseInput().addEventListener("change", () => {
  if (syncing) return;
  const url = baseInput().value.trim();
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    host = "";
  }
  const matched = providers.find((item) =>
    item.hosts.some((h) => host === h || host.endsWith(`.${h}`))
  );
  applyProvider(matched?.id || "custom", { model: modelInput().value.trim(), baseUrl: url });
});

$<HTMLFormElement>("setForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("setError");
  err.hidden = true;
  try {
    const model =
      modelPick().value === CUSTOM ? modelInput().value.trim() : modelPick().value.trim() || modelInput().value.trim();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        baseUrl: baseInput().value.trim(),
        model,
        apiKey: $<HTMLInputElement>("apiKey").value
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "保存失败");
    $<HTMLInputElement>("apiKey").value = "";
    toast("已写入本机 .env");
    await load();
  } catch (ex) {
    err.hidden = false;
    err.textContent = ex instanceof Error ? ex.message : "保存失败";
  }
});

void load();
