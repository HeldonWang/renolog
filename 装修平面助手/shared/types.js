(function (root) {
  const TYPES = {
    switch4: { group: "switch", icon: "dot", legend: "开关", label: "开关", g: "IV", fill: "#e2b13a", r: 14, tag: "开关", name: "开关 · 四开", where: "门口内侧，优先已留零线的底盒。", gangs: 4 },
    switch3: { group: "switch", icon: "dot", legend: "开关", label: "开关", g: "III", fill: "#e2b13a", r: 14, tag: "开关", name: "开关 · 三开", where: "门口内侧，优先已留零线的底盒。", gangs: 3 },
    switch2: { group: "switch", icon: "dot", legend: "开关", label: "开关", g: "II", fill: "#e2b13a", r: 14, tag: "开关", name: "开关 · 双开", where: "门口内侧。", gangs: 2 },
    switch1: { group: "switch", icon: "dot", legend: "开关", label: "开关", g: "I", fill: "#e2b13a", r: 14, tag: "开关", name: "开关 · 单开", where: "门口内侧，只控这一间顶灯。", gangs: 1 },
    panel: { group: "smart", icon: "dot", legend: "控制屏", label: "控制屏", fill: "#9a3412", r: 14, tag: "控制屏", name: "控制屏", where: "切场景、回家/睡觉/窗帘。门口或床头。", gangs: 2 },
    curtain: { group: "smart", icon: "dot", legend: "窗帘机", label: "窗帘机", fill: "#2f7a5f", r: 13, tag: "窗帘机", name: "窗帘机", where: "轨道一端；盒侧预留五孔。" },
    dry: { group: "smart", icon: "dot", legend: "晾衣架", label: "晾衣机", fill: "#1f8a7a", r: 13, tag: "晾衣机", name: "智能晾衣架", where: "天花常通电三线头，不要接在灯开关后面。" },
    night: { group: "light", icon: "bulb", legend: "感应灯", label: "感应灯", fill: "#e8b84a", tag: "感应灯", name: "感应灯", where: "高约 35cm。玄关、走道或床头。" },
    pres: { group: "smart", icon: "dot", legend: "人在", label: "人在", fill: "#5d4e86", r: 12, tag: "人在", name: "人在传感器", where: "高位 1.8–2.2m，避开花洒和空调出风。" },
    leak: { group: "smart", icon: "dot", legend: "水浸", label: "水浸", fill: "#2f6f96", r: 11, tag: "水浸", name: "水浸", where: "柜内或淋浴外侧地面，不要放进地漏。" },
    gas: { group: "smart", icon: "dot", legend: "天然气", label: "天然气", fill: "#d97706", r: 12, tag: "天然气", name: "天然气报警", where: "灶具斜上方 0.3–1m，预留电源。" },
    smoke: { group: "smart", icon: "dot", legend: "烟感", label: "烟感", fill: "#b42318", r: 12, tag: "烟感", name: "烟感", where: "天花，不要正对烟机出风。" },
    router: { group: "smart", icon: "dot", legend: "路由", label: "路由", fill: "#4b4640", r: 13, tag: "路由", name: "路由（内置中枢）", where: "弱电箱旁开放格。不要锁进铁箱。" },
    socket: { group: "smart", icon: "dot", legend: "插座", label: "五孔插座", fill: "#6b8f71", r: 11, tag: "五孔", name: "五孔插座", where: "墙面五孔。普通高 30cm，台面 130cm。" },
    reserve: { group: "reserve", icon: "dot", legend: "水电预留", label: "水电预留", dash: 1, r: 9, fill: "#8d867b", tag: "预留", name: "预留", where: "先留线，设备可以后买。" },
    main: { group: "light", icon: "bulb", legend: "主灯", label: "主灯", fill: "#f0c14b", tag: "主灯", name: "主灯", where: "普通吊灯/吸顶灯，用墙上智能开关通断。不要买智能灯再被开关断电。" },
    strip: { group: "light", icon: "strip", legend: "灯带", label: "灯带", fill: "#e07a3d", tag: "灯带", name: "灯带回路", where: "回型灯槽一圈。图上是虚线方框。吊顶常通电，墙面按键只发信号、不断电。" },
    linear: { group: "light", icon: "line", legend: "线性灯", label: "线性灯", fill: "#c05621", tag: "线性灯", name: "线性灯", where: "一条直线灯。图上是虚线。常通电，墙面按键只发信号。" },
    spot: { group: "light", icon: "bulb", legend: "筒射", label: "筒射灯", fill: "#3d9b8f", tag: "筒射", name: "筒射灯", where: "多功能间无主灯用。常通电，不要过开关断电。" },
    heater: { group: "light", icon: "bulb", legend: "风暖", label: "风暖", fill: "#d45d3a", tag: "风暖", name: "风暖", where: "法狮龙五合一。可走卫生间双开的第二键。" },
    mirror: { group: "light", icon: "bulb", legend: "镜前灯", label: "镜前灯", fill: "#c9a0dc", tag: "镜前", name: "镜前灯", where: "化妆区。可并进卫生间第二键，或单独常通电。" },
    closet: { group: "light", icon: "bulb", legend: "衣柜灯", label: "衣柜灯", fill: "#a3a8b0", dash: 1, tag: "衣柜灯", name: "衣柜灯（可后加）", where: "柜内感应灯，开门亮。可后加。" }
  };

  const DEFAULT_SPEC = {
    switch4: "零火四开 · 超深底盒",
    switch3: "零火三开 · 超深底盒",
    switch2: "零火双开 · 超深底盒",
    switch1: "零火单开 · 超深底盒",
    panel: "场景控制屏（Wi-Fi）",
    curtain: "开合帘电机 · 盒侧五孔朝墙",
    dry: "电动晾衣架 · 天花常通电三线头",
    night: "踢脚感应灯 · 高约 35cm",
    pres: "人在传感器 · 插电 1.8–2.2m",
    leak: "水浸传感器 · 柜内或地面",
    gas: "天然气报警 · 灶具斜上方",
    smoke: "烟雾报警 · 天花",
    router: "路由（内置中枢）· 勿进铁箱",
    socket: "五孔 · 高 30cm / 台面 130cm",
    reserve: "预留底盒 / 电源（可后加）",
    main: "普通灯 · 墙上开关通断",
    strip: "灯槽灯带 · 常通电",
    linear: "线性灯 · 常通电",
    spot: "筒射 · 常通电",
    heater: "法狮龙五合一（套餐）",
    mirror: "镜前灯（套餐）",
    closet: "柜内感应灯（可后加）"
  };
  Object.keys(DEFAULT_SPEC).forEach(function (k) { TYPES[k].spec = DEFAULT_SPEC[k]; });

  const ADD_GROUPS = {
    elec: [
      { lab: "开关", ids: ["switch3"] },
      { lab: "智能设备", ids: ["panel", "curtain", "dry", "pres", "leak", "gas", "smoke", "router"] },
      { lab: "插座", ids: ["socket"] }
    ],
    light: [
      { lab: "灯光", ids: ["main", "strip", "linear", "spot", "heater", "mirror", "night", "closet"] }
    ],
    reserve: [
      { lab: "水电预留", ids: ["reserve"] }
    ]
  };

  const FILTERS = [
    ["all", "全部"],
    ["switch", "开关"],
    ["smart", "智能设备"],
    ["light", "灯光"],
    ["reserve", "水电预留"],
    ["dumb", "非智能"]
  ];

  const GANG_COLORS = ["#8a3f1c", "#2f7a5f", "#e2b13a", "#5b8def"];
  const GANG_TYPES = { 1: "switch1", 2: "switch2", 3: "switch3", 4: "switch4" };
  const GANG_WORD = { 1: "单开", 2: "双开", 3: "三开", 4: "四开" };
  const LIGHT_TYPES = ["main", "strip", "linear", "spot", "heater", "mirror", "night", "closet"];
  const SWITCH_TYPES = ["switch4", "switch3", "switch2", "switch1", "panel"];
  const TYPE_MIGRATE = { wet: "main", panelL: "panel", panelS: "panel" };

  function migrateType(type) {
    return TYPE_MIGRATE[type] || type;
  }

  function P(type, x, y, extra) {
    const t = TYPES[type];
    const base = {
      id: extra && extra.id || type + "-" + x + "-" + y,
      type, x, y,
      tag: extra && extra.tag != null ? extra.tag : t.tag,
      name: extra && extra.name || t.name,
      where: extra && extra.where || t.where,
      room: extra && extra.room || "",
      spec: extra && extra.spec != null ? extra.spec : (t.spec || ""),
      qty: extra && extra.qty != null ? extra.qty : 1,
      intel: extra && extra.intel === false ? false : true
    };
    if (t.gangs != null && !(extra && extra.gangs != null)) base.gangs = t.gangs;
    if (type === "strip") {
      base.len = extra && extra.len != null ? extra.len : 160;
      base.hei = extra && extra.hei != null ? extra.hei : 160;
      base.thick = extra && extra.thick != null ? extra.thick : 4;
      base.rot = extra && extra.rot != null ? extra.rot : 0;
    }
    if (type === "linear") {
      base.len = extra && extra.len != null ? extra.len : 180;
      base.thick = extra && extra.thick != null ? extra.thick : 6;
      base.rot = extra && extra.rot != null ? extra.rot : 0;
    }
    const row = Object.assign(base, extra || {});
    row.intel = extra && extra.intel === false ? false : true;
    return row;
  }

  function isStrip(d) {
    return d && d.type === "strip";
  }

  function isLinear(d) {
    return d && d.type === "linear";
  }

  function isShapeLight(d) {
    return isStrip(d) || isLinear(d);
  }

  function isLight(d) {
    return (TYPES[d.type] || {}).group === "light";
  }

  function isIntel(d) {
    return !d || d.intel !== false;
  }

  function applyIntel(d, on) {
    if (!d) return d;
    d.intel = !!on;
    if (isPhysicalSwitch(d)) {
      const n = switchGangCount(d);
      const word = GANG_WORD[n] || "开关";
      if (!d.spec || /^零火/.test(d.spec) || /^普通/.test(d.spec)) {
        d.spec = d.intel ? ("零火" + word + " · 超深底盒") : ("普通" + word + " · 底盒");
      }
    }
    return d;
  }

  function isPhysicalSwitch(d) {
    return !!(d && /^switch[1-4]$/.test(String(d.type || "")));
  }

  function switchGangCount(d) {
    if (!d) return 0;
    if (d.type === "panel") {
      if (d.gangs == null || d.gangs === "") return 2;
      return Math.max(0, Math.min(4, Number(d.gangs) || 0));
    }
    if (d.gangs != null && d.gangs !== "") {
      return Math.max(1, Math.min(4, Number(d.gangs) || 1));
    }
    return Math.max(1, Math.min(4, Number((TYPES[d.type] || {}).gangs) || 1));
  }

  function retagGangs(tag, n) {
    const word = GANG_WORD[n];
    if (!word) return tag;
    if (!tag) return word;
    if (/[单双三四]开/.test(tag)) return String(tag).replace(/[单双三四]开/g, word);
    return tag;
  }

  function applySwitchGangs(d, n) {
    if (!d || !isPhysicalSwitch(d)) return d;
    n = Math.max(1, Math.min(4, Number(n) || 1));
    const oldT = TYPES[d.type] || {};
    const nt = GANG_TYPES[n];
    const newT = TYPES[nt];
    if (!newT) return d;
    const specWasDefault = !d.spec || d.spec === oldT.spec || /^零火/.test(d.spec) || /^普通/.test(d.spec);
    d.type = nt;
    d.gangs = n;
    if (specWasDefault) {
      d.spec = isIntel(d) ? (newT.spec || d.spec) : ("普通" + (GANG_WORD[n] || "开关") + " · 底盒");
    }
    if (!d.name || d.name === oldT.name) d.name = newT.name;
    d.tag = retagGangs(d.tag || newT.tag, n);
    return d;
  }

  function isSwitchLike(d) {
    if (!d) return false;
    if (d.type === "panel") return (d.gangs == null ? 2 : Number(d.gangs)) > 0;
    return SWITCH_TYPES.indexOf(d.type) >= 0;
  }

  function qtyOf(d) {
    return Math.max(1, Number(d && d.qty) || 1);
  }

  function sumKind(d) {
    if (!d) return "";
    if (isPhysicalSwitch(d)) {
      const n = switchGangCount(d);
      const word = GANG_WORD[n] || "";
      const head = d.intel === false ? "普通开关" : "智能开关";
      return word ? head + " · " + word : head;
    }
    return (TYPES[d.type] || {}).label || d.type;
  }

  function isSocketPoint(d) {
    if (!d) return false;
    if (d.type === "socket") return true;
    if (d.type !== "reserve") return false;
    const s = String(d.tag || "") + String(d.spec || "");
    return /五孔|轨道插|电视电/.test(s);
  }

  function tallyPoints(list) {
    const out = { switches: 0, smartSw: 0, dumbSw: 0, sockets: 0, panels: 0 };
    (list || []).forEach(function (d) {
      const q = qtyOf(d);
      if (isPhysicalSwitch(d)) {
        out.switches += q;
        if (d.intel === false) out.dumbSw += q;
        else out.smartSw += q;
      }
      if (d.type === "panel") out.panels += q;
      if (isSocketPoint(d)) out.sockets += q;
    });
    return out;
  }

  function kindRank(d) {
    const g = (TYPES[d.type] || {}).group;
    const order = { switch: 0, smart: 1, light: 2, reserve: 3 };
    return order[g] != null ? order[g] : 9;
  }

  root.PlanTypes = {
    TYPES, ADD_GROUPS, FILTERS, GANG_COLORS, GANG_TYPES, GANG_WORD, LIGHT_TYPES, SWITCH_TYPES,
    P, isLight, isSwitchLike, isPhysicalSwitch, isIntel, applyIntel, isStrip, isLinear, isShapeLight,
    migrateType, DEFAULT_SPEC, switchGangCount, applySwitchGangs, retagGangs,
    qtyOf, sumKind, isSocketPoint, tallyPoints, kindRank
  };
})(window);
