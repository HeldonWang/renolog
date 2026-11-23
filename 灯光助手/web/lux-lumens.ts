import { lumensFromLux, luxFromLumens } from "@engine/calc/convert.ts";
import { $, mountChrome } from "./nav.ts";

mountChrome("luxLm");

let last: "lux" | "lm" = "lux";
$("lux").addEventListener("input", () => {
  last = "lux";
});
$("lumens").addEventListener("input", () => {
  last = "lm";
});
$("swap").addEventListener("click", () => {
  last = last === "lux" ? "lm" : "lux";
  $<HTMLFormElement>("form").requestSubmit();
});

$<HTMLFormElement>("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const err = $("err");
  err.hidden = true;
  try {
    const areaM2 = Number($<HTMLInputElement>("area").value);
    const cu = Number($<HTMLInputElement>("cu").value);
    const mf = Number($<HTMLInputElement>("mf").value);
    const luxEl = $<HTMLInputElement>("lux");
    const lmEl = $<HTMLInputElement>("lumens");
    if (last === "lux") lmEl.value = String(lumensFromLux({ lux: Number(luxEl.value), areaM2, cu, mf }));
    else luxEl.value = String(luxFromLumens({ lumens: Number(lmEl.value), areaM2, cu, mf }));
    $("result").hidden = false;
    $("result").innerHTML = `<div class="calc-card cc-forest"><div class="cc-grid">
      <div class="result-box"><div class="rb-num">${luxEl.value}<small> lux</small></div><div class="rb-label">地面照度</div></div>
      <div class="result-box rb-hero"><div class="rb-num">${Number(lmEl.value).toLocaleString("zh-CN")}<small> lm</small></div><div class="rb-label">所需流明</div></div>
      <div class="result-box"><div class="rb-num">${areaM2}<small> m²</small></div><div class="rb-label">面积</div></div>
    </div><p class="cc-note">公式：Φ = E × A / (CU × MF)。白墙、扁房间 CU 更高；积灰 MF 更低。</p></div>`;
  } catch (ex) {
    err.hidden = false;
    err.textContent = ex instanceof Error ? ex.message : "换算失败";
  }
});
