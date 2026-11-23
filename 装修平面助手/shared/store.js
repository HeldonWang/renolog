(function (root) {
  const KEY = "plan-assistant-v1";
  const OLD_V2 = "boloni-902-points-v2";
  const OLD_V1 = "boloni-902-points-v1";
  const TYPES = root.PlanTypes.TYPES;
  const F = root.PlanFactory;
  const clone = root.PlanUtil.clone;
  const formatWhen = root.PlanUtil.formatWhen;

  function blankState() {
    return {
      version: 1,
      activePlanId: "nw-902",
      plans: [clone(F.DEFAULT_PLAN)],
      pointsByPlan: { "nw-902": clone(F.FACTORY_POINTS) },
      circuitsByPlan: { "nw-902": clone(F.FACTORY_CIRCUITS) },
      notesByPlan: { "nw-902": "" },
      memories: [],
      memoryAt: 0,
      dirtySinceMemory: false,
      copyRev: F.COPY_REV || 1,
      draftAt: Date.now()
    };
  }

  function slimSnapshot(state) {
    return {
      activePlanId: state.activePlanId,
      plans: (state.plans || []).map(function (p) {
        const copy = clone(p);
        if (copy.image && copy.image.indexOf("data:") === 0) copy.image = "keep:" + copy.id;
        return copy;
      }),
      pointsByPlan: clone(state.pointsByPlan || {}),
      circuitsByPlan: clone(state.circuitsByPlan || {}),
      notesByPlan: clone(state.notesByPlan || {})
    };
  }

  function applySnapshot(snap) {
    const state = load();
    const liveById = {};
    state.plans.forEach(function (p) { liveById[p.id] = p; });
    const plans = (snap.plans || []).map(function (p) {
      const clean = sanitizePlan(p);
      if (!clean) return null;
      const live = liveById[clean.id];
      if (String(p.image || "").indexOf("keep:") === 0) {
        clean.image = live ? live.image : F.DEFAULT_PLAN.image;
      } else if (String(p.image || "").indexOf("data:") === 0) {
        clean.image = live ? live.image : clean.image;
      }
      if (live) clean.bundled = live.bundled;
      return clean;
    }).filter(Boolean);
    if (!plans.length) return false;
    state.plans = plans;
    state.activePlanId = snap.activePlanId && plans.some(function (p) { return p.id === snap.activePlanId; })
      ? snap.activePlanId
      : plans[0].id;
    state.pointsByPlan = {};
    state.circuitsByPlan = {};
    const keepNotes = state.notesByPlan || {};
    const snapNotes = snap.notesByPlan;
    state.notesByPlan = {};
    plans.forEach(function (p) {
      state.pointsByPlan[p.id] = sanitizePoints((snap.pointsByPlan || {})[p.id] || []);
      state.circuitsByPlan[p.id] = pruneCircuits((snap.circuitsByPlan || {})[p.id] || [], state.pointsByPlan[p.id]);
      if (snapNotes && Object.prototype.hasOwnProperty.call(snapNotes, p.id)) {
        state.notesByPlan[p.id] = String(snapNotes[p.id] || "");
      } else {
        state.notesByPlan[p.id] = keepNotes[p.id] == null ? "" : String(keepNotes[p.id]);
      }
    });
    return true;
  }

  function sanitizePoints(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (d) { return d && d.type; }).map(function (d) {
      const type = root.PlanTypes.migrateType ? root.PlanTypes.migrateType(d.type) : d.type;
      const t = TYPES[type];
      if (!t) return null;
      const row = {
        id: String(d.id || ""),
        type: type,
        x: Number(d.x) || 0,
        y: Number(d.y) || 0,
        tag: d.tag == null ? "" : String(d.tag),
        name: d.name == null ? "" : String(d.name),
        where: d.where == null ? "" : String(d.where),
        room: d.room == null ? "" : String(d.room),
        spec: d.spec == null || d.spec === "" ? String(t.spec || "") : String(d.spec),
        qty: Math.max(1, Number(d.qty) || 1),
        intel: d.intel === false ? false : true
      };
      if (type === "panel") {
        if (d.gangs == null) {
          if (d.id === "p1") row.gangs = 2;
          else if (/^p[2-4]$/.test(String(d.id || ""))) row.gangs = 0;
          else row.gangs = Number(t.gangs) || 0;
        } else {
          row.gangs = Number(d.gangs);
        }
        if (row.tag === "大屏" || row.tag === "小屏") row.tag = "控制屏";
      } else if (d.gangs != null && d.gangs !== "") {
        row.gangs = Number(d.gangs);
      } else if (t.gangs != null && String(type).indexOf("switch") === 0) {
        row.gangs = Number(t.gangs);
      }
      if (!row.room && F.guessRoom) row.room = F.guessRoom(row.x, row.y) || "";
      if (type === "strip") {
        const geom = F.STRIP_GEOM && F.STRIP_GEOM[row.id];
        const hasBox = Number(d.hei) > 0;
        if (hasBox) {
          row.len = Number(d.len) > 0 ? Number(d.len) : 160;
          row.hei = Number(d.hei);
          row.thick = Number(d.thick) > 0 ? Number(d.thick) : 4;
        } else if (geom) {
          row.x = geom.x;
          row.y = geom.y;
          row.len = geom.len;
          row.hei = geom.hei;
          row.thick = geom.thick;
        } else {
          row.len = Number(d.len) > 0 ? Number(d.len) : 160;
          row.hei = row.len;
          row.thick = Number(d.thick) > 0 ? Number(d.thick) : 4;
        }
        row.rot = 0;
        if (F.refreshShapeSpec) F.refreshShapeSpec(row);
      }
      if (type === "linear") {
        row.len = Number(d.len) > 0 ? Number(d.len) : 180;
        row.thick = Number(d.thick) > 0 ? Number(d.thick) : 6;
        row.rot = Number(d.rot) || 0;
        if (F.refreshShapeSpec) F.refreshShapeSpec(row);
      }
      return row;
    }).filter(function (d) { return d && d.id; });
  }

  function sanitizeCircuits(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (c) { return c && c.id && c.switchId && Array.isArray(c.gangs); }).map(function (c) {
      return {
        id: String(c.id),
        switchId: String(c.switchId),
        gangs: c.gangs.map(function (g, i) {
          return {
            key: Number(g.key) || (i + 1),
            label: String(g.label || ("第" + (i + 1) + "键")),
            lightIds: Array.isArray(g.lightIds) ? g.lightIds.map(String) : [],
            mode: g.mode === "wireless" ? "wireless" : "switched"
          };
        })
      };
    });
  }

  function pruneCircuits(circuits, points) {
    const ids = {};
    (points || []).forEach(function (d) { if (d && d.id) ids[d.id] = 1; });
    return sanitizeCircuits(circuits).filter(function (c) { return ids[c.switchId]; }).map(function (c) {
      c.gangs.forEach(function (g) {
        g.lightIds = g.lightIds.filter(function (id) { return ids[id]; });
      });
      return c;
    });
  }

  function alignSwitchCircuits(circuits, points) {
    const list = pruneCircuits(circuits, points);
    const pts = {};
    (points || []).forEach(function (d) { if (d && d.id) pts[d.id] = d; });
    return list.map(function (c) {
      const d = pts[c.switchId];
      if (!d) return c;
      if (d.type === "panel" && !root.PlanTypes.isSwitchLike(d)) return null;
      const n = root.PlanTypes.switchGangCount ? root.PlanTypes.switchGangCount(d) : (Number(d.gangs) || 1);
      if (!n) return null;
      const gangs = (c.gangs || []).slice();
      while (gangs.length < n) {
        const i = gangs.length + 1;
        gangs.push({ key: i, label: "第" + i + "键", lightIds: [], mode: "switched" });
      }
      if (gangs.length > n) gangs.length = n;
      return { id: c.id, switchId: c.switchId, gangs: gangs };
    }).filter(Boolean);
  }

  function sanitizeMemory(m) {
    if (!m || !m.id || !m.snapshot) return null;
    return {
      id: String(m.id),
      name: String(m.name || "未命名保存"),
      createdAt: Number(m.createdAt) || 0,
      pointCount: Number(m.pointCount) || 0,
      snapshot: m.snapshot
    };
  }

  function sanitizePlan(p) {
    if (!p || !p.id) return null;
    const compass = p.compass || F.DEFAULT_PLAN.compass;
    return {
      id: String(p.id),
      name: String(p.name || "未命名图纸"),
      image: String(p.image || F.DEFAULT_PLAN.image),
      w: Number(p.w) || F.DEFAULT_PLAN.w,
      h: Number(p.h) || F.DEFAULT_PLAN.h,
      bundled: !!p.bundled,
      opacity: Math.max(0.25, Math.min(1, Number(p.opacity) || 1)),
      compassXY: Array.isArray(p.compassXY) ? p.compassXY : [108, 215],
      compass: {
        top: compass.top || "北",
        right: compass.right || "东",
        bottom: compass.bottom || "南",
        left: compass.left || "西",
        caption: compass.caption || ""
      }
    };
  }

  function migrateFromOldPoints() {
    try {
      const raw = localStorage.getItem(OLD_V2) || localStorage.getItem(OLD_V1);
      if (!raw) return null;
      const data = JSON.parse(raw);
      const list = sanitizePoints(data.devices);
      if (!list.length) return null;
      const state = blankState();
      state.pointsByPlan["nw-902"] = list;
      state.copyRev = 0;
      return state;
    } catch (e) {
      return null;
    }
  }

  function stateFromObject(data) {
    const state = blankState();
    if (!data || typeof data !== "object") return state;
    if (Array.isArray(data.plans) && data.plans.length) {
      const plans = data.plans.map(sanitizePlan).filter(Boolean);
      if (plans.length) state.plans = plans;
    }
    if (!state.plans.some(function (p) { return p.id === "nw-902"; })) {
      state.plans.unshift(clone(F.DEFAULT_PLAN));
    }
    state.activePlanId = data.activePlanId && state.plans.some(function (p) { return p.id === data.activePlanId; })
      ? data.activePlanId
      : state.plans[0].id;
    state.pointsByPlan = {};
    state.circuitsByPlan = {};
    state.notesByPlan = {};
    state.plans.forEach(function (p) {
      const pts = data.pointsByPlan && data.pointsByPlan[p.id];
      const cts = data.circuitsByPlan && data.circuitsByPlan[p.id];
      const note = data.notesByPlan && data.notesByPlan[p.id];
      state.pointsByPlan[p.id] = pts != null ? sanitizePoints(pts) : F.pointsFor(p.id);
      state.circuitsByPlan[p.id] = cts != null ? pruneCircuits(cts, state.pointsByPlan[p.id]) : F.circuitsFor(p.id);
      state.notesByPlan[p.id] = note == null ? "" : String(note);
    });
    state.memories = Array.isArray(data.memories) ? data.memories.map(sanitizeMemory).filter(Boolean) : [];
    state.memoryAt = Number(data.memoryAt) || 0;
    state.dirtySinceMemory = !!data.dirtySinceMemory;
    state.draftAt = Number(data.draftAt) || Date.now();
    state.copyRev = Number(data.copyRev) || 0;
    return state;
  }

  function readRaw() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return migrateFromOldPoints() || blankState();
      return stateFromObject(JSON.parse(raw));
    } catch (e) {
      return blankState();
    }
  }

  let cache = null;
  let remoteOk = false;

  function fileApi() {
    if (location.protocol === "file:") return "";
    return "/api/db";
  }

  function storageInfo() {
    if (remoteOk) return { mode: "file", text: "已存到本机文件夹" };
    if (location.protocol === "file:") return { mode: "file-protocol", text: "只存在浏览器里，容易丢" };
    return { mode: "browser", text: "没连上本机文件夹" };
  }

  function upgradeCopy(state) {
    const rev = F.COPY_REV || 1;
    if ((state.copyRev || 0) >= rev) return false;
    if (typeof F.applyCopy === "function") {
      Object.keys(state.pointsByPlan || {}).forEach(function (pid) {
        F.applyCopy(state.pointsByPlan[pid]);
      });
    }
    state.copyRev = rev;
    return true;
  }

  function writeLocal(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
    const pts = state.pointsByPlan[state.activePlanId] || [];
    if (state.activePlanId === "nw-902") {
      localStorage.setItem(OLD_V2, JSON.stringify({ devices: pts, savedAt: Date.now() }));
    }
  }

  function pushRemote(state) {
    const url = fileApi();
    if (!url || !remoteOk) return;
    fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state)
    }).catch(function () {});
  }

  function persist() {
    const state = load();
    state.draftAt = Date.now();
    try {
      writeLocal(state);
      pushRemote(state);
      if (root.PlanChrome && typeof root.PlanChrome.refresh === "function") {
        try { root.PlanChrome.refresh(); } catch (e2) {}
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function load() {
    if (!cache) cache = readRaw();
    return cache;
  }

  function hydrate() {
    const finish = function (state, connected, seed) {
      remoteOk = !!connected;
      cache = state;
      upgradeCopy(cache);
      try { writeLocal(cache); } catch (e) {}
      if (remoteOk && seed) pushRemote(cache);
    };
    const url = fileApi();
    if (!url) {
      finish(readRaw(), false, false);
      return Promise.resolve();
    }
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (r.ok) {
        return r.json().then(function (data) {
          finish(stateFromObject(data), true, false);
        });
      }
      finish(readRaw(), true, true);
    }).catch(function () {
      finish(readRaw(), false, false);
    });
  }

  function markDirty() {
    load().dirtySinceMemory = true;
  }

  function activePlan() {
    const state = load();
    return state.plans.find(function (p) { return p.id === state.activePlanId; }) || state.plans[0];
  }

  function setActivePlan(id) {
    const state = load();
    if (!state.plans.some(function (p) { return p.id === id; })) return;
    state.activePlanId = id;
    persist();
  }

  function getPoints() {
    const state = load();
    const id = state.activePlanId;
    if (!state.pointsByPlan[id]) state.pointsByPlan[id] = F.pointsFor(id);
    return state.pointsByPlan[id];
  }

  function setPoints(list) {
    const state = load();
    const id = state.activePlanId;
    const pts = sanitizePoints(list);
    state.pointsByPlan[id] = pts;
    if (!state.circuitsByPlan[id]) state.circuitsByPlan[id] = F.circuitsFor(id);
    state.circuitsByPlan[id] = alignSwitchCircuits(state.circuitsByPlan[id], pts);
    markDirty();
    return persist();
  }

  function getNotes() {
    const state = load();
    if (!state.notesByPlan) state.notesByPlan = {};
    const id = state.activePlanId;
    if (state.notesByPlan[id] == null) state.notesByPlan[id] = "";
    return String(state.notesByPlan[id] || "");
  }

  function setNotes(text) {
    const state = load();
    if (!state.notesByPlan) state.notesByPlan = {};
    state.notesByPlan[state.activePlanId] = String(text == null ? "" : text);
    markDirty();
    return persist();
  }

  function getCircuits() {
    const state = load();
    const id = state.activePlanId;
    if (!state.circuitsByPlan[id]) state.circuitsByPlan[id] = F.circuitsFor(id);
    return state.circuitsByPlan[id];
  }

  function setCircuits(list) {
    const state = load();
    const id = state.activePlanId;
    state.circuitsByPlan[id] = pruneCircuits(list, state.pointsByPlan[id] || []);
    markDirty();
    return persist();
  }

  function listPlans() { return load().plans; }

  function upsertPlan(plan) {
    const state = load();
    const clean = sanitizePlan(plan);
    if (!clean) return false;
    const i = state.plans.findIndex(function (p) { return p.id === clean.id; });
    if (i >= 0) state.plans[i] = Object.assign({}, state.plans[i], clean, { bundled: state.plans[i].bundled });
    else {
      state.plans.push(clean);
      state.pointsByPlan[clean.id] = [];
      state.circuitsByPlan[clean.id] = [];
      if (!state.notesByPlan) state.notesByPlan = {};
      state.notesByPlan[clean.id] = "";
    }
    markDirty();
    return persist();
  }

  function removePlan(id) {
    const state = load();
    const p = state.plans.find(function (x) { return x.id === id; });
    if (!p || p.bundled || id === "nw-902") return false;
    state.plans = state.plans.filter(function (x) { return x.id !== id; });
    delete state.pointsByPlan[id];
    delete state.circuitsByPlan[id];
    if (state.notesByPlan) delete state.notesByPlan[id];
    if (state.activePlanId === id) state.activePlanId = "nw-902";
    markDirty();
    return persist();
  }

  function resetActive(kind) {
    const id = load().activePlanId;
    if (kind === "points") setPoints(F.pointsFor(id));
    if (kind === "circuits") setCircuits(F.circuitsFor(id));
  }

  function exportAll() {
    return JSON.stringify({
      kind: "plan-assistant",
      exportedAt: new Date().toISOString(),
      data: load()
    }, null, 2);
  }

  function importAll(obj) {
    const incoming = obj.data || obj;
    if (!incoming || !Array.isArray(incoming.plans)) return false;
    cache = readRaw();
    cache.plans = incoming.plans.map(sanitizePlan).filter(Boolean);
    if (!cache.plans.length) return false;
    cache.pointsByPlan = {};
    cache.circuitsByPlan = {};
    cache.notesByPlan = {};
    cache.plans.forEach(function (p) {
      cache.pointsByPlan[p.id] = sanitizePoints((incoming.pointsByPlan || {})[p.id] || []);
      cache.circuitsByPlan[p.id] = pruneCircuits((incoming.circuitsByPlan || {})[p.id] || [], cache.pointsByPlan[p.id]);
      const note = incoming.notesByPlan && incoming.notesByPlan[p.id];
      cache.notesByPlan[p.id] = note == null ? "" : String(note);
    });
    cache.activePlanId = incoming.activePlanId && cache.plans.some(function (p) { return p.id === incoming.activePlanId; })
      ? incoming.activePlanId
      : cache.plans[0].id;
    cache.version = 1;
    cache.dirtySinceMemory = false;
    cache.memoryAt = Date.now();
    if (Array.isArray(incoming.memories)) cache.memories = incoming.memories.map(sanitizeMemory).filter(Boolean);
    cache.copyRev = Number(incoming.copyRev) || 0;
    upgradeCopy(cache);
    return persist();
  }

  function saveMemory(name) {
    const state = load();
    const pts = state.pointsByPlan[state.activePlanId] || [];
    const auto = formatWhen(Date.now()) + " · " + pts.length + " 个点";
    const mem = {
      id: "mem-" + Date.now(),
      name: String(name || auto).trim() || auto,
      createdAt: Date.now(),
      pointCount: pts.length,
      snapshot: slimSnapshot(state)
    };
    state.memories = [mem].concat(state.memories || []).slice(0, 12);
    state.memoryAt = mem.createdAt;
    state.dirtySinceMemory = false;
    const ok = persist();
    return ok ? mem : null;
  }

  function listMemories() {
    return (load().memories || []).slice();
  }

  function restoreMemory(id) {
    const state = load();
    const mem = (state.memories || []).find(function (m) { return m.id === id; });
    if (!mem || !mem.snapshot) return false;
    if (!applySnapshot(mem.snapshot)) return false;
    state.memoryAt = Date.now();
    state.dirtySinceMemory = false;
    return persist();
  }

  function deleteMemory(id) {
    const state = load();
    state.memories = (state.memories || []).filter(function (m) { return m.id !== id; });
    return persist();
  }

  function renameMemory(id, name) {
    const state = load();
    const mem = (state.memories || []).find(function (m) { return m.id === id; });
    if (!mem) return false;
    mem.name = String(name || "").trim() || mem.name;
    return persist();
  }

  function saveStatus() {
    const state = load();
    const n = (state.pointsByPlan[state.activePlanId] || []).length;
    const count = (state.memories || []).length;
    if (!state.memoryAt || !count) {
      return { dirty: true, text: "还没保存过，点右边保存", points: n, memoryAt: 0, count: count };
    }
    if (state.dirtySinceMemory) {
      return { dirty: true, text: "有改动，点保存", points: n, memoryAt: state.memoryAt, count: count };
    }
    return { dirty: false, text: "已保存 " + formatWhen(state.memoryAt), points: n, memoryAt: state.memoryAt, count: count };
  }

  function assetUrl(path) {
    if (!path) return "";
    if (/^(data:|https?:|file:|blob:)/i.test(path)) return path;
    const rootPath = root.PLAN_ROOT || ".";
    return rootPath.replace(/\/$/, "") + "/" + path.replace(/^\//, "");
  }

  root.PlanApp = {
    KEY: KEY,
    load: load,
    persist: persist,
    reload: function () { cache = null; return load(); },
    ready: hydrate(),
    storageInfo: storageInfo,
    activePlan: activePlan,
    setActivePlan: setActivePlan,
    getPoints: getPoints,
    setPoints: setPoints,
    getNotes: getNotes,
    setNotes: setNotes,
    getCircuits: getCircuits,
    setCircuits: setCircuits,
    listPlans: listPlans,
    upsertPlan: upsertPlan,
    removePlan: removePlan,
    resetActive: resetActive,
    exportAll: exportAll,
    importAll: importAll,
    assetUrl: assetUrl,
    clone: clone,
    formatWhen: formatWhen,
    saveMemory: saveMemory,
    listMemories: listMemories,
    restoreMemory: restoreMemory,
    deleteMemory: deleteMemory,
    renameMemory: renameMemory,
    saveStatus: saveStatus
  };
})(window);
