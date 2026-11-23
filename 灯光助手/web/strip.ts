import { stripPsu } from "@engine/calc/electrical.ts";
import { HOME_PRACTICE } from "@engine/knowledge/home-practice.ts";
import { $, mountChrome } from "./nav.ts";

mountChrome("strip");

$<HTMLFormElement>("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const err = $("err");
  err.hidden = true;
  try {
    const result = stripPsu({
      meters: Number($<HTMLInputElement>("meters").value),
      wattsPerM: Number($<HTMLSelectElement>("wpm").value),
      volts: Number($<HTMLSelectElement>("volts").value) as 12 | 24
    });
    $("result").hidden = false;
    $("result").innerHTML = `<div class="calc-card cc-forest"><div class="cc-grid">
      <div class="result-box"><div class="rb-num">${result.loadW}<small> W</small></div><div class="rb-label">灯带负载</div></div>
      <div class="result-box rb-hero"><div class="rb-num">${result.psuW}<small> W</small></div><div class="rb-label">电源至少</div></div>
      <div class="result-box"><div class="rb-num">${result.amps}<small> A</small></div><div class="rb-label">${result.volts}V 电流</div></div>
    </div>
    <p class="cc-note">${result.feedNote} ${HOME_PRACTICE.noCobStrip} ${HOME_PRACTICE.alwaysHot}</p>
    <p class="cc-note"><a href="/voltage.html">接着算电压降 →</a></p></div>`;
  } catch (ex) {
    err.hidden = false;
    err.textContent = ex instanceof Error ? ex.message : "算不出来";
  }
});
