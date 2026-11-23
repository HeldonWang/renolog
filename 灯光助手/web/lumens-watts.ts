import { EFFICACY_PRESETS, lumensFromWatts, wattsFromLumens } from "@engine/calc/convert.ts";
import { $, mountChrome } from "./nav.ts";

mountChrome("lmW");

const preset = $<HTMLSelectElement>("preset");
for (const item of EFFICACY_PRESETS) {
  const opt = document.createElement("option");
  opt.value = String(item.lmPerW);
  opt.textContent = `${item.label} · ${item.lmPerW} lm/W`;
  preset.append(opt);
}

preset.addEventListener("change", () => {
  $<HTMLInputElement>("lmPerW").value = preset.value;
});

let last: "lm" | "w" = "lm";
$("lumens").addEventListener("input", () => {
  last = "lm";
});
$("watts").addEventListener("input", () => {
  last = "w";
});
$("swap").addEventListener("click", () => {
  last = last === "lm" ? "w" : "lm";
  $<HTMLFormElement>("form").requestSubmit();
});

$<HTMLFormElement>("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const err = $("err");
  err.hidden = true;
  try {
    const lmPerW = Number($<HTMLInputElement>("lmPerW").value);
    const lumensEl = $<HTMLInputElement>("lumens");
    const wattsEl = $<HTMLInputElement>("watts");
    if (last === "lm") wattsEl.value = String(wattsFromLumens(Number(lumensEl.value), lmPerW));
    else lumensEl.value = String(lumensFromWatts(Number(wattsEl.value), lmPerW));
    $("hint").textContent = `${lumensEl.value} lm  ≈  ${wattsEl.value} W  @ ${lmPerW} lm/W`;
    $("result").hidden = false;
    $("result").innerHTML = `<div class="calc-card cc-forest"><div class="cc-grid">
      <div class="result-box rb-hero"><div class="rb-num">${Number(lumensEl.value).toLocaleString("zh-CN")}<small> lm</small></div><div class="rb-label">流明</div></div>
      <div class="result-box"><div class="rb-num">${wattsEl.value}<small> W</small></div><div class="rb-label">瓦数</div></div>
    </div><p class="cc-note">老式 60W 白炽灯大约 800 lm。买灯看流明，电费看瓦数。</p></div>`;
  } catch (ex) {
    err.hidden = false;
    err.textContent = ex instanceof Error ? ex.message : "换算失败";
  }
});
