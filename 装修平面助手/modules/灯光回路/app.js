PlanApp.ready.then(function () {
  const TYPES = PlanTypes.TYPES;
  const COLORS = PlanTypes.GANG_COLORS;
  const toast = PlanSvg.toast;
  const esc = PlanUtil.esc;
  const escAttr = PlanUtil.escAttr;
  const clone = PlanUtil.clone;

  PlanNav.mount("circuits");

  const plan = PlanApp.activePlan();
  const svg = document.getElementById("plan");
  PlanSvg.fillPlanSvg(svg, plan);
  document.getElementById("planMeta").textContent = plan.name + " · 灯光回路";

  let devices = PlanApp.getPoints();
  const rawCircuits = PlanApp.getCircuits();
  let circuits = ensureCircuits(rawCircuits);
  if (JSON.stringify(rawCircuits) !== JSON.stringify(circuits)) PlanApp.setCircuits(circuits);
  let history = [];
  let ui = { mode: "view", selectedSwitch: null, selectedGang: 1, previewGang: null };

  function byId(id) {
    return devices.find(function (d) { return d.id === id; });
  }
  function switches() {
    return devices.filter(PlanTypes.isSwitchLike);
  }
  function lights() {
    return devices.filter(PlanTypes.isLight);
  }
  function circuitOf(switchId) {
    return circuits.find(function (c) { return c.switchId === switchId; });
  }
  function gangCount(d) {
    if (PlanTypes.switchGangCount) return Math.max(1, PlanTypes.switchGangCount(d) || 1);
    if (d && d.gangs != null && d.gangs !== "") return Math.max(1, Number(d.gangs) || 1);
    const t = TYPES[d.type] || {};
    return t.gangs || 1;
  }
  function ensureCircuits(list) {
    const ids = {};
    devices.forEach(function (d) { if (d && d.id) ids[d.id] = 1; });
    const out = clone(list).filter(function (c) { return c && ids[c.switchId]; });
    out.forEach(function (c) {
      c.gangs.forEach(function (g) {
        g.lightIds = (g.lightIds || []).filter(function (id) { return ids[id]; });
      });
    });
    const have = {};
    out.forEach(function (c) { have[c.switchId] = c; });
    switches().forEach(function (sw) {
      const n = gangCount(sw);
      if (!have[sw.id]) {
        const gangs = [];
        for (let i = 1; i <= n; i++) gangs.push({ key: i, label: "第" + i + "键", lightIds: [], mode: "switched" });
        out.push({ id: "ckt-" + sw.id, switchId: sw.id, gangs: gangs });
        return;
      }
      const ckt = have[sw.id];
      while (ckt.gangs.length < n) {
        const i = ckt.gangs.length + 1;
        ckt.gangs.push({ key: i, label: "第" + i + "键", lightIds: [], mode: "switched" });
      }
      if (ckt.gangs.length > n) ckt.gangs = ckt.gangs.slice(0, n);
    });
    return out;
  }
  function pushHist() {
    history.push({ circuits: clone(circuits), devices: clone(devices) });
    if (history.length > 40) history.shift();
  }
  function save() {
    const ok = PlanApp.setCircuits(circuits);
    document.getElementById("status").textContent = ok ? "已保存回路" : "保存失败";
  }

  function assignedLightIds() {
    const set = {};
    circuits.forEach(function (c) {
      c.gangs.forEach(function (g) {
        g.lightIds.forEach(function (id) { set[id] = 1; });
      });
    });
    return set;
  }

  function lightLit(id) {
    if (ui.mode !== "preview") {
      if (!ui.selectedSwitch) return false;
      const c = circuitOf(ui.selectedSwitch);
      if (!c) return false;
      if (ui.previewGang) {
        const g = c.gangs.find(function (x) { return x.key === ui.previewGang; });
        return !!(g && g.lightIds.indexOf(id) >= 0);
      }
      return c.gangs.some(function (g) { return g.lightIds.indexOf(id) >= 0; });
    }
    if (!ui.selectedSwitch || !ui.previewGang) return false;
    const c = circuitOf(ui.selectedSwitch);
    const g = c && c.gangs.find(function (x) { return x.key === ui.previewGang; });
    return !!(g && g.lightIds.indexOf(id) >= 0);
  }

  function drawWires() {
    const g = document.getElementById("wires");
    g.innerHTML = "";
    const showAll = !ui.selectedSwitch;
    circuits.forEach(function (ckt) {
      if (!showAll && ckt.switchId !== ui.selectedSwitch) return;
      const sw = byId(ckt.switchId);
      if (!sw) return;
      ckt.gangs.forEach(function (gang, gi) {
        const color = COLORS[(gang.key - 1) % COLORS.length];
        const dim = ui.selectedSwitch && ui.previewGang && ui.previewGang !== gang.key;
        gang.lightIds.forEach(function (lid, li) {
          const lamp = byId(lid);
          if (!lamp) return;
          const offset = (gi - 1) * 18 + (li % 3) * 6;
          const path = PlanSvg.el("path", {
            d: PlanSvg.orthoPath(sw.x, sw.y, lamp.x, lamp.y, offset),
            fill: "none",
            stroke: color,
            "stroke-width": dim ? "1.2" : "2.4",
            opacity: dim ? "0.22" : (showAll ? "0.55" : "0.95"),
            "stroke-linejoin": "round",
            "stroke-linecap": "round",
            "stroke-dasharray": gang.mode === "wireless" ? "7 5" : "none",
            class: "wire"
          });
          g.appendChild(path);
        });
      });
    });
  }

  function renderDots() {
    const rootEl = document.getElementById("dots");
    rootEl.innerHTML = "";
    switches().forEach(function (d) {
      PlanSvg.renderDevice(rootEl, d, { selected: ui.selectedSwitch === d.id, w: plan.w });
    });
    lights().forEach(function (d) {
      PlanSvg.renderDevice(rootEl, d, { selected: false, lit: lightLit(d.id), w: plan.w });
    });
  }

  function renderLegend() {
    document.getElementById("legend").innerHTML =
      "<h2>图例</h2>" +
      '<p class="legend-note">实线过开关　虚线常通电无线</p>' +
      COLORS.map(function (c, i) {
        return '<div class="row"><span class="sw" style="background:' + c + '"></span>第 ' + (i + 1) + " 键</div>";
      }).join("") +
      '<p class="legend-note">点亮预览：先点开关，再点右边的键，对应的灯会发亮。</p>';
  }

  function renderDetail() {
    const box = document.getElementById("detail");
    const sw = ui.selectedSwitch && byId(ui.selectedSwitch);
    if (!sw) {
      const loose = lights().filter(function (d) { return !assignedLightIds()[d.id]; });
      box.innerHTML = "<h2>点一个开关</h2><p>图上共 " + switches().length + " 个开关/屏，" + lights().length + " 盏灯。" +
        (loose.length ? ("还有 <strong>" + loose.length + " 盏</strong>没接到任何键：" + loose.map(function (d) { return d.tag || TYPES[d.type].label; }).join("、") + "。") : "灯都已接到键上。") + "</p>";
      return;
    }
    const t = TYPES[sw.type];
    let ckt = circuitOf(sw.id);
    if (!ckt) {
      circuits = ensureCircuits(circuits);
      ckt = circuitOf(sw.id);
    }
    if (!ckt) {
      box.innerHTML = "<h2>" + esc(sw.tag || t.label) + "</h2><p>这个开关还没有回路，刷新页面后再试。</p>";
      return;
    }
    const gangHtml = ckt.gangs.map(function (g) {
      const color = COLORS[(g.key - 1) % COLORS.length];
      const names = g.lightIds.map(function (id) {
        const d = byId(id);
        return d ? (d.tag || TYPES[d.type].label) : id;
      });
      const active = ui.selectedGang === g.key ? " active" : "";
      return '<button type="button" class="gang-btn' + active + '" data-key="' + g.key + '" style="margin:4px 4px 4px 0">' +
        '<span class="sw" style="background:' + color + ';display:inline-block;vertical-align:middle;margin-right:6px"></span>' +
        "第" + g.key + "键 · " + esc(g.label) + (g.mode === "wireless" ? " · 无线" : " · 通断") +
        "</button>" +
        "<p style='margin:0 0 10px;font-size:12px'>" + (names.length ? names.join("、") : "还没接灯") + "</p>";
    }).join("");

    const g = ckt.gangs.find(function (x) { return x.key === ui.selectedGang; }) || ckt.gangs[0];
    const nNow = gangCount(sw);
    const gangPick = PlanTypes.isPhysicalSwitch(sw)
      ? '<label class="field"><span>几开</span><div class="palette" id="fGangs">' +
        [[1, "单开"], [2, "双开"], [3, "三开"], [4, "四开"]].map(function (o) {
          return '<button type="button" data-n="' + o[0] + '"' + (nNow === o[0] ? ' class="active"' : "") + ">" + o[1] + "</button>";
        }).join("") +
        "</div></label>"
      : "";
    box.innerHTML =
      "<h2>" + esc(sw.tag || t.label) + "</h2>" +
      "<p>" + esc(t.label) + (ui.mode === "edit" ? " · 正在改接线：点图上的灯，挂到当前键或摘掉。" : "") + "</p>" +
      gangPick +
      gangHtml +
      '<label class="field"><span>当前键写什么（给电工看）</span><input id="gLabel" value="' + escAttr(g.label) + '" /></label>' +
      '<label class="field"><span>这一键怎么走线</span><select id="gMode">' +
        '<option value="switched"' + (g.mode === "switched" ? " selected" : "") + ">过开关通断（实线）</option>" +
        '<option value="wireless"' + (g.mode === "wireless" ? " selected" : "") + ">常通电，按键无线（虚线）</option>" +
      "</select></label>" +
      '<div class="actions"><button type="button" id="btnSaveGang">记下这一键</button></div>';

    box.querySelectorAll(".gang-btn").forEach(function (b) {
      b.onclick = function () {
        ui.selectedGang = Number(b.dataset.key);
        ui.previewGang = ui.mode === "preview" ? ui.selectedGang : ui.selectedGang;
        paint();
      };
    });
    const gangBox = box.querySelector("#fGangs");
    if (gangBox) {
      gangBox.querySelectorAll("button").forEach(function (b) {
        b.onclick = function () {
          const n = Number(b.getAttribute("data-n"));
          pushHist();
          PlanTypes.applySwitchGangs(sw, n);
          PlanApp.setPoints(devices);
          devices = PlanApp.getPoints();
          circuits = ensureCircuits(PlanApp.getCircuits());
          PlanApp.setCircuits(circuits);
          if (ui.selectedGang > n) ui.selectedGang = n;
          paint();
          toast("已改成" + (PlanTypes.GANG_WORD[n] || (n + "开")));
        };
      });
    }
    const gLabel = box.querySelector("#gLabel");
    const gMode = box.querySelector("#gMode");
    if (gLabel) {
      gLabel.addEventListener("change", function () {
        pushHist();
        g.label = gLabel.value.trim() || g.label;
        save();
        paint();
      });
    }
    if (gMode) {
      gMode.addEventListener("change", function () {
        pushHist();
        g.mode = gMode.value;
        save();
        paint();
      });
    }
    box.querySelector("#btnSaveGang").onclick = function () {
      pushHist();
      g.label = box.querySelector("#gLabel").value.trim() || g.label;
      g.mode = box.querySelector("#gMode").value;
      save(); paint(); toast("这一键已记下");
    };
  }

  function paint() {
    document.getElementById("btnView").classList.toggle("active", ui.mode === "view");
    document.getElementById("btnEdit").classList.toggle("active", ui.mode === "edit");
    document.getElementById("btnPreview").classList.toggle("active", ui.mode === "preview");
    document.getElementById("planCard").classList.toggle("placing", ui.mode === "edit");
    document.getElementById("hint").innerHTML = ui.mode === "edit"
      ? (ui.selectedSwitch ? "已选开关。再点灯：挂到 <strong>第" + ui.selectedGang + "键</strong>，或从这一键摘掉。Esc 取消。" : "先点一个开关，再点灯接线。")
      : ui.mode === "preview"
        ? "点开关，再点右边的键，看哪些灯会亮。"
        : "点开关看接线。全部开关的线会淡淡画上，选中后只强调这一路。";
    drawWires();
    renderDots();
    renderLegend();
    renderDetail();
  }

  function toggleLightOnGang(lightId) {
    const ckt = circuitOf(ui.selectedSwitch);
    if (!ckt) return;
    const g = ckt.gangs.find(function (x) { return x.key === ui.selectedGang; });
    if (!g) return;
    pushHist();
    const i = g.lightIds.indexOf(lightId);
    if (i >= 0) g.lightIds.splice(i, 1);
    else {
      ckt.gangs.forEach(function (other) {
        other.lightIds = other.lightIds.filter(function (id) { return !(id === lightId && other !== g); });
      });
      g.lightIds.push(lightId);
    }
    save();
    paint();
    toast(i >= 0 ? "已从这一键摘掉" : "已接到第" + g.key + "键");
  }

  svg.addEventListener("pointerdown", function (evt) {
    const g = evt.target.closest && evt.target.closest(".dot");
    if (!g) {
      if (ui.mode !== "edit") { ui.selectedSwitch = null; paint(); }
      return;
    }
    const d = byId(g.dataset.id);
    if (!d) return;
    if (PlanTypes.isSwitchLike(d)) {
      ui.selectedSwitch = d.id;
      ui.selectedGang = 1;
      ui.previewGang = ui.mode === "preview" ? 1 : 1;
      paint();
      evt.preventDefault();
      return;
    }
    if (PlanTypes.isLight(d) && ui.mode === "edit" && ui.selectedSwitch) {
      toggleLightOnGang(d.id);
      evt.preventDefault();
    }
  });

  document.getElementById("btnView").onclick = function () { ui.mode = "view"; ui.previewGang = null; paint(); };
  document.getElementById("btnEdit").onclick = function () { ui.mode = "edit"; paint(); };
  document.getElementById("btnPreview").onclick = function () { ui.mode = "preview"; ui.previewGang = ui.selectedGang; paint(); };
  document.getElementById("btnUndo").onclick = function () {
    if (!history.length) { toast("没有可撤销的"); return; }
    const snap = history.pop();
    if (snap && snap.circuits) {
      devices = snap.devices || devices;
      PlanApp.setPoints(devices);
      devices = PlanApp.getPoints();
      circuits = snap.circuits;
      PlanApp.setCircuits(circuits);
      circuits = ensureCircuits(PlanApp.getCircuits());
    } else {
      circuits = snap;
      save();
    }
    paint(); toast("已撤销");
  };
  document.getElementById("btnPrint").onclick = function () { window.print(); };
  document.getElementById("btnReset").onclick = function () {
    if (!confirm("恢复成这张图纸的默认回路？你改过的接线会回到原样。")) return;
    pushHist();
    circuits = ensureCircuits(PlanFactory.circuitsFor(plan.id));
    save(); paint(); toast("已恢复默认回路");
  };
  document.addEventListener("keydown", function (evt) {
    if (evt.key === "Escape") {
      if (PlanUtil.isField(document.activeElement)) {
        document.activeElement.blur();
        return;
      }
      ui.selectedSwitch = null; ui.mode = "view"; paint();
    }
    if ((evt.metaKey || evt.ctrlKey) && (evt.key === "z" || evt.key === "Z")) {
      if (PlanUtil.isField(document.activeElement)) return;
      evt.preventDefault();
      document.getElementById("btnUndo").click();
    }
  });

  paint();
});
