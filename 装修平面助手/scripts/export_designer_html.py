#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Export a read-only, single-file HTML for sharing the current 点位图 with the designer."""

from __future__ import annotations

import base64
import json
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHARE = ROOT.parent / "装修计划及过程"
OUT = SHARE / "点位图分享版.html"
DB = ROOT / "data" / "plan-db.json"
IMG = ROOT / "assets" / "floorplan_plan.png"


def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def extra_css() -> str:
    return """
.app-chrome, .storage-warn, #memoryDrawer { display: none !important; }
.page-top { grid-template-columns: 1fr; }
.page-top-right { display: none; }
.wrap { align-items: stretch; }
.wrap > aside {
  display: flex; flex-direction: column; gap: 12px;
  min-height: 0;
}
.plan-card {
  display: flex; flex-direction: column;
  min-height: 0; height: 100%;
}
.plan-scroll {
  flex: 1;
  overflow: hidden;
  display: flex;
  min-height: 0;
  border-radius: 12px;
}
.plan-stage {
  position: relative;
  flex: 1;
  width: 100%;
  min-height: 520px;
}
.plan-bg,
svg.plan {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.plan-bg {
  object-fit: contain;
  pointer-events: none;
  user-select: none;
}
svg.plan {
  touch-action: manipulation;
  background: transparent;
}
html, body { font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }
h1 { font-family: "Songti SC", "STSong", serif; }
.readonly {
  font: 400 13px/1.55 "Noto Sans SC", "PingFang SC", sans-serif;
  color: var(--ink);
  background: #fff8ee;
  border-radius: 10px;
  padding: 8px 10px;
  box-shadow: inset 0 0 0 1px #eadfcf;
  white-space: pre-wrap;
  word-break: break-word;
}
.inv-sheet tbody tr { cursor: pointer; }
@media (max-width: 980px) {
  .wrap { align-items: start; }
  .plan-card { height: auto; }
  .plan-scroll { overflow: visible; }
  .plan-stage { min-height: 70vw; height: 70vw; }
}
@media (max-width: 720px) {
  header, .toolbar, .filters, .hint { padding-left: 16px; padding-right: 16px; }
  .page-top, .wrap, .inventory { padding-left: 16px; padding-right: 16px; }
  .inv-sheet { min-width: 560px; }
  h1 { font-size: 26px; }
}
"""


def build() -> None:
    data = json.loads(DB.read_text(encoding="utf-8"))
    plan = data["plans"][0]
    devices = data["pointsByPlan"][plan["id"]]
    image_b64 = base64.b64encode(IMG.read_bytes()).decode("ascii")
    snapshot = {
        "exportedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "plan": {
            "id": plan["id"],
            "name": plan["name"],
            "image": "embedded",
            "w": plan["w"],
            "h": plan["h"],
            "opacity": plan.get("opacity", 1),
            "compassXY": plan.get("compassXY"),
            "compass": plan.get("compass"),
        },
        "devices": devices,
    }
    snap_json = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    image_data_url = "data:image/png;base64," + image_b64

    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="format-detection" content="telephone=no" />
  <title>西北旺 902 · 点位图</title>
  <style>
{read("shared/theme.css")}
{extra_css()}
  </style>
</head>
<body>
  <div class="grain"></div>
  <div class="page-top">
    <div class="page-top-left">
      <header>
        <div>
          <div class="meta">西北旺 HJ-18 · 902</div>
          <h1>轻智能 <em>点位分布</em></h1>
        </div>
        <div class="meta" id="status"></div>
      </header>
      <p class="lead" style="margin:8px 0 0;padding:0">导出：{snapshot["exportedAt"]}。点图标看说明。请用 Safari 或 Chrome 打开；微信 / QQ 里直接点开，户型图会是空的。</p>
      <noscript><p class="lead">这个文件需要浏览器打开。请用 Safari 或 Chrome，不要在微信里点开。</p></noscript>
      <div class="filters" id="filters"></div>
      <p class="hint" id="hint">点图标看说明。</p>
    </div>
  </div>

  <div class="wrap">
    <div class="plan-card" id="planCard">
      <div class="plan-scroll">
        <div class="plan-stage">
          <img class="plan-bg" id="planBg" alt="户型图" src="{image_data_url}" />
          <svg id="plan" class="plan" viewBox="0 0 {plan["w"]} {plan["h"]}" xmlns="http://www.w3.org/1999/svg" preserveAspectRatio="xMidYMid meet" aria-label="户型点位图"></svg>
        </div>
      </div>
    </div>
    <aside>
      <div class="card" id="legend"></div>
      <div class="card detail" id="detail">
        <h2>点位详情</h2>
        <p>点左边户型上的图标，看位置和说明。</p>
      </div>
    </aside>
  </div>

  <section class="inventory" id="inventory">
    <div class="card">
      <div class="inventory-head">
        <div>
          <h2>房间清单</h2>
          <p class="legend-note">点一行也能选中图上的点。</p>
        </div>
        <div class="actions" style="margin:0">
          <button type="button" id="btnCopyMd" class="ghost">复制 Markdown</button>
        </div>
      </div>
      <div id="roomList"></div>
    </div>
  </section>
  <div class="toast" id="toast"></div>

  <script>
window.DESIGNER_SNAPSHOT = {snap_json};
window.PLAN_ROOT = "";
window.PlanApp = {{
  assetUrl: function () {{ return ""; }},
  activePlan: function () {{ return window.DESIGNER_SNAPSHOT.plan; }},
  getPoints: function () {{ return window.DESIGNER_SNAPSHOT.devices; }}
}};
  </script>
  <script>
{read("shared/util.js")}
  </script>
  <script>
{read("shared/types.js")}
  </script>
  <script>
{read("shared/factory-902.js")}
  </script>
  <script>
{read("shared/svg.js")}
  </script>
  <script>
{read("scripts/designer-viewer.js")}
  </script>
</body>
</html>
"""
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    print("wrote", OUT, "bytes", OUT.stat().st_size)


if __name__ == "__main__":
    build()
