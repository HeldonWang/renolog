import { planRoom, type RoomPlanInput } from "@engine/calc/room-plan.ts";
import { LAYER_LABELS } from "@engine/calc/layers.ts";
import { MARK_CLASS } from "@engine/calc/layout.ts";
import { ROOMS, getTargetLux, type RoomKey } from "@engine/knowledge/illuminance.ts";
import { ROOM_PRESETS } from "@engine/knowledge/home-practice.ts";
import { $, bindReveal, mountChrome, toast, TOOLS } from "./nav.ts";
import { mountLayerPicker, readLayerPicker, refreshLayerPicker } from "./layer-picker.ts";

mountChrome("home");

const layerHost = $("layerPicker");
mountLayerPicker(layerHost);

const roomSel = $<HTMLSelectElement>("room");
const presetSel = $<HTMLSelectElement>("preset");
const luxHint = $("luxHint");
const form = $<HTMLFormElement>("calcForm");
const result = $("result");
const formError = $("formError");

for (const [key, spec] of Object.entries(ROOMS)) {
  const opt = document.createElement("option");
  opt.value = key;
  opt.textContent = spec.label;
  if (key === "living") opt.selected = true;
  roomSel.append(opt);
}

const custom = document.createElement("option");
custom.value = "custom";
custom.textContent = "自己填尺寸";
presetSel.append(custom);
for (const preset of ROOM_PRESETS) {
  const opt = document.createElement("option");
  opt.value = preset.id;
  opt.textContent = preset.label;
  if (preset.id === "demo-living") opt.selected = true;
  presetSel.append(opt);
}

const grid = document.getElementById("toolsGrid");
if (grid) {
  grid.innerHTML = TOOLS.map(
    (tool) => `<a class="tool-card reveal" href="${tool.href}">
      <div class="tool-card-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4"/></svg></div>
      <div class="tool-card-body">
        <div class="tool-card-title">${tool.title}</div>
        <div class="tool-card-desc">${tool.desc}</div>
        <div class="tool-card-cta">${tool.cta} →</div>
      </div>
    </a>`
  ).join("");
  bindReveal();
}

function refreshHint(): void {
  const room = roomSel.value as RoomKey;
  luxHint.textContent = `国标下限 ${getTargetLux({ room, standard: "gb" })} lux，家装舒适约 ${getTargetLux({ room, standard: "comfort" })} lux。默认按舒适算。`;
}

presetSel.addEventListener("change", () => {
  const preset = ROOM_PRESETS.find((item) => item.id === presetSel.value);
  if (!preset) return;
  roomSel.value = preset.room;
  $<HTMLInputElement>("length").value = String(preset.lengthM);
  $<HTMLInputElement>("width").value = String(preset.widthM);
  $<HTMLInputElement>("ceiling").value = String(preset.ceilingM);
  refreshHint();
});
roomSel.addEventListener("change", refreshHint);
refreshHint();

function pct(part: number, total: number): number {
  return total ? Math.round((part / total) * 100) : 0;
}

