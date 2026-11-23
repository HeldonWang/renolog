PlanApp.ready.then(function () {
  const DIRS = ["东", "南", "西", "北"];
  const toast = PlanSvg.toast;
  const esc = PlanUtil.esc;
  const escAttr = PlanUtil.escAttr;

  PlanNav.mount("plans");

  function dirOptions(cur) {
    return DIRS.map(function (d) {
      return '<option value="' + d + '"' + (d === cur ? " selected" : "") + ">" + d + "</option>";
    }).join("");
  }

  function captionFrom(c) {
    return "图上" + c.top + " · 下" + c.bottom + " · 左" + c.left + " · 右" + c.right;
  }

  function paint() {
    const cur = PlanApp.activePlan();
    document.getElementById("status").textContent = "当前 · " + cur.name;
    const list = document.getElementById("planList");
    list.innerHTML = PlanApp.listPlans().map(function (p) {
      const active = p.id === cur.id;
      const src = PlanApp.assetUrl(p.image);
      return '<article class="card" data-id="' + escAttr(p.id) + '">' +
        '<img class="plan-thumb" alt="" src="' + escAttr(src) + '" />' +
        '<p class="kicker" style="margin:10px 0 0">' + (p.bundled ? "自带图纸" : "我加的图") + (active ? " · 正在用" : "") + "</p>" +
        '<label class="field"><span>图纸名字</span><input class="fName" value="' + escAttr(p.name) + '" /></label>' +
        '<div class="row" style="flex-wrap:wrap;gap:8px">' +
          '<label class="field" style="flex:1;min-width:70px"><span>上</span><select class="fTop">' + dirOptions(p.compass.top) + "</select></label>" +
          '<label class="field" style="flex:1;min-width:70px"><span>下</span><select class="fBottom">' + dirOptions(p.compass.bottom) + "</select></label>" +
          '<label class="field" style="flex:1;min-width:70px"><span>左</span><select class="fLeft">' + dirOptions(p.compass.left) + "</select></label>" +
          '<label class="field" style="flex:1;min-width:70px"><span>右</span><select class="fRight">' + dirOptions(p.compass.right) + "</select></label>" +
        "</div>" +
        '<label class="field"><span>底图深浅（浅一点好看清点）</span><input class="fOp" type="range" min="0.35" max="1" step="0.05" value="' + p.opacity + '" /></label>' +
        '<div class="actions">' +
          (active ? '<button type="button" class="active" disabled>正在用这张</button>' : '<button type="button" class="btnUse">用作当前图纸</button>') +
          '<button type="button" class="btnSave">记下朝向和名字</button>' +
          (p.bundled ? "" : '<button type="button" class="danger btnDel">删掉这张</button>') +
        "</div>" +
      "</article>";
    }).join("");

    list.querySelectorAll("article").forEach(function (card) {
      const id = card.dataset.id;
      const find = function () { return PlanApp.listPlans().find(function (x) { return x.id === id; }); };
      const useBtn = card.querySelector(".btnUse");
      if (useBtn) useBtn.onclick = function () {
        PlanApp.setActivePlan(id);
        toast("已换成这张图");
        location.reload();
      };
      card.querySelector(".btnSave").onclick = function () {
        const p = find();
        const compass = {
          top: card.querySelector(".fTop").value,
          bottom: card.querySelector(".fBottom").value,
          left: card.querySelector(".fLeft").value,
          right: card.querySelector(".fRight").value,
          caption: ""
        };
        compass.caption = captionFrom(compass);
        const ok = PlanApp.upsertPlan({
          id: p.id,
          name: card.querySelector(".fName").value.trim() || p.name,
          image: p.image,
          w: p.w,
          h: p.h,
          bundled: p.bundled,
          opacity: Number(card.querySelector(".fOp").value),
          compassXY: p.compassXY,
          compass: compass
        });
        toast(ok ? "已记下" : "没存上，可能图太大");
        paint();
        PlanNav.mount("plans");
      };
      const del = card.querySelector(".btnDel");
      if (del) del.onclick = function () {
        if (!confirm("删掉「" + find().name + "」？这张图上的点位和回路也会一起去掉。")) return;
        PlanApp.removePlan(id);
        toast("已删除");
        location.reload();
      };
    });
  }

  document.getElementById("fileAdd").onchange = function (evt) {
    const file = evt.target.files[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      alert("这张图超过 2.5MB，浏览器很可能存不下。请先压缩，或截一张更小的。");
      evt.target.value = "";
      return;
    }
    const img = new Image();
    const reader = new FileReader();
    reader.onload = function () {
      const dataUrl = reader.result;
      img.onload = function () {
        const id = "plan-" + Date.now();
        const compass = {
          top: "东", right: "北", bottom: "西", left: "南",
          caption: "图上东 · 下西 · 左南 · 右北（可改）"
        };
        const name = (file.name || "新图纸").replace(/\.[^.]+$/, "");
        const ok = PlanApp.upsertPlan({
          id: id,
          name: name,
          image: dataUrl,
          w: img.naturalWidth || 1824,
          h: img.naturalHeight || 1221,
          bundled: false,
          opacity: 1,
          compassXY: [108, 215],
          compass: compass
        });
        if (!ok) {
          alert("没存上。多半是浏览器空间不够，换一张更小的图试试。");
        } else {
          PlanApp.setActivePlan(id);
          toast("已加上「" + name + "」，并设为当前图纸");
          location.reload();
        }
      };
      img.onerror = function () { alert("这张图打不开。请用 png 或 jpg。"); };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    evt.target.value = "";
  };

  paint();
});
