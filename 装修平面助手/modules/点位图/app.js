PlanApp.ready.then(function () {
  const TYPES = PlanTypes.TYPES;
  const ADD_GROUPS = PlanTypes.ADD_GROUPS;
  const FILTERS = PlanTypes.FILTERS;
  const F = PlanFactory;
  const toast = PlanSvg.toast;
  const esc = PlanUtil.esc;
  const escAttr = PlanUtil.escAttr;
  const clone = PlanUtil.clone;

  PlanNav.mount("points");

  const plan = PlanApp.activePlan();
  PlanSvg.fillPlanSvg(document.getElementById("plan"), plan);

  let state = {
    devices: PlanApp.getPoints(),
    filter: "all",
    editing: false,
    placing: null,
    addKind: null,
    selected: null
  };
  let history = [];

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
  function pushHist() {
    history.push(clone(state.devices));
    if (history.length > 40) history.shift();
  }
  function save() {
    const ok = PlanApp.setPoints(state.devices);
    document.getElementById("status").textContent = (ok ? "已保存 · " : "保存失败，图可能太大 · ") + state.devices.length + " 个点";
  }

  function assignRoom(d) {
    if (!d) return "";
    const next = F.guessRoom(d.x, d.y) || "";
    const prev = d.room || "";
    d.room = next;
    return next !== prev;
  }

  function syncRooms() {
    let n = 0;
    state.devices.forEach(function (d) {
      const guess = F.guessRoom(d.x, d.y) || "";
      if (guess !== (d.room || "")) n += 1;
    });
    if (!n) {
      toast("落点和房间已经一致");
      return;
    }
    pushHist();
    state.devices.forEach(assignRoom);
    save();
    paint();
    toast("已同步，" + n + " 个点换了房间");
  }

  function renderDots() {
    const rootEl = document.getElementById("dots");
    rootEl.innerHTML = "";
    state.devices.forEach(function (d) {
      if (!visible(d)) return;
      PlanSvg.renderDevice(rootEl, d, {
        selected: state.selected === d.id,
        w: plan.w,
        editHandles: state.editing && (d.type === "strip" || d.type === "linear")
      });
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
      counts[t.legend] = (counts[t.legend] || 0) + 1;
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

  function deviceSpec(d) {
    const t = TYPES[d.type] || TYPES.reserve;
    let spec = d.spec || t.spec || "";
    if (d.type === "strip" && !spec) spec = F.stripSpec(d);
    if (d.type === "linear" && !spec) spec = F.linearSpec(d);
    return spec;
  }

  function renderInventory() {
    const box = document.getElementById("roomList");
    if (!box) return;
    if (box.contains(document.activeElement) && PlanUtil.isField(document.activeElement)) return;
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
            '<td class="qty-cell"><input class="qty-in" data-k="qty" type="number" min="1" value="' + (d.qty || 1) + '" /></td>' +
            '<td><input class="spec-in" data-k="spec" placeholder="规格" value="' + escAttr(deviceSpec(d)) + '" /></td>' +
            '<td><input class="where-in" data-k="where" placeholder="说明" value="' + escAttr(d.where || "") + '" /></td>' +
          "</tr>"
        );
      });
    });
    if (!body.length) {
      box.innerHTML = "<p class=\"legend-note\">还没有点。用标题右边三个新增按钮往图上放，这里会自动多一行。</p>";
      return;
    }
    const sum = {};
    const rank = {};
    state.devices.forEach(function (d) {
      const kind = PlanTypes.sumKind ? PlanTypes.sumKind(d) : ((TYPES[d.type] || {}).label || d.type);
      const q = PlanTypes.qtyOf ? PlanTypes.qtyOf(d) : (Number(d.qty) || 1);
      sum[kind] = (sum[kind] || 0) + q;
      if (rank[kind] == null) rank[kind] = PlanTypes.kindRank ? PlanTypes.kindRank(d) : 9;
    });
    const sumRows = Object.keys(sum).sort(function (a, b) {
      if (rank[a] !== rank[b]) return rank[a] - rank[b];
      return a.localeCompare(b, "zh");
    }).map(function (k) {
      return "<tr><td>" + esc(k) + "</td><td class=\"qty-cell\">" + sum[k] + "</td></tr>";
    }).join("");
    const tally = PlanTypes.tallyPoints ? PlanTypes.tallyPoints(state.devices) : { switches: 0, smartSw: 0, dumbSw: 0, sockets: 0, panels: 0 };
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
        "　插座 <strong>" + tally.sockets + "</strong>（只算图上标了的五孔 / 轨道插 / 电视电，套餐 39 个墙插不在这张图里）" +
        "　控制屏 " + tally.panels +
      "</p>" +
      '<h3 class="inv-sum-title">采购合计</h3>' +
      '<p class="legend-note">按设备种类把数量加在一起，不再按规格拆开。筒灯用你填的数量。</p>' +
      '<table class="inv-sheet inv-sum">' +
        "<thead><tr><th>设备类型</th><th>数量</th></tr></thead>" +
        "<tbody>" + sumRows + "</tbody>" +
      "</table>";
  }

  function fillTypePalette() {
    const box = document.getElementById("typePalette");
    if (!box || !state.addKind) return;
    box.innerHTML = "";
    (ADD_GROUPS[state.addKind] || []).forEach(function (group) {
      const wrap = document.createElement("div");
      wrap.className = "pal-group";
      const lab = document.createElement("div");
      lab.className = "lab";
      lab.textContent = group.lab;
      wrap.appendChild(lab);
      const btns = document.createElement("div");
      btns.className = "pal-btns";
      group.ids.forEach(function (id) {
        if (!TYPES[id]) return;
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = group.lab === "开关" ? "开关" : (TYPES[id].tag || TYPES[id].label);
        if (id === state.placing) b.className = "active";
        b.onclick = function () {
          state.placing = state.placing === id ? null : id;
          paint();
        };
        btns.appendChild(b);
      });
      wrap.appendChild(btns);
      box.appendChild(wrap);
    });
  }

  function deviceById(id) {
    return state.devices.find(function (x) { return x.id === id; });
  }

  function syncFields(d, exceptEl) {
    if (!d) return;
    const spec = deviceSpec(d);
    const row = document.querySelector('#roomList tr[data-id="' + d.id + '"]');
    if (row) {
      const specIn = row.querySelector('[data-k="spec"]');
      const whereIn = row.querySelector('[data-k="where"]');
      const qtyIn = row.querySelector('[data-k="qty"]');
      if (specIn && specIn !== exceptEl) specIn.value = spec;
      if (whereIn && whereIn !== exceptEl) whereIn.value = d.where || "";
      if (qtyIn && qtyIn !== exceptEl) qtyIn.value = String(d.qty || 1);
    }
    if (state.selected !== d.id) return;
    const map = { fSpec: spec, fWhere: d.where || "", fQty: String(d.qty || 1), fTag: d.tag || "" };
    Object.keys(map).forEach(function (id) {
      const el = document.getElementById(id);
      if (el && el !== exceptEl) el.value = map[id];
    });
  }

  function bindDetailLive(d) {
    const idOf = d.id;
    function onField(el, key) {
      if (!el) return;
      el.addEventListener("input", function () {
        const cur = deviceById(idOf);
        if (!cur) return;
        if (key === "qty") cur.qty = Math.max(1, Number(el.value) || 1);
        else cur[key] = el.value;
        save();
        syncFields(cur, el);
      });
    }
    onField(document.getElementById("fSpec"), "spec");
    onField(document.getElementById("fWhere"), "where");
    onField(document.getElementById("fQty"), "qty");
    onField(document.getElementById("fTag"), "tag");
  }

  function applyDeviceType(d, nt) {
    if (!d || !nt) return;
    if (nt === "__switch__") {
      if (PlanTypes.isPhysicalSwitch(d)) return;
      nt = "switch3";
    }
    if (nt === d.type || !TYPES[nt]) return;
    const oldT = TYPES[d.type] || {};
    const newT = TYPES[nt] || {};
    if (/^switch[1-4]$/.test(nt) && newT.gangs != null) {
      if (PlanTypes.isPhysicalSwitch(d)) {
        PlanTypes.applySwitchGangs(d, newT.gangs);
        return;
      }
      d.type = nt;
      d.gangs = newT.gangs;
      if (!d.spec || d.spec === oldT.spec) d.spec = newT.spec || d.spec;
      if (!d.tag || d.tag === oldT.tag || d.tag === oldT.label) d.tag = newT.tag || d.tag;
      if (!d.name || d.name === oldT.name) d.name = newT.name || d.name;
      return;
    }
    d.type = nt;
    if (newT.gangs != null) d.gangs = newT.gangs;
    else delete d.gangs;
    if (!d.spec || d.spec === oldT.spec) d.spec = newT.spec || d.spec;
    if (!d.tag || d.tag === oldT.tag || d.tag === oldT.label) d.tag = newT.tag || d.tag;
    if (!d.name || d.name === oldT.name) d.name = newT.name || d.name;
    if (nt === "strip") {
      if (!d.len) d.len = 160;
      if (!d.hei) d.hei = 160;
      if (!d.thick) d.thick = 4;
    }
    if (nt === "linear") {
      if (!d.len) d.len = 180;
      if (!d.thick) d.thick = 6;
      if (d.rot == null) d.rot = 0;
    }
  }

  function intelPickerHtml(d) {
    const on = d.intel !== false;
    return '<label class="field"><span>智能 / 非智能</span><div class="palette" id="fIntel">' +
      '<button type="button" data-intel="1"' + (on ? ' class="active"' : "") + ">智能</button>" +
      '<button type="button" data-intel="0"' + (!on ? ' class="active"' : "") + ">非智能</button>" +
      "</div></label>";
  }

  function typeOptionsHtml(d) {
    const isSw = PlanTypes.isPhysicalSwitch(d);
    let html = '<option value="__switch__"' + (isSw ? " selected" : "") + ">开关</option>";
    Object.keys(TYPES).forEach(function (k) {
      if (/^switch[1-4]$/.test(k)) return;
      html += '<option value="' + k + '"' + (!isSw && k === d.type ? " selected" : "") + ">" + TYPES[k].label + "</option>";
    });
    return html;
  }

  function kindHint(d, t) {
    const intelWord = d.intel === false ? "非智能" : "智能";
    if (PlanTypes.isPhysicalSwitch(d)) return "开关 · " + intelWord;
    if (t.group === "light") return "灯光 · " + intelWord;
    if (t.group === "reserve") return "预留 · " + intelWord;
    return "设备 · " + intelWord;
  }

  function gangPickerHtml(d) {
    const physical = PlanTypes.isPhysicalSwitch(d);
    const panel = d.type === "panel";
    if (!physical && !panel) return "";
    const n = PlanTypes.switchGangCount(d);
    const opts = physical
      ? [[1, "单开"], [2, "双开"], [3, "三开"], [4, "四开"]]
      : [[0, "不接灯"], [1, "1 键"], [2, "2 键"], [3, "3 键"], [4, "4 键"]];
    return '<label class="field"><span>' + (physical ? "几开" : "接线键数") + "</span>" +
      '<div class="palette" id="fGangs">' +
      opts.map(function (o) {
        return '<button type="button" data-n="' + o[0] + '"' + (n === o[0] ? ' class="active"' : "") + ">" + o[1] + "</button>";
      }).join("") +
      "</div></label>" +
      (physical
        ? '<p class="legend-note">点一下立刻改。图上罗马数字会变，灯光回路会跟着加减键。</p>'
        : '<p class="legend-note">大屏要接灯就选键数；入户/床头小屏选「不接灯」。</p>');
  }

  function renderDetail() {
    const box = document.getElementById("detail");
    const d = state.devices.find(function (x) { return x.id === state.selected; });
    if (!d) {
      box.innerHTML = state.editing
        ? "<h2>点位详情</h2><p>按住图上的图标拖动换位置。房间会按落点自动归到下面清单。</p>"
        : "<h2>点位详情</h2><p>点左边图标看说明。加点用标题右边三个新增按钮。改位置点「编辑拖动」。</p>";
      return;
    }
    const t = TYPES[d.type];
    const opts = typeOptionsHtml(d);
    const stripFields = d.type === "strip"
      ? '<label class="field"><span>框宽（拉四角也能改）</span><input id="fLen" type="number" min="48" max="900" value="' + (d.len || 160) + '" /></label>' +
        '<label class="field"><span>框高</span><input id="fHei" type="number" min="48" max="900" value="' + (d.hei || 160) + '" /></label>' +
        '<label class="field"><span>线宽（虚线有多粗）</span><input id="fThick" type="number" min="2" max="18" value="' + (d.thick || 4) + '" /></label>' +
        '<p class="legend-note">灯槽一圈大约 ' + F.pxToM(2 * ((d.len || 160) + (d.hei || 160))) + " 米（按户型比例估，现场以灯槽为准）</p>"
      : d.type === "linear"
        ? '<label class="field"><span>长度（拉图上两端也能改）</span><input id="fLen" type="number" min="40" max="900" value="' + (d.len || 180) + '" /></label>' +
          '<label class="field"><span>线宽（虚线有多粗）</span><input id="fThick" type="number" min="2" max="18" value="' + (d.thick || 6) + '" /></label>' +
          '<p class="legend-note">图上大约 ' + F.pxToM(d.len || 180) + " 米（按户型比例估，现场为准）</p>"
        : "";
    box.innerHTML =
      "<h2>点位详情</h2>" +
      '<p style="margin:0 0 8px">' + esc(kindHint(d, t)) + "</p>" +
      '<label class="field"><span>短名</span><input id="fTag" value="' + escAttr(d.tag || "") + '" /></label>' +
      intelPickerHtml(d) +
      gangPickerHtml(d) +
      '<label class="field"><span>类型</span><select id="fType">' + opts + "</select></label>" +
      '<label class="field"><span>规格</span><input id="fSpec" value="' + escAttr(d.spec || t.spec || "") + '" /></label>' +
      '<label class="field"><span>数量</span><input id="fQty" type="number" min="1" value="' + (d.qty || 1) + '" /></label>' +
      stripFields +
      '<label class="field"><span>说明（给施工看）</span><textarea id="fWhere">' + esc(d.where || "") + "</textarea></label>" +
      '<div class="actions"><button type="button" id="btnApply">记下文字</button><button type="button" class="danger" id="btnDel">删掉这个点</button></div>';
    box.querySelector("#btnApply").onclick = function () {
      pushHist();
      d.tag = box.querySelector("#fTag").value.trim();
      d.where = box.querySelector("#fWhere").value.trim();
      d.spec = box.querySelector("#fSpec").value.trim();
      d.qty = Math.max(1, Number(box.querySelector("#fQty").value) || 1);
      const nt = box.querySelector("#fType").value;
      if (nt === "__switch__") {
        if (!PlanTypes.isPhysicalSwitch(d)) applyDeviceType(d, "switch3");
      } else if (nt !== d.type) applyDeviceType(d, nt);
      if (d.type === "strip") {
        const fLen = box.querySelector("#fLen");
        const fHei = box.querySelector("#fHei");
        const fThick = box.querySelector("#fThick");
        if (fLen) d.len = Math.max(48, Number(fLen.value) || d.len || 160);
        if (fHei) d.hei = Math.max(48, Number(fHei.value) || d.hei || 160);
        if (fThick) d.thick = Math.max(2, Number(fThick.value) || d.thick || 4);
        if (F.refreshShapeSpec) F.refreshShapeSpec(d);
      }
      if (d.type === "linear") {
        const fLen = box.querySelector("#fLen");
        const fThick = box.querySelector("#fThick");
        if (fLen) d.len = Math.max(40, Number(fLen.value) || d.len || 180);
        if (fThick) d.thick = Math.max(2, Number(fThick.value) || d.thick || 6);
        if (F.refreshShapeSpec) F.refreshShapeSpec(d);
      }
      assignRoom(d);
      save(); paint(); toast("已记下");
    };
    const intelBox = box.querySelector("#fIntel");
    if (intelBox) {
      intelBox.querySelectorAll("button").forEach(function (b) {
        b.onclick = function () {
          const on = b.getAttribute("data-intel") === "1";
          if ((d.intel !== false) === on) return;
          pushHist();
          PlanTypes.applyIntel(d, on);
          assignRoom(d);
          save();
          paint();
          toast(on ? "已改成智能" : "已改成非智能");
        };
      });
    }
    const gangBox = box.querySelector("#fGangs");
    if (gangBox) {
      gangBox.querySelectorAll("button").forEach(function (b) {
        b.onclick = function () {
          const n = Number(b.getAttribute("data-n"));
          pushHist();
          if (d.type === "panel") d.gangs = n;
          else PlanTypes.applySwitchGangs(d, n);
          assignRoom(d);
          save();
          paint();
          toast(d.type === "panel"
            ? (n ? ("已改成 " + n + " 键") : "已改成不接灯")
            : ("已改成" + (PlanTypes.GANG_WORD[n] || (n + "开"))));
        };
      });
    }
    const fType = box.querySelector("#fType");
    if (fType) {
      fType.addEventListener("change", function () {
        let nt = fType.value;
        if (nt === "__switch__") {
          if (PlanTypes.isPhysicalSwitch(d)) return;
          nt = "switch3";
        }
        if (nt === d.type) return;
        pushHist();
        applyDeviceType(d, nt);
        assignRoom(d);
        save();
        paint();
        toast("类型已改成" + ((TYPES[nt] || {}).label || nt));
      });
    }
    bindDetailLive(d);
    box.querySelector("#btnDel").onclick = function () {
      if (!confirm("删掉「" + (d.tag || d.name) + "」？")) return;
      pushHist();
      state.devices = state.devices.filter(function (x) { return x.id !== d.id; });
      state.selected = null;
      save(); paint(); toast("已删除");
    };
  }
  function paint() {
    const adding = !!state.addKind;
    document.getElementById("planCard").classList.toggle("editing", state.editing);
    document.getElementById("planCard").classList.toggle("placing", !!state.placing);
    document.getElementById("btnView").classList.toggle("active", !state.editing && !adding);
    document.getElementById("btnEdit").classList.toggle("active", state.editing && !adding);
    document.getElementById("btnAddElec").classList.toggle("active", state.addKind === "elec");
    document.getElementById("btnAddLight").classList.toggle("active", state.addKind === "light");
    document.getElementById("btnAddReserve").classList.toggle("active", state.addKind === "reserve");
    const addPanel = document.getElementById("addPanel");
    const addMsg = document.getElementById("addMsg");
    const idle = document.getElementById("addIdleHint");
    if (addPanel) addPanel.hidden = !adding;
    if (idle) idle.hidden = adding;
    if (addMsg) {
      addMsg.innerHTML = adding
        ? (state.placing
          ? "已选 <strong>" + TYPES[state.placing].label + "</strong>：点左边户型空白处放下。可连续放，Esc 取消。"
          : (state.addKind === "light"
            ? "选出灯光类型，再点左边户型放下。"
            : state.addKind === "reserve"
              ? "选出水电预留，再点左边户型放下。"
              : "选出开关、智能设备或插座，再点户型放下。"))
        : "";
    }
    if (adding) fillTypePalette();
    document.getElementById("hint").innerHTML = adding
      ? (state.placing
        ? "已选 <strong>" + TYPES[state.placing].label + "</strong>：在户型空白处点一下放下。可连续放，按 Esc 取消。"
        : "先在右边选出类型，再点户型空白处。")
      : (state.editing
        ? "按住图标拖动。灯带拉四角改大小，线性灯拉两端改长短。房间跟着落点自动归类。"
        : "点图标看说明。加点用右边「新增电点位」「新增灯」或「新增水电预留」。改位置点「编辑拖动」。");
    renderDots();
    renderLegend();
    renderDetail();
    renderInventory();
    [].forEach.call(document.querySelectorAll("#filters button"), function (b) {
      b.classList.toggle("active", b.dataset.id === state.filter);
    });
  }

  function addAt(x, y) {
    if (!state.placing) return;
    pushHist();
    const t = TYPES[state.placing];
    const d = PlanTypes.P(state.placing, Math.round(x), Math.round(y), {
      id: state.placing + "-" + Date.now(),
      tag: t.tag, name: t.name, where: t.where,
      spec: t.spec || "",
      qty: 1
    });
    if (d.type === "strip") {
      d.len = 160; d.hei = 160; d.thick = 4;
      if (F.refreshShapeSpec) F.refreshShapeSpec(d);
    }
    if (d.type === "linear") {
      d.len = 180; d.thick = 6; d.rot = 0;
      if (F.refreshShapeSpec) F.refreshShapeSpec(d);
    }
    assignRoom(d);
    state.devices.push(d);
    state.selected = d.id;
    save(); paint();
    toast("已加上「" + t.label + "」" + (d.room ? " · " + d.room : ""));
  }

  let drag = null;
  const svg = document.getElementById("plan");
  svg.addEventListener("pointerdown", function (evt) {
    const handle = evt.target.closest && evt.target.closest(".shape-handle, .strip-handle");
    const g = evt.target.closest && evt.target.closest(".dot");
    if (handle && g && g.dataset.id) {
      const d = state.devices.find(function (x) { return x.id === g.dataset.id; });
      if (!d) return;
      state.selected = d.id;
      const end = handle.getAttribute("data-end");
      if (end === "a" || end === "b") {
        const geom = PlanSvg.lineGeom(d);
        const ax = d.x - geom.hx, ay = d.y - geom.hy, bx = d.x + geom.hx, by = d.y + geom.hy;
        drag = {
          kind: "line-end",
          id: d.id,
          end: end,
          ax: ax, ay: ay, bx: bx, by: by,
          moved: false,
          start: clone(state.devices)
        };
      } else {
        const geom = PlanSvg.boxGeom(d);
        const opp = { se: [-geom.hx, -geom.hy], nw: [geom.hx, geom.hy], ne: [-geom.hx, geom.hy], sw: [geom.hx, -geom.hy] };
        const o = opp[end] || opp.se;
        drag = {
          kind: "box-corner",
          id: d.id,
          ox: d.x + o[0],
          oy: d.y + o[1],
          moved: false,
          start: clone(state.devices)
        };
      }
      svg.setPointerCapture(evt.pointerId);
      paint();
      evt.preventDefault();
      return;
    }
    if (g && g.dataset.id) {
      state.selected = g.dataset.id;
      if (state.editing) {
        const p = PlanSvg.svgXY(evt, svg, plan.w, plan.h);
        const d = state.devices.find(function (x) { return x.id === g.dataset.id; });
        drag = { kind: "move", id: d.id, dx: p.x - d.x, dy: p.y - d.y, moved: false, start: clone(state.devices) };
        svg.setPointerCapture(evt.pointerId);
      }
      paint();
      evt.preventDefault();
      return;
    }
    if (state.placing) {
      const p = PlanSvg.svgXY(evt, svg, plan.w, plan.h);
      addAt(p.x, p.y);
      evt.preventDefault();
    }
  });
  svg.addEventListener("pointermove", function (evt) {
    if (!drag) return;
    const d = state.devices.find(function (x) { return x.id === drag.id; });
    if (!d) return;
    const p = PlanSvg.svgXY(evt, svg, plan.w, plan.h);
    if (drag.kind === "line-end") {
      const fixed = drag.end === "b" ? { x: drag.ax, y: drag.ay } : { x: drag.bx, y: drag.by };
      d.x = Math.round((p.x + fixed.x) / 2);
      d.y = Math.round((p.y + fixed.y) / 2);
      d.len = Math.max(40, Math.round(Math.hypot(p.x - fixed.x, p.y - fixed.y)));
      d.rot = Math.round(Math.atan2(p.y - fixed.y, p.x - fixed.x) * 180 / Math.PI);
      if (F.refreshShapeSpec) F.refreshShapeSpec(d);
      drag.moved = true;
      PlanSvg.applyStripGeom(document.querySelector('.dot[data-id="' + d.id + '"]'), d);
      return;
    }
    if (drag.kind === "box-corner") {
      d.len = Math.max(48, Math.round(Math.abs(p.x - drag.ox)));
      d.hei = Math.max(48, Math.round(Math.abs(p.y - drag.oy)));
      d.x = Math.round((p.x + drag.ox) / 2);
      d.y = Math.round((p.y + drag.oy) / 2);
      if (F.refreshShapeSpec) F.refreshShapeSpec(d);
      drag.moved = true;
      PlanSvg.applyStripGeom(document.querySelector('.dot[data-id="' + d.id + '"]'), d);
      return;
    }
    const nx = Math.round(p.x - drag.dx);
    const ny = Math.round(p.y - drag.dy);
    if (Math.hypot(nx - d.x, ny - d.y) > 2) drag.moved = true;
    d.x = nx; d.y = ny;
    const node = document.querySelector('.dot[data-id="' + d.id + '"]');
    if (node) node.setAttribute("transform", "translate(" + d.x + "," + d.y + ")");
  });
  function endDrag() {
    if (!drag) return;
    if (drag.moved) {
      history.push(drag.start);
      if (history.length > 40) history.shift();
      const d = state.devices.find(function (x) { return x.id === drag.id; });
      if (d) assignRoom(d);
      save();
      toast(drag.kind === "box-corner" ? "灯带大小已记下" : drag.kind === "line-end" ? "线性灯长短已记下" : "位置已记下");
    }
    drag = null;
    paint();
  }
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);

  document.getElementById("btnView").onclick = function () {
    state.editing = false; state.placing = null; state.addKind = null; paint();
  };
  document.getElementById("btnEdit").onclick = function () {
    state.editing = true; state.placing = null; state.addKind = null; paint();
  };
  function onlyTypeOf(kind) {
    const ids = [];
    (ADD_GROUPS[kind] || []).forEach(function (g) {
      g.ids.forEach(function (id) { ids.push(id); });
    });
    return ids.length === 1 ? ids[0] : null;
  }
  function toggleAdd(kind) {
    if (state.addKind === kind) {
      state.addKind = null;
      state.placing = null;
    } else {
      state.addKind = kind;
      state.editing = false;
      state.placing = onlyTypeOf(kind);
      state.filter = "all";
    }
    paint();
  }
  document.getElementById("btnAddElec").onclick = function () { toggleAdd("elec"); };
  document.getElementById("btnAddLight").onclick = function () { toggleAdd("light"); };
  document.getElementById("btnAddReserve").onclick = function () { toggleAdd("reserve"); };
  document.getElementById("btnUndo").onclick = function () {
    if (!history.length) { toast("没有可撤销的"); return; }
    state.devices = history.pop();
    state.selected = null;
    save(); paint(); toast("已撤销");
  };
  document.getElementById("btnReset").onclick = function () {
    if (!confirm("恢复成这张图纸最初的布置？你拖过、加过的都会回到原样。")) return;
    pushHist();
    state.devices = F.pointsFor(plan.id);
    state.selected = null;
    save(); paint(); toast("已恢复最初布置");
  };

  const inv = document.getElementById("inventory");
  function applyInvField(el, trim) {
    const tr = el && el.closest && el.closest("tr[data-id]");
    if (!tr) return null;
    const d = state.devices.find(function (x) { return x.id === tr.dataset.id; });
    if (!d) return null;
    const k = el.getAttribute("data-k");
    if (k === "qty") d.qty = Math.max(1, Number(el.value) || 1);
    else if (k === "spec") d.spec = trim ? el.value.trim() : el.value;
    else if (k === "where") d.where = trim ? el.value.trim() : el.value;
    return d;
  }
  function flushInventoryInputs() {
    document.querySelectorAll("#roomList [data-k]").forEach(function (el) { applyInvField(el); });
  }
  if (inv) {
    inv.addEventListener("click", function (evt) {
      if (evt.target.closest && evt.target.closest("input, select, button, textarea")) return;
      const tr = evt.target.closest && evt.target.closest("tr[data-id]");
      if (!tr) return;
      state.selected = tr.dataset.id;
      paint();
      document.getElementById("planCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    inv.addEventListener("input", function (evt) {
      const d = applyInvField(evt.target);
      if (!d) return;
      save();
      syncFields(d, evt.target);
    });
    inv.addEventListener("change", function (evt) {
      const d = applyInvField(evt.target, true);
      if (!d) return;
      pushHist();
      save();
      syncFields(d, evt.target);
    });
  }
  function mdFile() {
    flushInventoryInputs();
    const box = document.getElementById("planNotes");
    const notes = box ? box.value : (PlanApp.getNotes ? PlanApp.getNotes() : "");
    if (box && PlanApp.setNotes) PlanApp.setNotes(box.value);
    return F.inventoryMarkdown(plan, state.devices, TYPES, notes);
  }
  document.getElementById("btnSyncRooms").onclick = function () {
    flushInventoryInputs();
    syncRooms();
  };
  document.getElementById("btnExportMd").onclick = function () {
    const name = (plan.name || "房间清单").replace(/[\\/:*?"<>|]/g, "") + "-房间清单.md";
    PlanSvg.downloadText(name, mdFile(), "text/markdown;charset=utf-8");
    toast("已导出 Markdown");
  };
  document.getElementById("btnCopyMd").onclick = function () {
    const md = mdFile();
    const done = function () { toast("已复制，可以直接贴到笔记里"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(done).catch(function () { fallbackCopy(md); });
    } else fallbackCopy(md);
  };
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast("已复制"); }
    catch (e) { alert("请手动复制导出的文件。"); }
    document.body.removeChild(ta);
  }

  FILTERS.forEach(function (pair) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = pair[1];
    b.dataset.id = pair[0];
    b.onclick = function () { state.filter = pair[0]; paint(); };
    document.getElementById("filters").appendChild(b);
  });

  document.addEventListener("keydown", function (evt) {
    if (evt.key === "Escape") {
      if (PlanUtil.isField(document.activeElement)) {
        document.activeElement.blur();
        return;
      }
      state.placing = null; state.addKind = null; paint();
    }
    if ((evt.key === "Backspace" || evt.key === "Delete") && state.editing && state.selected && !PlanUtil.isField(document.activeElement)) {
      const d = state.devices.find(function (x) { return x.id === state.selected; });
      if (!d) return;
      if (!confirm("删掉「" + (d.tag || d.name) + "」？")) return;
      pushHist();
      state.devices = state.devices.filter(function (x) { return x.id !== d.id; });
      state.selected = null;
      save(); paint();
    }
    if ((evt.metaKey || evt.ctrlKey) && (evt.key === "z" || evt.key === "Z")) {
      if (PlanUtil.isField(document.activeElement)) return;
      evt.preventDefault();
      document.getElementById("btnUndo").click();
    }
  });

  document.getElementById("status").textContent = "已保存 · " + state.devices.length + " 个点";
  paint();

  const notesEl = document.getElementById("planNotes");
  if (notesEl && PlanApp.getNotes) {
    notesEl.value = PlanApp.getNotes();
    let notesTimer = 0;
    function flushNotes() {
      if (notesTimer) { clearTimeout(notesTimer); notesTimer = 0; }
      PlanApp.setNotes(notesEl.value);
      document.getElementById("status").textContent = "已保存 · " + state.devices.length + " 个点";
    }
    notesEl.addEventListener("input", function () {
      if (notesTimer) clearTimeout(notesTimer);
      notesTimer = setTimeout(flushNotes, 280);
    });
    notesEl.addEventListener("blur", flushNotes);
  }
  const btnCopyNotes = document.getElementById("btnCopyNotes");
  if (btnCopyNotes) {
    btnCopyNotes.onclick = function () {
      const text = notesEl ? notesEl.value : "";
      if (!String(text).trim()) { toast("还没写想法"); return; }
      const done = function () { toast("想法已复制"); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); });
      } else fallbackCopy(text);
    };
  }
});
