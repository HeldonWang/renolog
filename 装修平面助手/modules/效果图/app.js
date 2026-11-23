PlanApp.ready.then(function () {
  const esc = PlanUtil.esc;
  const escAttr = PlanUtil.escAttr;
  const toast = PlanSvg.toast;

  PlanNav.mount("renders");

  let data = { versions: [] };
  let verId = "";
  let room = "全部";
  let shown = [];
  let idx = 0;

  function currentVer() {
    return data.versions.find(function (v) { return v.id === verId; }) || data.versions[0];
  }

  function photos() {
    const v = currentVer();
    const list = (v && v.photos) || [];
    if (room === "全部") return list.slice();
    return list.filter(function (p) { return p.room === room; });
  }

  function roomsOf(list) {
    const seen = {};
    const out = ["全部"];
    list.forEach(function (p) {
      if (p.room && !seen[p.room]) {
        seen[p.room] = 1;
        out.push(p.room);
      }
    });
    return out;
  }

  function paint() {
    const v = currentVer();
    const all = (v && v.photos) || [];
    shown = photos();
    const verBar = document.getElementById("verBar");
    verBar.innerHTML = data.versions.map(function (x) {
      return '<button type="button" data-ver="' + escAttr(x.id) + '"' +
        (x.id === (v && v.id) ? ' class="active"' : "") + ">" +
        esc(x.label) + " · " + x.count + "</button>";
    }).join("");
    verBar.querySelectorAll("button").forEach(function (b) {
      b.onclick = function () {
        verId = b.getAttribute("data-ver");
        room = "全部";
        paint();
      };
    });
    const roomBar = document.getElementById("roomBar");
    roomBar.innerHTML = roomsOf(all).map(function (r) {
      return '<button type="button" data-room="' + escAttr(r) + '"' +
        (r === room ? ' class="active"' : "") + ">" + esc(r) + "</button>";
    }).join("");
    roomBar.querySelectorAll("button").forEach(function (b) {
      b.onclick = function () {
        room = b.getAttribute("data-room");
        paint();
      };
    });
    const grid = document.getElementById("grid");
    if (!shown.length) {
      grid.innerHTML = '<p class="hint" style="padding:0">这一版还没有图，或这个房间还没出效果图。</p>';
      document.getElementById("status").textContent = (v && v.label) || "效果图";
      return;
    }
    grid.innerHTML = shown.map(function (p, i) {
      return '<button type="button" class="rend-card" data-i="' + i + '">' +
        '<img alt="' + escAttr(p.room) + '" src="' + escAttr(p.url) + '" />' +
        "<span>" + esc(p.room) + "</span></button>";
    }).join("");
    grid.querySelectorAll(".rend-card").forEach(function (card) {
      card.onclick = function () { openBox(Number(card.getAttribute("data-i"))); };
    });
    document.getElementById("status").textContent = v.label + " · " + shown.length + " 张";
    document.getElementById("hint").textContent = "点图放大。左右键翻页，Esc 关掉。";
  }

  function openBox(i) {
    idx = i;
    const p = shown[idx];
    if (!p) return;
    const box = document.getElementById("lightbox");
    box.hidden = false;
    document.getElementById("lbImg").src = p.url;
    document.getElementById("lbCap").textContent = (currentVer() && currentVer().label ? currentVer().label + " · " : "") + p.room;
  }

  function closeBox() {
    document.getElementById("lightbox").hidden = true;
    document.getElementById("lbImg").src = "";
  }

  function step(dir) {
    if (!shown.length) return;
    idx = (idx + dir + shown.length) % shown.length;
    openBox(idx);
  }

  document.getElementById("lbClose").onclick = closeBox;
  document.getElementById("lbPrev").onclick = function () { step(-1); };
  document.getElementById("lbNext").onclick = function () { step(1); };
  document.getElementById("lightbox").addEventListener("click", function (evt) {
    if (evt.target.id === "lightbox") closeBox();
  });
  document.addEventListener("keydown", function (evt) {
    const box = document.getElementById("lightbox");
    if (box.hidden) return;
    if (evt.key === "Escape") closeBox();
    if (evt.key === "ArrowLeft") step(-1);
    if (evt.key === "ArrowRight") step(1);
  });

  function loadList() {
    if (location.protocol === "file:") {
      document.getElementById("hint").textContent = "请关掉这个窗口，双击「启动工作台」，才能看到效果图。";
      document.getElementById("grid").innerHTML = "";
      return;
    }
    fetch("/api/renders", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("bad");
      return r.json();
    }).then(function (obj) {
      data = obj || { versions: [] };
      if (!data.versions.length) {
        document.getElementById("hint").textContent = "还没读到效果图。图应放在「博洛尼 / 效果图」文件夹里。";
        return;
      }
      verId = data.versions[0].id;
      paint();
    }).catch(function () {
      toast("效果图没读到。请确认已经用「启动工作台」打开。");
    });
  }

  loadList();
});
