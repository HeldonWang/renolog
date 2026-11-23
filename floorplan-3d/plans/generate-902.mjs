import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** 西北旺 902 → floorplan-3d millimetre data. Isotropic scale from 主卧开间 4460 mm. */
const SX = 4460 / 480;
const SY = SX;
const X0 = 240, Y0 = 300, T = 200;

const toX = (px) => Math.round((px - X0) * SX);
const toY = (py) => Math.round((py - Y0) * SY);

const BOXES = [
  { id: "bayS", name: "休闲阳台", x1: 240, y1: 300, x2: 430, y2: 640, mat: "walnut" },
  { id: "bayL", name: "厅阳台", x1: 240, y1: 700, x2: 430, y2: 1020, mat: "walnut" },
  { id: "master", name: "主卧", x1: 420, y1: 300, x2: 900, y2: 660, mat: "wood" },
  { id: "mbath", name: "主卫", x1: 860, y1: 350, x2: 1140, y2: 610, mat: "antislip" },
  { id: "kitchen", name: "厨房", x1: 1140, y1: 350, x2: 1380, y2: 630, mat: "tile600" },
  { id: "second", name: "次卧", x1: 1360, y1: 300, x2: 1780, y2: 650, mat: "wood" },
  { id: "sbath", name: "次卫", x1: 1140, y1: 640, x2: 1380, y2: 890, mat: "antislip" },
  { id: "entry", name: "玄关", x1: 1080, y1: 910, x2: 1420, y2: 1140, mat: "tile800" },
  { id: "study", name: "多功能", x1: 1360, y1: 650, x2: 1780, y2: 1020, mat: "wood" },
  { id: "living", name: "客餐厅", x1: 420, y1: 660, x2: 1140, y2: 960, mat: "tile800" }
];

const rooms = BOXES.map((b) => {
  const x0 = toX(b.x1), y0 = toY(b.y1), x1 = toX(b.x2), y1 = toY(b.y2);
  return {
    id: b.id, name: b.name, mat: b.mat,
    poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
    at: [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)],
    x0, y0, x1, y1
  };
});

const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const edges = new Map();
function addEdge(ax, ay, bx, by) {
  const k = key(`${ax},${ay}`, `${bx},${by}`);
  if (!edges.has(k)) edges.set(k, { ax, ay, bx, by, n: 0 });
  edges.get(k).n += 1;
}
for (const r of rooms) {
  addEdge(r.x0, r.y0, r.x1, r.y0);
  addEdge(r.x1, r.y0, r.x1, r.y1);
  addEdge(r.x1, r.y1, r.x0, r.y1);
  addEdge(r.x0, r.y1, r.x0, r.y0);
}

const WALLS = [];
for (const e of edges.values()) {
  const horiz = e.ay === e.by;
  const exterior = e.n === 1;
  const kind = exterior ? "e" : "n";
  const t = exterior ? T : 120;
  if (horiz) {
    const y = e.ay;
    WALLS.push([Math.min(e.ax, e.bx), y - t / 2, Math.max(e.ax, e.bx), y + t / 2, kind]);
  } else {
    const x = e.ax;
    WALLS.push([x - t / 2, Math.min(e.ay, e.by), x + t / 2, Math.max(e.ay, e.by), kind]);
  }
}

const mmOf = (px, py) => [toX(px), toY(py)];
const WINS = [
  [250, 380, 250, 560],
  [250, 760, 250, 960],
  [1500, 320, 1720, 320],
  [1500, 980, 1720, 980]
].map(([x0, y0, x1, y1]) => {
  const a = mmOf(x0, y0), b = mmOf(x1, y1);
  const horiz = Math.abs(a[1] - b[1]) < Math.abs(a[0] - b[0]);
  if (horiz) {
    const y = Math.round((a[1] + b[1]) / 2);
    return [Math.min(a[0], b[0]), y - 90, Math.max(a[0], b[0]), y + 90];
  }
  const x = Math.round((a[0] + b[0]) / 2);
  return [x - 90, Math.min(a[1], b[1]), x + 90, Math.max(a[1], b[1])];
});

function doorAt(name, px, py, along, len, extra = {}) {
  const [cx, cy] = mmOf(px, py);
  const half = Math.round(len / 2);
  if (along === "h") {
    return { name, rect: [cx - 60, cy - half, cx + 60, cy + half], h: [cx - 60, cy + half], c: [0, -1], o: [-1, 0], len, ...extra };
  }
  return { name, rect: [cx - half, cy - 60, cx + half, cy + 60], h: [cx + half, cy - 60], c: [-1, 0], o: [0, 1], len, ...extra };
}

