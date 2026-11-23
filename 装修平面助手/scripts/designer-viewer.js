(function () {
  const TYPES = PlanTypes.TYPES;
  const FILTERS = PlanTypes.FILTERS;
  const F = PlanFactory;
  const esc = PlanUtil.esc;
  const escAttr = PlanUtil.escAttr;

  const plan = PlanApp.activePlan();
  const svgEl = document.getElementById("plan");
  PlanSvg.fillPlanSvg(svgEl, plan);
  svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const svgFloor = svgEl.querySelector("image");
  if (svgFloor) svgFloor.remove();

  const state = {
    devices: PlanApp.getPoints(),
    filter: "all",
    selected: null
  };

  function visible(d) {
    const g = (TYPES[d.type] || TYPES.reserve).group;
    if (state.filter === "all") return true;
    if (state.filter === "switch") return PlanTypes.isPhysicalSwitch(d);
    if (state.filter === "smart") return g === "smart" && d.intel !== false;
    if (state.filter === "light") return g === "light";
    if (state.filter === "reserve") return g === "reserve";
    if (state.filter === "dumb") return d.intel === false;
    return d.type === state.filter;
  }

  function deviceSpec(d) {
    const t = TYPES[d.type] || TYPES.reserve;
    let spec = d.spec || t.spec || "";
    if (d.type === "strip" && !spec) spec = F.stripSpec(d);
    if (d.type === "linear" && !spec) spec = F.linearSpec(d);
    return spec;
  }

  function kindHint(d, t) {
    const intelWord = d.intel === false ? "非智能" : "智能";
    if (PlanTypes.isPhysicalSwitch(d)) return "开关 · " + intelWord;
    if (t.group === "light") return "灯光 · " + intelWord;
    if (t.group === "reserve") return "预留 · " + intelWord;
    return "设备 · " + intelWord;
  }

  function renderDots() {
    const rootEl = document.getElementById("dots");
    rootEl.innerHTML = "";
    state.devices.forEach(function (d) {
      if (!visible(d)) return;
      PlanSvg.renderDevice(rootEl, d, { selected: state.selected === d.id, w: plan.w, editHandles: false });
    });
  }

  function legendIcon(t) {
    if (t.icon === "strip") {
      return '<span class="sw svg"><svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" fill="none" stroke="' + t.fill + '" stroke-width="1.8" stroke-dasharray="3 2"/></svg></span>';
    }
    if (t.icon === "line") {
      return '<span class="sw svg"><svg width="18" height="10" viewBox="0 0 18 10"><line x1="1" y1="5" x2="17" y2="5" stroke="' + t.fill + '" stroke-width="2.4" stroke-dasharray="4 3" stroke-linecap="round"/></svg></span>';
    }
    if (t.icon === "bulb") {
      const fill = t.fill;
      return '<span class="sw svg"><svg width="16" height="18" viewBox="-12 -17 24 30"><path d="M0,-11 C-6.2,-11 -7,-3.2 -3.1,1.8 L-2.4,5.2 h4.8 L3.1,1.8 C7,-3.2 6.2,-11 0,-11Z" fill="' + (t.dash ? "none" : fill) + '" stroke="' + fill + '" stroke-width="' + (t.dash ? 1.8 : 0.8) + '"' + (t.dash ? ' stroke-dasharray="2 2"' : "") + '/><rect x="-2.1" y="5.1" width="4.2" height="2.8" rx="0.5" fill="' + fill + '"/><path d="M-8.5,-6 L-6.2,-4.5 M8.5,-6 L6.2,-4.5 M0,-15.2 L0,-13" fill="none" stroke="' + fill + '" stroke-width="1.4" stroke-linecap="round"/></svg></span>';
    }
    if (t.dash) return '<span class="sw" style="background:transparent;border:2px dashed ' + t.fill + '"></span>';
    return '<span class="sw" style="background:' + t.fill + '"></span>';
  }

  function renderLegend() {
    const counts = {};
    state.devices.forEach(function (d) {
      const t = TYPES[d.type];
      if (!t || !visible(d)) return;
      counts[t.legend] = (counts[t.legend] || 0) + (PlanTypes.qtyOf ? PlanTypes.qtyOf(d) : 1);
    });
    const order = [];
    const seen = {};
    Object.keys(TYPES).forEach(function (k) {
      const lab = TYPES[k].legend;
      if (seen[lab]) return;
      seen[lab] = 1;
      order.push([lab, TYPES[k], counts[lab] || 0]);
    });
    const groups = [
      { id: "switch", title: "开关", test: function (t) { return t.group === "switch"; } },
      { id: "smart", title: "智能设备", test: function (t) { return t.group === "smart"; } },
      { id: "light", title: "灯光", test: function (t) { return t.group === "light"; } },
      { id: "reserve", title: "水电预留", test: function (t) { return t.group === "reserve"; } }
    ];
    const chunks = groups.map(function (g) {
      const rows = order.filter(function (x) { return x[2] > 0 && g.test(x[1]); });
      if (!rows.length) return "";
      return '<div class="legend-group clickable" data-filter="' + g.id + '"><h3>' + g.title + (state.filter === g.id ? "（正在只看这些）" : " · 点这里只看") + "</h3>" +
        rows.map(function (row) { return '<div class="row">' + legendIcon(row[1]) + row[0] + '<span class="cnt">' + row[2] + "</span></div>"; }).join("") +
        "</div>";
    }).join("");
    document.getElementById("legend").innerHTML = "<h2>图例</h2><p class=\"legend-note\">实心圆 = 智能　空心虚线 = 非智能　灯形 = 灯光　虚线方框 = 灯带　I–IV = 几开</p>" + chunks;
    document.querySelectorAll("#legend .legend-group.clickable").forEach(function (node) {
      node.querySelector("h3").onclick = function () {
        const id = node.dataset.filter;
        state.filter = state.filter === id ? "all" : id;
        paint();
      };
    });
  }

  function readonly(label, val) {
    return '<div class="field"><span>' + label + "</span><div class=\"readonly\">" + (val ? esc(val) : "—") + "</div></div>";
  }

  function renderDetail() {
    const box = document.getElementById("detail");
    const d = state.devices.find(function (x) { return x.id === state.selected; });
    if (!d) {
      box.innerHTML = "<h2>点位详情</h2><p>点左边户型上的图标，看位置和说明。</p>";
      return;
    }
    const t = TYPES[d.type] || TYPES.reserve;
    let extra = "";
    if (d.type === "strip") {
      extra = "<p class=\"legend-note\">灯槽一圈大约 " + F.pxToM(2 * ((d.len || 160) + (d.hei || 160))) + " 米（按户型比例估，现场以灯槽为准）</p>";
    } else if (d.type === "linear") {
      extra = "<p class=\"legend-note\">图上大约 " + F.pxToM(d.len || 180) + " 米（按户型比例估，现场为准）</p>";
    }
    let gang = "";
    if (PlanTypes.isPhysicalSwitch(d)) {
      gang = readonly("几开", PlanTypes.GANG_WORD[PlanTypes.switchGangCount(d)] || "");
    } else if (d.type === "panel") {
      const n = PlanTypes.switchGangCount(d);
      gang = readonly("接线键数", n ? (n + " 键") : "不接灯");
    }
    box.innerHTML =
      "<h2>点位详情</h2>" +
      '<p style="margin:0 0 8px">' + esc(kindHint(d, t)) + "</p>" +
      readonly("短名", d.tag || "") +
      readonly("智能 / 非智能", d.intel === false ? "非智能" : "智能") +
      gang +
      readonly("类型", t.label || d.type) +
      readonly("规格", deviceSpec(d)) +
      readonly("数量", String(d.qty || 1)) +
      readonly("房间", d.room || "未分房间") +
      extra +
      readonly("说明（给施工看）", d.where || "");
  }

  function renderInventory() {
    const box = document.getElementById("roomList");
    if (!box) return;
    const names = (F.ROOMS || []).concat(["未分房间"]);
    const groups = {};
    names.forEach(function (n) { groups[n] = []; });
    state.devices.forEach(function (d) {
      const room = d.room && names.indexOf(d.room) >= 0 ? d.room : "未分房间";
      groups[room].push(d);
    });
    const body = [];
    names.forEach(function (room) {
      const rows = groups[room];
      if (!rows.length) return;
      const n = rows.reduce(function (s, d) { return s + (Number(d.qty) || 1); }, 0);
      rows.forEach(function (d, i) {
        const t = TYPES[d.type] || TYPES.reserve;
        body.push(
          '<tr class="' + (state.selected === d.id ? "selected" : "") + '" data-id="' + d.id + '">' +
            (i === 0
              ? '<th class="room-cell" scope="rowgroup" rowspan="' + rows.length + '">' +
                  esc(room) + '<span class="inv-n">' + n + " 件</span></th>"
              : "") +
            '<td class="type-cell">' + esc(F.deviceLabel ? F.deviceLabel(d, TYPES) : t.label) + "</td>" +
            '<td class="qty-cell">' + (d.qty || 1) + "</td>" +
            "<td>" + esc(deviceSpec(d)) + "</td>" +
            "<td>" + esc(d.where || "") + "</td>" +
          "</tr>"
        );
      });
    });
    const sum = {};
    const rank = {};
    state.devices.forEach(function (d) {
      const kind = PlanTypes.sumKind(d);
      const q = PlanTypes.qtyOf(d);
      sum[kind] = (sum[kind] || 0) + q;
      if (rank[kind] == null) rank[kind] = PlanTypes.kindRank(d);
    });
    const sumRows = Object.keys(sum).sort(function (a, b) {
      if (rank[a] !== rank[b]) return rank[a] - rank[b];
      return a.localeCompare(b, "zh");
    }).map(function (k) {
      return "<tr><td>" + esc(k) + "</td><td class=\"qty-cell\">" + sum[k] + "</td></tr>";
    }).join("");
    const tally = PlanTypes.tallyPoints(state.devices);
    box.innerHTML =
      '<div class="inv-scroll">' +
        '<table class="inv-sheet">' +
          '<colgroup><col class="col-room"><col class="col-type"><col class="col-qty"><col class="col-spec"><col class="col-note"></colgroup>' +
          "<thead><tr><th>房间</th><th>设备类型</th><th>数量</th><th>规格</th><th>说明</th></tr></thead>" +
          "<tbody>" + body.join("") + "</tbody>" +
        "</table>" +
      "</div>" +
      '<h3 class="inv-sum-title">点位合计</h3>' +
      '<p class="legend-note inv-totals">' +
        "开关点位 <strong>" + tally.switches + "</strong>（智能 " + tally.smartSw + " · 普通 " + tally.dumbSw + "）" +
        "　插座 <strong>" + tally.sockets + "</strong>（只算图上标了的五孔 / 轨道插 / 电视电）" +
        "　控制屏 " + tally.panels +
      "</p>" +
      '<h3 class="inv-sum-title">采购合计</h3>' +
      '<p class="legend-note">按设备种类把数量加在一起。筒灯用点位里填的数量。</p>' +
      '<table class="inv-sheet inv-sum">' +
        "<thead><tr><th>设备类型</th><th>数量</th></tr></thead>" +
        "<tbody>" + sumRows + "</tbody>" +
      "</table>";
    box.querySelectorAll("tr[data-id]").forEach(function (tr) {
      tr.onclick = function () {
        state.selected = tr.getAttribute("data-id");
        paint();
        const detail = document.getElementById("detail");
        if (detail && window.matchMedia("(max-width: 980px)").matches) {
          detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      };
    });
  }

  function paint() {
    document.getElementById("hint").textContent = "点图标看说明。";
    renderDots();
    renderLegend();
    renderDetail();
    renderInventory();
    [].forEach.call(document.querySelectorAll("#filters button"), function (b) {
      b.classList.toggle("active", b.dataset.id === state.filter);
    });
  }

  const svg = document.getElementById("plan");
  svg.addEventListener("pointerdown", function (evt) {
    const g = evt.target.closest && evt.target.closest(".dot");
    if (g && g.dataset.id) {
      state.selected = g.dataset.id;
      paint();
      evt.preventDefault();
      if (window.matchMedia("(max-width: 980px)").matches) {
        const detail = document.getElementById("detail");
        if (detail) detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  });

  FILTERS.forEach(function (pair) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = pair[1];
    b.dataset.id = pair[0];
    b.onclick = function () { state.filter = pair[0]; paint(); };
    document.getElementById("filters").appendChild(b);
  });

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); PlanSvg.toast("已复制"); }
    catch (e) { alert("请手动复制。"); }
    document.body.removeChild(ta);
  }

  document.getElementById("btnCopyMd").onclick = function () {
    const md = F.inventoryMarkdown(plan, state.devices, TYPES, "");
    const done = function () { PlanSvg.toast("已复制"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(done).catch(function () { fallbackCopy(md); });
    } else fallbackCopy(md);
  };

  document.getElementById("status").textContent = state.devices.length + " 个点";
  paint();
})();
