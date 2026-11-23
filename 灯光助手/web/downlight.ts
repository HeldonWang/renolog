import { planRoom } from "@engine/calc/room-plan.ts";
import { downlightSpacing, layoutGrid, svgCeilingPlan } from "@engine/calc/layout.ts";
import { HOME_PRACTICE } from "@engine/knowledge/home-practice.ts";
import { ROOMS, type RoomKey } from "@engine/knowledge/illuminance.ts";
import { $, mountChrome } from "./nav.ts";

mountChrome("downlight");

const roomSel = $<HTMLSelectElement>("room");
for (const [key, spec] of Object.entries(ROOMS)) {
  const opt = document.createElement("option");
  opt.value = key;
  opt.textContent = spec.label;
  if (key === "living") opt.selected = true;
  roomSel.append(opt);
}

$<HTMLFormElement>("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const err = $("err");
  const result = $("result");
  err.hidden = true;
  try {
    const lengthM = Number($<HTMLInputElement>("length").value);
    const widthM = Number($<HTMLInputElement>("width").value);
    const ceilingM = Number($<HTMLInputElement>("ceiling").value);
    const beamDeg = Number($<HTMLSelectElement>("beam").value);
    const mounting = Math.max(0.5, ceilingM - HOME_PRACTICE.workPlaneM);
    const spacing = downlightSpacing({ mountingM: mounting, beamDeg });
    const grid = layoutGrid({ lengthM, widthM, maxSpacingM: spacing });
    const plan = planRoom({
      lengthM,
      widthM,
      ceilingM,
      room: roomSel.value as RoomKey,
      layers: ["ambient"]
    });
    result.hidden = false;
    result.innerHTML = `
      <div class="calc-card cc-forest">
        <div class="cc-head">布点</div>
        <div class="cc-grid">
          <div class="result-box rb-hero"><div class="rb-num">${grid.count}</div><div class="rb-label">建议只数</div></div>
          <div class="result-box"><div class="rb-num">${spacing.toFixed(2)}<small> m</small></div><div class="rb-label">最大间距</div></div>
          <div class="result-box"><div class="rb-num">${grid.rows}×${grid.cols}</div><div class="rb-label">排 × 列</div></div>
          <div class="result-box"><div class="rb-num">${plan.downlight.cutoutMm}<small> mm</small></div><div class="rb-label">开孔</div></div>
        </div>
      </div>
      <div class="calc-card cc-copper">
        <div class="cc-head">天花</div>
        <div class="cc-layout">
          ${svgCeilingPlan({ lengthM, widthM, rows: grid.rows, cols: grid.cols, count: grid.count })}
          <table class="cc-table">
            <tr><th>规格</th><td>${plan.downlight.label}</td></tr>
            <tr><th>横向间距</th><td>${grid.spacingX.toFixed(2)} m</td></tr>
            <tr><th>纵向间距</th><td>${grid.spacingY.toFixed(2)} m</td></tr>
            <tr><th>离墙</th><td>${grid.wallOffsetX.toFixed(2)} m / ${grid.wallOffsetY.toFixed(2)} m</td></tr>
            <tr><th>这一间大约</th><td>${plan.totalLumens.toLocaleString("zh-CN")} lm</td></tr>
          </table>
        </div>
        <p class="cc-note">${HOME_PRACTICE.alwaysHot} ${HOME_PRACTICE.disclaimer}</p>
      </div>`;
  } catch (ex) {
    err.hidden = false;
    err.textContent = ex instanceof Error ? ex.message : "算不出来";
  }
});
