(function (root) {
  const MODULES = [
    { id: "points", label: "点位图", href: "modules/点位图/index.html" },
    { id: "circuits", label: "灯光回路", href: "modules/灯光回路/index.html" },
    { id: "renders", label: "效果图", href: "modules/效果图/index.html" },
    { id: "plans", label: "图纸库", href: "modules/图纸库/index.html" }
  ];

  let activeId = "home";
  let drawerOpen = false;

  function hrefFor(mod) {
    const rootPath = (root.PLAN_ROOT || ".").replace(/\/$/, "");
    if (mod.id === "home") return rootPath + "/index.html";
    return rootPath + "/" + mod.href;
  }

  function homeHref() {
    return hrefFor({ id: "home" });
  }

  const esc = root.PlanUtil.esc;

  function hostEl() {
    return document.getElementById("appChrome") || document.getElementById("appNav");
  }

  function ensureDrawer() {
    if (document.getElementById("memoryDrawer")) return;
    const wrap = document.createElement("div");
    wrap.id = "memoryDrawer";
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="memory-mask" data-close="1"></div>' +
      '<aside class="memory-panel" role="dialog" aria-label="记忆">' +
        '<div class="memory-head">' +
          "<h2>记忆</h2>" +
          '<button type="button" class="ghost" data-close="1">关掉</button>' +
        "</div>" +
        '<p class="legend-note">点右上角「保存」，会把现在的点位图、灯光回路、图纸设定记一笔。以后可一键回来。最多留 12 笔。</p>' +
        '<div id="memoryList"></div>' +
        '<div class="memory-foot">' +
          '<button type="button" id="memExport" class="ghost">导出备份文件</button>' +
          '<label class="file-btn">导入备份<input type="file" id="memImport" accept="application/json" hidden /></label>' +
        "</div>" +
      "</aside>";
    document.body.appendChild(wrap);
    wrap.addEventListener("click", function (evt) {
      if (evt.target.getAttribute("data-close")) closeDrawer();
    });
    document.getElementById("memExport").onclick = function () {
      root.PlanSvg.downloadText("装修平面助手-备份.json", root.PlanApp.exportAll());
      if (root.PlanSvg.toast) root.PlanSvg.toast("已下载备份");
    };
    document.getElementById("memImport").onchange = function (evt) {
      const file = evt.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const data = JSON.parse(reader.result);
          if (!root.PlanApp.importAll(data)) throw new Error("bad");
          location.reload();
        } catch (e) {
          alert("这份备份打不开。请用本助手导出的 json。");
        }
      };
      reader.readAsText(file);
      evt.target.value = "";
    };
  }

  function fillMemoryList() {
    const box = document.getElementById("memoryList");
    if (!box) return;
    const list = root.PlanApp.listMemories();
    if (!list.length) {
      box.innerHTML = '<p class="legend-note">还没有记忆。改完点位后，点右上角锈色的「保存」。</p>';
      return;
    }
    box.innerHTML = list.map(function (m) {
      return '<article class="memory-item" data-id="' + m.id + '">' +
        '<input class="mem-name" value="' + esc(m.name).replace(/"/g, "&quot;") + '" />' +
        '<p>' + esc(root.PlanApp.formatWhen(m.createdAt)) + " · " + m.pointCount + " 个点</p>" +
        '<div class="actions">' +
          '<button type="button" class="primary mem-restore">回到这次</button>' +
          '<button type="button" class="danger mem-del">删掉</button>' +
        "</div></article>";
    }).join("");
    box.querySelectorAll(".memory-item").forEach(function (card) {
      const id = card.dataset.id;
      card.querySelector(".mem-restore").onclick = function () {
        if (!confirm("回到这次保存？现在还没点保存的改动会换成这一笔里的点位和回路。")) return;
        if (!root.PlanApp.restoreMemory(id)) {
          alert("这一笔打不开。");
          return;
        }
        location.reload();
      };
      card.querySelector(".mem-del").onclick = function () {
        if (!confirm("删掉这一笔记忆？")) return;
        root.PlanApp.deleteMemory(id);
        fillMemoryList();
        refresh();
      };
      card.querySelector(".mem-name").onchange = function () {
        root.PlanApp.renameMemory(id, card.querySelector(".mem-name").value);
      };
    });
  }

  function openDrawer() {
    ensureDrawer();
    drawerOpen = true;
    document.getElementById("memoryDrawer").hidden = false;
    fillMemoryList();
  }

  function closeDrawer() {
    drawerOpen = false;
    const el = document.getElementById("memoryDrawer");
    if (el) el.hidden = true;
  }

  function doSave() {
    const mem = root.PlanApp.saveMemory();
    if (!mem) {
      alert("没存上。多半是浏览器空间不够。先导出备份，或到图纸库删掉过大的底图。");
      return;
    }
    if (root.PlanSvg && root.PlanSvg.toast) root.PlanSvg.toast("已保存到记忆");
    refresh();
    if (drawerOpen) fillMemoryList();
  }

  function refresh() {
    const st = root.PlanApp.saveStatus();
    const status = document.getElementById("chromeStatus");
    const saveBtn = document.getElementById("btnChromeSave");
    const memBtn = document.getElementById("btnChromeMemory");
    if (status) status.textContent = st.text;
    if (saveBtn) {
      saveBtn.classList.toggle("need-save", st.dirty);
    }
    if (memBtn) memBtn.textContent = st.count ? ("记忆 · " + st.count) : "记忆";
    const pageStatus = document.getElementById("status");
    if (pageStatus) pageStatus.textContent = st.text;
    const homeBox = document.getElementById("memoryHome");
    if (homeBox) renderHomeMemories(homeBox);
    ensureStorageWarn();
  }

  function renderHomeMemories(box) {
    const list = root.PlanApp.listMemories();
    const st = root.PlanApp.saveStatus();
    box.innerHTML = '<div class="card"><h2>记忆</h2>' +
      "<p>右上角锈色「保存」会记下当前点位图和回路。工作台也能从这里回到某一笔。</p>" +
      (list.length
        ? '<ul class="memory-home-list">' + list.slice(0, 5).map(function (m) {
          return "<li><strong>" + esc(m.name) + "</strong><span>" + esc(root.PlanApp.formatWhen(m.createdAt)) + " · " + m.pointCount + " 个点</span></li>";
        }).join("") + "</ul>"
        : "<p>还没有保存过。进点位图改完后点保存。</p>") +
      '<div class="actions"><button type="button" class="primary" id="homeOpenMem">打开记忆</button>' +
      (st.dirty ? '<button type="button" id="homeSaveNow">现在保存</button>' : "") +
      "</div></div>";
    const openBtn = document.getElementById("homeOpenMem");
    if (openBtn) openBtn.onclick = openDrawer;
    const saveNow = document.getElementById("homeSaveNow");
    if (saveNow) saveNow.onclick = doSave;
  }

  function mount(id) {
    activeId = id || "home";
    const host = hostEl();
    if (!host) return;
    host.className = "app-chrome";
    const plans = root.PlanApp.listPlans();
    const cur = root.PlanApp.activePlan();
    const st = root.PlanApp.saveStatus();
    const back = activeId === "home"
      ? '<span class="chrome-brand">装修平面助手</span>'
      : '<a class="btn-back" id="btnBackHome" href="' + homeHref() + '">← 工作台</a>';
    const tabs = MODULES.map(function (m) {
      return '<a class="chrome-tab' + (m.id === activeId ? " active" : "") + '" href="' + hrefFor(m) + '">' + m.label + "</a>";
    }).join("");
    const opts = plans.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === cur.id ? " selected" : "") + ">" + esc(p.name) + "</option>";
    }).join("");
    host.innerHTML =
      '<div class="chrome-left">' + back +
        '<div class="chrome-tabs">' + tabs + "</div>" +
      "</div>" +
      '<label class="chrome-plan">图纸 <select id="navPlan">' + opts + "</select></label>" +
      '<div class="chrome-right">' +
        '<span class="chrome-status" id="chromeStatus">' + esc(st.text) + "</span>" +
        '<button type="button" class="ghost" id="btnChromeMemory">' + (st.count ? ("记忆 · " + st.count) : "记忆") + "</button>" +
        '<button type="button" class="primary" id="btnChromeSave">保存</button>' +
      "</div>";
    const sel = document.getElementById("navPlan");
    sel.onchange = function () {
      root.PlanApp.setActivePlan(sel.value);
      location.reload();
    };
    document.getElementById("btnChromeSave").onclick = doSave;
    document.getElementById("btnChromeMemory").onclick = openDrawer;
    document.getElementById("btnChromeSave").classList.toggle("need-save", st.dirty);
    ensureDrawer();
    if (!mount._keys) {
      mount._keys = true;
      document.addEventListener("keydown", function (evt) {
        if ((evt.metaKey || evt.ctrlKey) && (evt.key === "s" || evt.key === "S")) {
          evt.preventDefault();
          doSave();
        }
        if (evt.key === "Escape" && drawerOpen) closeDrawer();
      });
    }
    const homeBox = document.getElementById("memoryHome");
    if (homeBox) renderHomeMemories(homeBox);
    ensureStorageWarn();
  }

  function ensureStorageWarn() {
    const info = root.PlanApp.storageInfo && root.PlanApp.storageInfo();
    let bar = document.getElementById("storageWarn");
    if (!info || info.mode === "file") {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "storageWarn";
      bar.className = "storage-warn";
      const host = hostEl();
      if (host && host.parentNode) host.parentNode.insertBefore(bar, host.nextSibling);
      else document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.innerHTML = info.mode === "file-protocol"
      ? "现在是双击打开的网页，数据只在浏览器里，<strong>关窗口或换个打开方式就会丢</strong>。请关掉这里，双击文件夹里的 <strong>启动工作台</strong>。"
      : "没连上本机文件夹。请双击 <strong>启动工作台</strong>，点和记忆才会真正保住。";
  }

  root.PlanNav = { mount: mount, hrefFor: hrefFor };
  root.PlanChrome = { mount: mount, refresh: refresh, openMemory: openDrawer, save: doSave };
})(window);
