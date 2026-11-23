import { circuitLoad } from "@engine/calc/electrical.ts";
import { $, mountChrome } from "./nav.ts";

mountChrome("circuit");

$<HTMLFormElement>("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const err = $("err");
  err.hidden = true;
  try {
    const result = circuitLoad({
      watts: Number($<HTMLInputElement>("watts").value),
      breakerA: Number($<HTMLSelectElement>("breaker").value)
    });
    $("result").hidden = false;
    $("result").innerHTML = `<div class="calc-card ${result.ok ? "cc-forest" : "cc-copper"}"><div class="cc-grid">
      <div class="result-box"><div class="rb-num">${result.amps}<small> A</small></div><div class="rb-label">实际电流</div></div>
      <div class="result-box rb-hero"><div class="rb-num">${result.maxW}<small> W</small></div><div class="rb-label">80% 上限</div></div>
      <div class="result-box"><div class="rb-num">${result.loadPct}<small> %</small></div><div class="rb-label">占用</div></div>
      <div class="result-box"><span class="${result.ok ? "badge-ok" : "badge-warn"}">${result.ok ? "还没满" : "超了"}</span><div class="rb-label">判断</div></div>
    </div><p class="cc-note">${result.note}</p></div>`;
  } catch (ex) {
    err.hidden = false;
    err.textContent = ex instanceof Error ? ex.message : "算不出来";
  }
});