const DOORS = [
  doorAt("入户门", 1210, 1080, "h", 900, { entry: true }),
  doorAt("主卧门", 860, 655, "v", 880),
  doorAt("主卫门", 945, 620, "v", 780),
  doorAt("厨房门", 1188, 640, "v", 800),
  doorAt("次卧门", 1365, 648, "h", 880),
  doorAt("次卫门", 1228, 868, "h", 780),
  doorAt("多功能门", 1370, 720, "h", 880)
];

function slide(px0, py0, px1, py1) {
  const a = mmOf(px0, py0), b = mmOf(px1, py1);
  return {
    rect: [Math.min(a[0], b[0]) - 40, Math.min(a[1], b[1]), Math.max(a[0], b[0]) + 40, Math.max(a[1], b[1])],
    v: true
  };
}
const SLIDES = [slide(415, 470, 430, 620), slide(415, 760, 430, 980)];

const CABS = [
  { name: "主卧衣柜", x: 700, y: 330, wMm: 1425, dMm: 600, rot: 90 },
  { name: "主卧衣帽间", x: 780, y: 360, wMm: 2185, dMm: 600, rot: 0 },
  { name: "主卧阳台柜", x: 255, y: 380, wMm: 1060, dMm: 600, rot: 90 },
  { name: "次卧衣柜", x: 1400, y: 340, wMm: 1620, dMm: 600, rot: 90 },
  { name: "书房衣柜", x: 1420, y: 700, wMm: 1142, dMm: 600, rot: 90 },
  { name: "客厅阳台储物", x: 260, y: 780, wMm: 1070, dMm: 600, rot: 90 },
  { name: "家政柜", x: 1620, y: 900, wMm: 412, dMm: 600, rot: 90 },
  { name: "餐边柜", x: 920, y: 820, wMm: 1100, dMm: 400, rot: 0 },
  { name: "门厅柜", x: 1160, y: 960, wMm: 960, dMm: 400, rot: 0 }
];

function cabCenter(cab) {
  const pw = cab.rot % 180 === 0 ? cab.wMm / SX : cab.dMm / SX;
  const ph = cab.rot % 180 === 0 ? cab.dMm / SY : cab.wMm / SY;
  return {
    name: cab.name,
    cx: toX(cab.x + pw / 2),
    cy: toY(cab.y + ph / 2),
    w: cab.rot % 180 === 0 ? cab.wMm : cab.dMm,
    d: cab.rot % 180 === 0 ? cab.dMm : cab.wMm,
    rot: cab.rot
  };
}

const byId = Object.fromEntries(rooms.map((r) => [r.id, r]));
const extra = [
  { type: "bed", name: "双人床 1.8m", cx: byId.master.at[0], cy: byId.master.at[1], w: 1800, d: 2000, rot: 0 },
  { type: "nightstand", name: "床头柜", cx: byId.master.at[0] - 1100, cy: byId.master.at[1] - 800, w: 450, d: 400, rot: 0 },
  { type: "nightstand", name: "床头柜", cx: byId.master.at[0] + 1100, cy: byId.master.at[1] - 800, w: 450, d: 400, rot: 0 },
  { type: "bed", name: "双人床 1.5m", cx: byId.second.at[0], cy: byId.second.at[1], w: 1500, d: 2000, rot: 90 },
  { type: "desk", name: "长书桌", cx: byId.study.at[0], cy: byId.study.at[1] - 500, w: 1600, d: 700, rot: 0 },
  { type: "officechair", name: "办公椅", cx: byId.study.at[0], cy: byId.study.at[1] + 250, w: 620, d: 620, rot: 0 },
  { type: "sofa", name: "三人沙发", cx: byId.living.at[0] - 500, cy: byId.living.at[1] + 250, w: 2400, d: 900, rot: 180 },
  { type: "tvstand", name: "电视柜", cx: byId.living.at[0] - 500, cy: byId.living.at[1] - 800, w: 2400, d: 400, rot: 0 },
  { type: "coffeetable", name: "茶几", cx: byId.living.at[0] - 500, cy: byId.living.at[1] - 200, w: 1300, d: 650, rot: 0 },
  { type: "table", name: "餐桌", cx: byId.living.at[0] + 1100, cy: byId.living.at[1], w: 1400, d: 800, rot: 0 },
  { type: "counter", name: "橱柜台面", cx: byId.kitchen.at[0], cy: byId.kitchen.y1 - 300, w: 2200, d: 600, rot: 0 },
  { type: "fridge", name: "冰箱", cx: byId.kitchen.x0 + 350, cy: byId.kitchen.y1 - 350, w: 700, d: 700, rot: 0 },
  { type: "toilet", name: "马桶", cx: byId.mbath.at[0] - 500, cy: byId.mbath.at[1], w: 400, d: 700, rot: 0 },
  { type: "shower", name: "淋浴房", cx: byId.mbath.at[0] + 450, cy: byId.mbath.at[1], w: 900, d: 900, rot: 0 },
  { type: "vanity", name: "浴室柜", cx: byId.mbath.at[0], cy: byId.mbath.y0 + 280, w: 800, d: 500, rot: 0 },
  { type: "toilet", name: "马桶", cx: byId.sbath.at[0] - 400, cy: byId.sbath.at[1], w: 400, d: 700, rot: 0 },
  { type: "shower", name: "淋浴房", cx: byId.sbath.at[0] + 400, cy: byId.sbath.at[1], w: 900, d: 900, rot: 0 }
];