function render(plan: ReturnType<typeof planRoom>, input: RoomPlanInput): void {
  sessionStorage.setItem(
    "lighting.roomContext",
    JSON.stringify({
      lengthM: input.lengthM,
      widthM: input.widthM,
      ceilingM: input.ceilingM,
      room: input.room,
      standard: input.standard,
      level: input.level,
      layers: input.layers,
      summary: `${plan.roomLabel} ${input.lengthM}×${input.widthM} m · 目标 ${plan.targetLux} lux · ${plan.totalLumens} lm`
    })
  );
    const pickRows = plan.picks
    .map(
      (item) => `<tr>
        <td>${LAYER_LABELS[item.role].title}</td>
        <td>${item.label}</td>
        <td>${item.qtyLabel}</td>
        <td>${item.deliveredLumens.toLocaleString("zh-CN")} lm</td>
        <td>${item.contribLux} lx</td>
        <td>${item.efficacy || "—"} lm/W</td>
        <td>${item.cct} · ${item.cri}</td>
        <td>${item.watts || "—"} W</td>
      </tr>`
    )
    .join("");
  const legend = plan.layout.legend
    .map(
      (item) =>
        `<span class="plan-legend-item"><i class="pl-swatch ${MARK_CLASS[item.kind]}"></i>${item.label} ${item.qty}</span>`
    )
    .join("");
  result.hidden = false;
  result.innerHTML = `
    <div class="calc-result-head">
      <span class="mark">亮</span>
      <div>
        <div class="crt-title">这一间怎么亮</div>
        <div class="crt-sub">${plan.areaM2.toFixed(1)} m² · 目标 ${plan.targetLux} lux · 估算 ${plan.estimatedLux} lux</div>
      </div>
    </div>
    <div class="calc-card cc-forest">
      <div class="cc-head">结果</div>
      <div class="cc-grid">
        <div class="result-box"><div class="rb-num">${plan.targetLux}<small> lux</small></div><div class="rb-label">目标照度</div></div>
        <div class="result-box rb-hero"><div class="rb-num">${plan.totalLumens.toLocaleString("zh-CN")}<small> lm</small></div><div class="rb-label">所需流明</div></div>
        <div class="result-box"><div class="rb-num">${plan.deliveredLumens.toLocaleString("zh-CN")}<small> lm</small></div><div class="rb-label">方案通光量</div></div>
        <div class="result-box"><div class="rb-num">${plan.efficacy || "—"}<small> lm/W</small></div><div class="rb-label">光源光效</div></div>
      </div>
    </div>
    <div class="calc-card cc-copper">
      <div class="cc-head">按角色拆开</div>
      <div class="cc-grid">
        ${
          (["ambient", "accent", "mood"] as const)
            .filter((role) => plan.split[role] > 0)
            .map(
              (role) =>
                `<div class="result-box"><div class="rb-num">${pct(plan.split[role], plan.totalLumens)}%</div><div class="rb-label">${LAYER_LABELS[role].title} ${plan.split[role].toLocaleString("zh-CN")} lm</div></div>`
            )
            .join("")
        }
      </div>
    </div>
    <div class="calc-card cc-olive">
      <div class="cc-head">灯具配置</div>
      <table class="cc-table cc-table-wide">
        <tr><th>角色</th><th>灯具</th><th>数量</th><th>通光量</th><th>估算照度</th><th>光效</th><th>色温 / CRI</th><th>功率</th></tr>
        ${pickRows || `<tr><td colspan="8">还没勾照明角色。</td></tr>`}
      </table>
    </div>
    <div class="calc-card cc-olive">
      <div class="cc-head">天花布点</div>
      <div class="cc-layout">
        ${plan.layout.svg}
        <div>
          <div class="plan-legend">${legend}</div>
          <table class="cc-table">
            <tr><th>色温 / CRI</th><td>${plan.cct} · ${plan.cri}</td></tr>
            ${
              plan.layout.rows
                ? `<tr><th>筒灯间距</th><td>${plan.layout.spacingX.toFixed(2)} m × ${plan.layout.spacingY.toFixed(2)} m</td></tr>`
                : ""
            }
            <tr><th>估算功率</th><td>${plan.totalWatts} W</td></tr>
            <tr><th>年电费</th><td>约 ${plan.yearKwh.toFixed(0)} kWh · ${plan.yearCostYuan.toFixed(0)} 元</td></tr>
          </table>
        </div>
      </div>
    </div>
    <div class="calc-card">
      <div class="cc-head">计算依据</div>
      <table class="cc-table">
        <tr><th>公式</th><td>所需流明 = 目标照度 × 面积 ÷ (CU × MF)</td></tr>
        <tr><th>代入</th><td>${plan.targetLux} × ${plan.areaM2.toFixed(1)} ÷ (${plan.cu.toFixed(2)} × ${plan.mf.toFixed(2)}) = ${plan.totalLumens.toLocaleString("zh-CN")} lm</td></tr>
        <tr><th>房间</th><td>${plan.roomLabel} · ${plan.areaM2.toFixed(1)} m² · 室形指数 ${plan.roomIndex.toFixed(2)}</td></tr>
        <tr><th>表面反射</th><td>天花 ${plan.reflectancePct.ceiling}% / 墙 ${plan.reflectancePct.wall}% / 地 ${plan.reflectancePct.floor}%</td></tr>
        <tr><th>CU 利用系数</th><td>${plan.cu.toFixed(2)}<span class="cc-why">灯发出的光，有多少落到人活动的高度。白墙、扁房间会更高。</span></td></tr>
        <tr><th>MF 维护系数</th><td>${plan.mf.toFixed(2)}<span class="cc-why">积灰和灯变老会变暗，所以一开始多留一点。家里 LED 一般取 0.80。</span></td></tr>
        <tr><th>光源光效</th><td>${plan.efficacy} lm/W<span class="cc-why">方案通光量 ÷ 功率。筒灯约 90，家用吸顶约 100，射灯约 90。</span></td></tr>
      </table>
    </div>
    <div class="hero-cta no-print">
      <button type="button" class="btn btn-ghost" id="copyBtn">复制摘要</button>
      <button type="button" class="btn btn-ghost" id="printBtn">打印</button>
      <a class="btn btn-ghost" href="/house.html">加入整屋</a>
      <a class="btn btn-primary" href="/expert.html">问灯师傅</a>
    </div>
  `;
  const summary =
    `目标 ${plan.targetLux} lux · 需要 ${plan.totalLumens} lm · 方案 ${plan.deliveredLumens} lm · 光效 ${plan.efficacy} lm/W · ${plan.totalWatts} W\n` +
    plan.picks.map((item) => `${LAYER_LABELS[item.role].title} ${item.label} ${item.qtyLabel} ${item.deliveredLumens} lm`).join("\n");
  $("copyBtn")?.addEventListener("click", () => {
    void navigator.clipboard.writeText(summary);
    toast("已复制");
  });
  $("printBtn")?.addEventListener("click", () => window.print());
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.hidden = true;
  const picked = readLayerPicker(layerHost);
  const layers = picked.layers;
  if (!layers.length) {
    formError.hidden = false;
    formError.textContent = "至少勾一种照明角色。";
    return;
  }
  try {
    const input: RoomPlanInput = {
      lengthM: Number($<HTMLInputElement>("length").value),
      widthM: Number($<HTMLInputElement>("width").value),
      ceilingM: Number($<HTMLInputElement>("ceiling").value),
      room: roomSel.value as RoomKey,
      standard: $<HTMLSelectElement>("standard").value as RoomPlanInput["standard"],
      level: $<HTMLSelectElement>("level").value as RoomPlanInput["level"],
      ceiling: $<HTMLSelectElement>("ceilColor").value as RoomPlanInput["ceiling"],
      wall: $<HTMLSelectElement>("wall").value as RoomPlanInput["wall"],
      floor: $<HTMLSelectElement>("floor").value as RoomPlanInput["floor"],
      layers,
      roleFixtures: picked.roleFixtures,
      stripMeters: Number($<HTMLInputElement>("stripM").value) || undefined,
      rateYuan: Number($<HTMLInputElement>("rate").value)
    };
    render(planRoom(input), input);
  } catch (err) {
    formError.hidden = false;
    formError.textContent = err instanceof Error ? err.message : "算不出来";
  }
});

form.addEventListener("reset", () => {
  window.setTimeout(() => {
    presetSel.value = "demo-living";
    presetSel.dispatchEvent(new Event("change"));
    result.hidden = true;
    formError.hidden = true;
    refreshLayerPicker(layerHost);
  }, 0);
});
