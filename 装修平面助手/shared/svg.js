(function (root) {
  const NS = "http://www.w3.org/2000/svg";

  function el(name, attrs, text) {
    const n = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(function (kv) {
      if (kv[1] != null) n.setAttribute(kv[0], kv[1]);
    });
    if (text != null) n.textContent = text;
    return n;
  }

  function appendBulb(g, fill, dashed) {
    const glass = el("path", {
      class: "mark",
      d: "M0,-11 C-6.2,-11 -7,-3.2 -3.1,1.8 L-2.4,5.2 h4.8 L3.1,1.8 C7,-3.2 6.2,-11 0,-11Z",
      fill: dashed ? "none" : fill,
      stroke: fill,
      "stroke-width": dashed ? "1.8" : "0.7"
    });
    if (dashed) glass.setAttribute("stroke-dasharray", "2.5 2");
    g.appendChild(glass);
    g.appendChild(el("rect", { x: "-2.1", y: "5.1", width: "4.2", height: "2.8", rx: "0.5", fill: dashed ? "none" : fill, stroke: fill, "stroke-width": dashed ? "1.4" : "0" }));
    g.appendChild(el("rect", { x: "-1.5", y: "8.2", width: "3", height: "1.3", rx: "0.2", fill: dashed ? "none" : fill, stroke: fill, "stroke-width": dashed ? "1.2" : "0" }));
    g.appendChild(el("path", {
      d: "M-9.2,-6.2 L-6.6,-4.6 M9.2,-6.2 L6.6,-4.6 M0,-16.2 L0,-13.4",
      fill: "none", stroke: fill, "stroke-width": "1.5", "stroke-linecap": "round", opacity: "0.95"
    }));
  }

  function appendDot(g, t, d) {
    const dumb = d && d.intel === false;
    const dashed = !!t.dash || dumb;
    if (dashed) {
      g.appendChild(el("circle", { class: "mark", r: String(t.r || 9), fill: "none", stroke: t.fill || "#8d867b", "stroke-width": "2", "stroke-dasharray": "3 2" }));
      if (t.g) g.appendChild(el("text", { class: "glyph", y: "4", fill: t.fill || "#8d867b" }, t.g));
    } else {
      g.appendChild(el("circle", { class: "mark", r: String(t.r || 12), fill: t.fill }));
      if (t.g) g.appendChild(el("text", { class: "glyph", y: "4" }, t.g));
    }
  }

  function dashFor(thick) {
    const t = Math.max(2, Number(thick) || 4);
    return Math.max(5, t * 1.5) + " " + Math.max(4, t * 0.9);
  }

  function lineGeom(d) {
    const len = Math.max(36, Number(d.len) || 180);
    const rot = (Number(d.rot) || 0) * Math.PI / 180;
    const hx = Math.cos(rot) * len / 2;
    const hy = Math.sin(rot) * len / 2;
    const thick = Math.max(2, Number(d.thick) || 6);
    return { len: len, rot: rot, hx: hx, hy: hy, thick: thick };
  }

  function boxGeom(d) {
    const w = Math.max(48, Number(d.len) || 160);
    const h = Math.max(48, Number(d.hei) || Number(d.len) || 160);
    const thick = Math.max(2, Number(d.thick) || 4);
    return { w: w, h: h, hx: w / 2, hy: h / 2, thick: thick };
  }

  function applyLineGeom(node, d) {
    const g = lineGeom(d);
    const lines = node.querySelectorAll(".strip-body, .strip-hit");
    for (let i = 0; i < lines.length; i++) {
      lines[i].setAttribute("x1", String(-g.hx));
      lines[i].setAttribute("y1", String(-g.hy));
      lines[i].setAttribute("x2", String(g.hx));
      lines[i].setAttribute("y2", String(g.hy));
    }
    const body = node.querySelector(".strip-body");
    if (body) {
      body.setAttribute("stroke-width", String(g.thick));
      body.setAttribute("stroke-dasharray", dashFor(g.thick));
    }
    const ha = node.querySelector('[data-end="a"]');
    const hb = node.querySelector('[data-end="b"]');
    if (ha) { ha.setAttribute("cx", String(-g.hx)); ha.setAttribute("cy", String(-g.hy)); }
    if (hb) { hb.setAttribute("cx", String(g.hx)); hb.setAttribute("cy", String(g.hy)); }
  }

  function applyBoxGeom(node, d) {
    const g = boxGeom(d);
    const rects = node.querySelectorAll(".strip-body, .strip-hit");
    for (let i = 0; i < rects.length; i++) {
      rects[i].setAttribute("x", String(-g.hx));
      rects[i].setAttribute("y", String(-g.hy));
      rects[i].setAttribute("width", String(g.w));
      rects[i].setAttribute("height", String(g.h));
    }
    const body = node.querySelector(".strip-body");
    if (body) {
      body.setAttribute("stroke-width", String(g.thick));
      body.setAttribute("stroke-dasharray", dashFor(g.thick));
    }
    const corners = { nw: [-g.hx, -g.hy], ne: [g.hx, -g.hy], sw: [-g.hx, g.hy], se: [g.hx, g.hy] };
    Object.keys(corners).forEach(function (k) {
      const n = node.querySelector('[data-end="' + k + '"]');
      if (n) {
        n.setAttribute("cx", String(corners[k][0]));
        n.setAttribute("cy", String(corners[k][1]));
      }
    });
    const tag = node.querySelector(".tag");
    if (tag) tag.setAttribute("y", String(g.hy + 16));
  }

  function applyStripGeom(node, d) {
    if (!node || !d) return;
    node.setAttribute("transform", "translate(" + d.x + "," + d.y + ")");
    if (d.type === "strip") applyBoxGeom(node, d);
    else applyLineGeom(node, d);
  }

  function appendLine(g, d, t, opts) {
    const geom = lineGeom(d);
    const dash = dashFor(geom.thick);
    g.appendChild(el("line", {
      class: "strip-hit mark",
      x1: String(-geom.hx), y1: String(-geom.hy), x2: String(geom.hx), y2: String(geom.hy),
      stroke: "transparent", "stroke-width": String(Math.max(18, geom.thick + 12)),
      "stroke-linecap": "round"
    }));
    g.appendChild(el("line", {
      class: "strip-body mark",
      x1: String(-geom.hx), y1: String(-geom.hy), x2: String(geom.hx), y2: String(geom.hy),
      fill: "none", stroke: t.fill || "#c05621",
      "stroke-width": String(geom.thick),
      "stroke-dasharray": dash,
      "stroke-linecap": "round"
    }));
    if (opts && (opts.selected || opts.editHandles)) {
      g.appendChild(el("circle", { class: "shape-handle strip-handle", "data-end": "a", cx: String(-geom.hx), cy: String(-geom.hy), r: "7", fill: "#fbf6ea", stroke: "#1c1914", "stroke-width": "1.4" }));
      g.appendChild(el("circle", { class: "shape-handle strip-handle", "data-end": "b", cx: String(geom.hx), cy: String(geom.hy), r: "7", fill: "#fbf6ea", stroke: "#1c1914", "stroke-width": "1.4" }));
    }
  }

  function appendBox(g, d, t, opts) {
    const geom = boxGeom(d);
    const dash = dashFor(geom.thick);
    g.appendChild(el("rect", {
      class: "strip-hit mark",
      x: String(-geom.hx), y: String(-geom.hy), width: String(geom.w), height: String(geom.h),
      fill: "none", stroke: "transparent", "stroke-width": String(Math.max(18, geom.thick + 12)),
      "pointer-events": "stroke"
    }));
    g.appendChild(el("rect", {
      class: "strip-body mark",
      x: String(-geom.hx), y: String(-geom.hy), width: String(geom.w), height: String(geom.h),
      fill: "none", stroke: t.fill || "#e07a3d",
      "stroke-width": String(geom.thick),
      "stroke-dasharray": dash,
      "stroke-linejoin": "miter",
      "pointer-events": "stroke"
    }));
    if (opts && (opts.selected || opts.editHandles)) {
      const corners = [["nw", -geom.hx, -geom.hy], ["ne", geom.hx, -geom.hy], ["sw", -geom.hx, geom.hy], ["se", geom.hx, geom.hy]];
      corners.forEach(function (c) {
        g.appendChild(el("circle", {
          class: "shape-handle strip-handle box-handle",
          "data-end": c[0], cx: String(c[1]), cy: String(c[2]), r: "7",
          fill: "#fbf6ea", stroke: "#1c1914", "stroke-width": "1.4"
        }));
      });
    }
  }

  function renderDevice(rootEl, d, opts) {
    const t = root.PlanTypes.TYPES[d.type] || root.PlanTypes.TYPES.reserve;
    const selected = opts && opts.selected;
    const lit = opts && opts.lit;
    const shape = t.icon === "strip" ? "is-strip" : t.icon === "line" ? "is-line" : "";
    const dumb = d && d.intel === false;
    const g = el("g", {
      class: ("dot" + (selected ? " selected" : "") + (lit ? " lit" : "") + (shape ? " " + shape : "") + (dumb ? " is-dumb" : "")).trim(),
      "data-id": d.id,
      transform: "translate(" + d.x + "," + d.y + ")"
    });
    if (t.icon === "strip") appendBox(g, d, t, opts);
    else if (t.icon === "line") appendLine(g, d, t, opts);
    else if (t.icon === "bulb") appendBulb(g, t.fill, !!t.dash || dumb);
    else appendDot(g, t, d);
    const tag = (opts && opts.hideTag) ? "" : (d.tag || "");
    if (tag) {
      const w = (opts && opts.w) || 1824;
      let tx = d.x > w * 0.82 ? -8 - tag.length * 11 : (t.icon === "bulb" ? 14 : 16);
      let ty = 4;
      let anchor = "start";
      if (t.icon === "strip") {
        const box = boxGeom(d);
        tx = 0;
        ty = box.hy + 16;
        anchor = "middle";
      } else if (t.icon === "line") {
        tx = 0;
        ty = Math.max(16, (Number(d.thick) || 6) + 14);
        anchor = "middle";
      }
      g.appendChild(el("text", { class: "tag", x: String(tx), y: String(ty), "text-anchor": anchor }, tag));
    }
    rootEl.appendChild(g);
    return g;
  }

  function northSide(compass) {
    if (compass.top === "北") return "top";
    if (compass.right === "北") return "right";
    if (compass.bottom === "北") return "bottom";
    return "left";
  }

  function drawCompass(svg, plan) {
    const xy = plan.compassXY || [108, 215];
    const c = plan.compass || {};
    const side = northSide(c);
    const rust = "#8a3f1c";
    const gray = "#8a8a84";
    const g = el("g", { transform: "translate(" + xy[0] + ", " + xy[1] + ")" });
    g.appendChild(el("circle", { r: "38", fill: "#fbf6ea", stroke: "#c9bfb0", "stroke-width": "1.2" }));
    g.appendChild(el("polygon", { points: "0,-32 6,-10 -6,-10", fill: side === "top" ? rust : gray }));
    g.appendChild(el("polygon", { points: "0,32 5.5,10 -5.5,10", fill: side === "bottom" ? rust : gray }));
    g.appendChild(el("polygon", { points: "-32,0 -10,5.5 -10,-5.5", fill: side === "left" ? rust : gray }));
    g.appendChild(el("polygon", { points: "32,0 10,5.5 10,-5.5", fill: side === "right" ? rust : gray }));
    g.appendChild(el("circle", { r: "3.5", fill: "#1c1914" }));
    g.appendChild(el("text", { class: "compass-label", x: "0", y: "-42", "text-anchor": "middle" }, c.top || "北"));
    g.appendChild(el("text", { class: "compass-label", x: "0", y: "54", "text-anchor": "middle" }, c.bottom || "南"));
    g.appendChild(el("text", { class: "compass-label", x: "-50", y: "5", "text-anchor": "middle" }, c.left || "西"));
    g.appendChild(el("text", { class: "compass-label", x: "50", y: "5", "text-anchor": "middle" }, c.right || "东"));
    svg.appendChild(g);
  }

  function orthoPath(x1, y1, x2, y2, offset) {
    const o = offset || 0;
    const mid = (x1 + x2) / 2 + o;
    return "M" + x1 + " " + y1 + " L" + mid + " " + y1 + " L" + mid + " " + y2 + " L" + x2 + " " + y2;
  }

  function svgXY(evt, svg, w, h) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = pt.matrixTransform(m.inverse());
    return {
      x: Math.max(24, Math.min((w || 1824) - 24, p.x)),
      y: Math.max(24, Math.min((h || 1221) - 24, p.y))
    };
  }

  function fillPlanSvg(svg, plan) {
    svg.setAttribute("viewBox", "0 0 " + plan.w + " " + plan.h);
    svg.setAttribute("aria-label", plan.name);
    svg.innerHTML = "";
    const defs = el("defs", {});
    const filter = el("filter", { id: "glow", x: "-40%", y: "-40%", width: "180%", height: "180%" });
    filter.appendChild(el("feGaussianBlur", { stdDeviation: "2.4", result: "b" }));
    const merge = el("feMerge", {});
    merge.appendChild(el("feMergeNode", { in: "b" }));
    merge.appendChild(el("feMergeNode", { in: "SourceGraphic" }));
    filter.appendChild(merge);
    defs.appendChild(filter);
    svg.appendChild(defs);
    const img = el("image", {
      href: root.PlanApp.assetUrl(plan.image),
      width: String(plan.w),
      height: String(plan.h),
      opacity: String(plan.opacity == null ? 1 : plan.opacity)
    });
    img.setAttributeNS("http://www.w3.org/1999/xlink", "href", root.PlanApp.assetUrl(plan.image));
    svg.appendChild(img);
    drawCompass(svg, plan);
    const wires = el("g", { id: "wires" });
    const tracks = el("g", { id: "tracks" });
    const dots = el("g", { id: "dots" });
    svg.appendChild(wires);
    svg.appendChild(tracks);
    svg.appendChild(dots);
  }

  function toast(msg) {
    const node = document.getElementById("toast");
    if (!node) return;
    node.textContent = msg;
    node.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { node.classList.remove("show"); }, 1600);
  }

  function downloadText(name, text, type) {
    const blob = new Blob([text], { type: type || "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  root.PlanSvg = {
    el: el,
    appendBulb: appendBulb,
    renderDevice: renderDevice,
    applyStripGeom: applyStripGeom,
    stripGeom: lineGeom,
    lineGeom: lineGeom,
    boxGeom: boxGeom,
    drawCompass: drawCompass,
    orthoPath: orthoPath,
    svgXY: svgXY,
    fillPlanSvg: fillPlanSvg,
    toast: toast,
    esc: root.PlanUtil.esc,
    escAttr: root.PlanUtil.escAttr,
    downloadText: downloadText
  };
})(window);