const xs = rooms.flatMap((r) => [r.x0, r.x1]);
const ys = rooms.flatMap((r) => [r.y0, r.y1]);
const minX = Math.min(...xs), maxX = Math.max(...xs);
const minY = Math.min(...ys), maxY = Math.max(...ys);

function arr(a) {
  return JSON.stringify(a);
}

const roomJs = rooms.map((r) =>
  `  {id:'${r.id}', name:'${r.name}', poly:${arr(r.poly)}, mat:'${r.mat}', at:${arr(r.at)}}`
).join(",\n");

const wallJs = WALLS.map((w) => `  ${arr(w)}`).join(",\n");
const winJs = WINS.map((w) => `  ${arr(w)}`).join(",\n");
const doorJs = DOORS.map((d) => {
  const extra = d.entry ? ",entry:true" : "";
  return `  {name:'${d.name}',rect:${arr(d.rect)},h:${arr(d.h)},c:${arr(d.c)},o:${arr(d.o)},len:${d.len}${extra}}`;
}).join(",\n");
const slideJs = SLIDES.map((s) => `  {rect:${arr(s.rect)},v:true}`).join(",\n");

const furnLines = [
  ...CABS.map((c) => {
    const p = cabCenter(c);
    return `  F('wardrobe','${p.name}',${p.cx},${p.cy},${p.w},${p.d},${p.rot})`;
  }),
  ...extra.map((f) => `  F('${f.type}','${f.name}',${f.cx},${f.cy},${f.w},${f.d},${f.rot})`)
];

const js = `/* ============================================================
 *  户型数据 · 西北旺 902（博洛尼）
 *  单位 mm。比例按主卧开间 4460 mm（点位图 480 px）各向同尺。
 *  图幅约定：左南、右北、上东、下西。原点 = 南阳台外皮 / 东墙外皮。
 *  上游工具：https://github.com/wy51ai/floorplan-3d
 * ============================================================ */
const WALLS = [
${wallJs}
];
const WINS = [
${winJs}
];
const DOORS = [
${doorJs}
];
const SLIDES = [
${slideJs}
];
const R = (x0,y0,x1,y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const ROOMS = [
${roomJs}
];
`;

const furnJs = `function defaultFurniture(){ return [
${furnLines.join(",\n")}
];}`;

const meta = {
  minX, maxX, minY, maxY,
  width: maxX - minX,
  height: maxY - minY,
  bounds: { x: minX - 800, y: minY - 800, w: maxX - minX + 1600, h: maxY - minY + 1600 }
};

const dir = path.dirname(fileURLToPath(import.meta.url));
fs.writeFileSync(path.join(dir, "nw-902.fragment.js"), js + "\n" + furnJs + "\n");
fs.writeFileSync(path.join(dir, "nw-902.meta.json"), JSON.stringify(meta, null, 2));
console.log(meta);
console.log("rooms", rooms.map((r) => `${r.name} ${r.x1 - r.x0}x${r.y1 - r.y0}`).join(" | "));
