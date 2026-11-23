import { voltageDrop } from "@engine/calc/electrical.ts";
import { $, mountChrome } from "./nav.ts";

mountChrome("voltage");

$<HTMLFormElement>("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const err = $("err");
  err.hidden = true;
  try {
    const result = voltageDrop({
      watts: Number($<HTMLInputElement>("watts").value),
      volts: Number($<HTMLSelectElement>("volts").value) as 12 | 24,
      lengthM: Number($<HTMLInputElement>("length").value),
      sectionMm2: Number($<HTMLSelectElement>("section").value)
    });
    $("result").hidden = false;
    $("result").innerHTML = `<div class="calc-card ${result.ok ? "cc-forest" : "cc-copper"}"><div class="cc-grid">
      <div class="result-box rb-hero"><div class="rb-num">${result.dropPct}<small> %</small></div><div class="rb-label">压降</div></div>
      <div class="result-box"><div class="rb-num">${result.dropV}<small> V</small></div><div class="rb-label">掉了多少伏</div></div>
      <div class="result-box"><div class="rb-num">${result.amps}<small> A</small></div><div class="rb-label">电流</div></div>
      <div class="result-box"><span class="${result.ok ? "badge-ok" : "badge-warn"}">${result.ok ? "≤3% 合格" : result.warn ? "3–5% 能用" : "超过 5%"}</span><div class="rb-label">IEC 铜线往返</div></div>
    </div><p class="cc-note">${result.note}</p></div>`;
  } catch (ex) {
    err.hidden = false;
    err.textContent = ex instanceof Error ? ex.message : "算不出来";
  }
});
