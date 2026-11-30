import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * 西北旺 902：按《原始建筑平面图》毫米链建模，不是整块大方盒子。
 * x 南→北，y 东→西。外包络 16820 × 8030，西侧和东侧都有缺角。
 *
 * 东向（图上）开间：1300 + 200 + 4460 + 210 + 1810 + 2180 + 缺口 + 3270 + 飘窗。
 * 东西深：3710（东排）+ 260（承重墙）+ 4060（西排）= 8030。
 * 选料单建筑面积对照：客餐厅 40.26、主卧 23.71、次卧 10.11、多功能 11.79、
 * 厨房 8.24、主卫 4.44、次卫 4.44。套内净面积会略小（不含墙）。
 */
const T = 200;
const I = 120;
const W = 16820;
const H = 8030;

const xBay = 1300;
const xMaster0 = 1500;
const xMaster1 = 5960;
const xMbath0 = 6170;
const xMbath1 = 7980;
const xKit1 = 10160;
const xSecond0 = 12460;
const xBayN = 15730;
const xLivingN = 7120;
const xEntry0 = 10160;

const yMasterW = 3710;
const yLivingE = 3970;
const yMbathW = 2450;
const ySecondW = 2980;
const yStudyE = 3100;
const yWest = 5810;
const ySbathW = 5540;
const yNotch = 900;

const hw = (x0, x1, y, t, k) => [Math.round(x0), Math.round(y - t / 2), Math.round(x1), Math.round(y + t / 2), k];
const vw = (x, y0, y1, t, k) => [Math.round(x - t / 2), Math.round(y0), Math.round(x + t / 2), Math.round(y1), k];
const at = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.round((Math.min(...xs) + Math.max(...xs)) / 2), Math.round((Math.min(...ys) + Math.max(...ys)) / 2)];
};
const areaM2 = (pts) =>
  Math.abs(pts.reduce((a, p, i) => {
    const q = pts[(i + 1) % pts.length];
    return a + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2 / 1e6;

function roundPoly(pts) {
  return pts.map((p) => [Math.round(p[0]), Math.round(p[1])]);
}

const WALLS_RAW = [
  hw(0, xKit1, T / 2, T, "e"),
  vw(xKit1, 0, yNotch, T, "e"),
  hw(xKit1, xSecond0, yNotch, T, "e"),
  vw(xSecond0, 0, yNotch, T, "e"),
  hw(xSecond0, W, T / 2, T, "e"),
  vw(T / 2, 0, H, T, "e"),
  hw(0, xLivingN, H - T / 2, T, "e"),
  vw(xLivingN, yWest, H, T, "e"),
  hw(xLivingN, W, yWest, T, "e"),
  vw(W - T / 2, 0, yWest, T, "e"),
  vw(xBay, T, yMasterW, I, "n"),
  vw(xBay, yLivingE, H - T, I, "n"),
  hw(xMaster0, xKit1, (yMasterW + yLivingE) / 2, 260, "b"),
  vw(xMaster1, T, yMasterW, I, "n"),
  vw(xMbath1, T, yMasterW, I, "n"),
  vw(xKit1, T, ySbathW, I, "n"),
  hw(xMbath0, xMbath1, yMbathW, I, "n"),
  hw(xKit1, xSecond0, yStudyE, I, "n"),
  hw(xSecond0, xBayN, (ySecondW + yStudyE) / 2, I, "n"),
  hw(xEntry0, xSecond0, ySbathW, I, "n"),
  vw(xSecond0, yStudyE, yWest, I, "n"),
  vw(xLivingN, yLivingE, yWest, I, "n")
];

const WINS = [
  [0, 540, T, yMasterW - 200],
  [0, yLivingE + 400, T, H - 580],
  [xSecond0 + 400, 0, xBayN - 200, T],
  [xBayN + 80, 0, W, T],
  [xBayN + 80, yWest - T, W, yWest]
];

function swingDoor({ name, x0, y0, x1, y1, hinge, closed, open, len, entry = false }) {
  return {
    name,
    rect: [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)],
    h: hinge.map(Math.round),
    c: closed,
    o: open,
    len,
    ...(entry ? { entry: true } : {})
  };
}

const entryCx = (xEntry0 + xSecond0) / 2;
const DOORS = [
  swingDoor({
    name: "入户门",
    x0: entryCx - 450,
    y0: yWest - T,
    x1: entryCx + 450,
    y1: yWest,
    hinge: [entryCx + 450, yWest],
    closed: [-1, 0],
    open: [0, -1],
    len: 900,
    entry: true
  }),
  swingDoor({
    name: "主卧门",
    x0: xMaster1 - 980,
    y0: yMasterW,
    x1: xMaster1 - 100,
    y1: yLivingE,
    hinge: [xMaster1 - 100, (yMasterW + yLivingE) / 2],
    closed: [-1, 0],
    open: [0, 1],
    len: 880
  }),
  swingDoor({
    name: "主卫门",
    x0: xMaster1 - I / 2,
    y0: yMbathW - 900,
    x1: xMaster1 + I / 2,
    y1: yMbathW - 120,
    hinge: [xMaster1, yMbathW - 120],
    closed: [0, -1],
    open: [1, 0],
    len: 780
  }),
  swingDoor({
    name: "厨房门",
    x0: xMbath1 + 200,
    y0: yMasterW,
    x1: xMbath1 + 1000,
    y1: yLivingE,
    hinge: [xMbath1 + 200, (yMasterW + yLivingE) / 2],
    closed: [1, 0],
    open: [0, 1],
    len: 800
  }),
  swingDoor({
    name: "次卧门",
    x0: xSecond0 + 200,
    y0: ySecondW,
    x1: xSecond0 + 1080,
    y1: yStudyE,
    hinge: [xSecond0 + 200, (ySecondW + yStudyE) / 2],
    closed: [1, 0],
    open: [0, -1],
    len: 880
  }),
  swingDoor({
    name: "次卫门",
    x0: xKit1 + 200,
    y0: ySbathW - I / 2,
    x1: xKit1 + 980,
    y1: ySbathW + I / 2,
    hinge: [xKit1 + 200, ySbathW],
    closed: [1, 0],
    open: [0, 1],
    len: 780
  }),
  swingDoor({
    name: "多功能门",
    x0: xSecond0 - I / 2,
    y0: yStudyE + 200,
    x1: xSecond0 + I / 2,
    y1: yStudyE + 1080,
    hinge: [xSecond0, yStudyE + 200],
    closed: [0, 1],
    open: [1, 0],
    len: 880
  })
];

const SLIDES = [
  { rect: [xBay - I / 2, T + 280, xBay + I / 2, yMasterW - 200], v: true },
  { rect: [xBay - I / 2, yLivingE + 280, xBay + I / 2, H - T - 200], v: true }
];

function subtractRect(w, hole) {
  const [ax0, ay0, ax1, ay1, k] = w;
  const [bx0, by0, bx1, by1] = hole;
  const ix0 = Math.max(ax0, bx0);
  const iy0 = Math.max(ay0, by0);
  const ix1 = Math.min(ax1, bx1);
  const iy1 = Math.min(ay1, by1);
  if (ix1 - ix0 < 8 || iy1 - iy0 < 8) return [w];
  const parts = [];
  if (ix0 - ax0 > 8) parts.push([ax0, ay0, ix0, ay1, k]);
  if (ax1 - ix1 > 8) parts.push([ix1, ay0, ax1, ay1, k]);
  if (iy0 - ay0 > 8) parts.push([ix0, ay0, ix1, iy0, k]);
  if (ay1 - iy1 > 8) parts.push([ix0, iy1, ix1, ay1, k]);
  return parts;
}

function splitWalls(walls, holes) {
  let out = walls;
  for (const hole of holes) {
    const next = [];
    for (const w of out) next.push(...subtractRect(w, hole));
    out = next;
  }
  return out;
}

const WALLS = splitWalls(WALLS_RAW, [
  ...DOORS.map((d) => d.rect),
  ...SLIDES.map((s) => s.rect),
  ...WINS
]);

const rooms = [
  {
    id: "bayS",
    name: "休闲阳台",
    counted: false,
    mat: "walnut",
    poly: roundPoly([
      [T, T],
      [xBay - I / 2, T],
      [xBay - I / 2, yMasterW],
      [T, yMasterW]
    ])
  },
  {
    id: "master",
    name: "主卧",
    mat: "wood",
    poly: roundPoly([
      [xMaster0, T],
      [xMaster1 - I / 2, T],
      [xMaster1 - I / 2, yMasterW],
      [xMaster0, yMasterW]
    ])
  },
  {
    id: "mbath",
    name: "主卫",
    mat: "antislip",
    poly: roundPoly([
      [xMbath0, T],
      [xMbath1 - I / 2, T],
      [xMbath1 - I / 2, yMbathW - I / 2],
      [xMbath0, yMbathW - I / 2]
    ])
  },
  {
    id: "kitchen",
    name: "厨房",
    mat: "tile600",
    poly: roundPoly([
      [xMbath1 + I / 2, T],
      [xKit1 - I / 2, T],
      [xKit1 - I / 2, yMasterW],
      [xMbath1 + I / 2, yMasterW]
    ])
  },
  {
    id: "second",
    name: "次卧",
    mat: "wood",
    poly: roundPoly([
      [xSecond0, T],
      [W - T, T],
      [W - T, 880],
      [xBayN, 880],
      [xBayN, ySecondW],
      [xSecond0, ySecondW]
    ])
  },
  {
    id: "bayL",
    name: "厅阳台",
    counted: false,
    mat: "walnut",
    poly: roundPoly([
      [T, yLivingE],
      [xBay - I / 2, yLivingE],
      [xBay - I / 2, H - T],
      [T, H - T]
    ])
  },
  {
    id: "living",
    name: "客餐厅",
    mat: "tile800",
    poly: roundPoly([
      [xMaster0, yLivingE],
      [xMbath0, yLivingE],
      [xMbath0, yMbathW + I / 2],
      [xMbath1, yMbathW + I / 2],
      [xMbath1, yLivingE],
      [xKit1, yLivingE],
      [xKit1, yWest - I / 2],
      [xLivingN, yWest - I / 2],
      [xLivingN, H - T],
      [xMaster0, H - T]
    ])
  },
  {
    id: "sbath",
    name: "次卫",
    mat: "antislip",
    poly: roundPoly([
      [xKit1 + I / 2, yStudyE],
      [xKit1 + 1820, yStudyE],
      [xKit1 + 1820, ySbathW - I / 2],
      [xKit1 + I / 2, ySbathW - I / 2]
    ])
  },
  {
    id: "entry",
    name: "玄关",
    mat: "tile800",
    poly: roundPoly([
      [xKit1 + 1820 + I / 2, yStudyE],
      [xSecond0 - I / 2, yStudyE],
      [xSecond0 - I / 2, yWest - I / 2],
      [xKit1 + I / 2, yWest - I / 2],
      [xKit1 + I / 2, ySbathW + I / 2],
      [xKit1 + 1820 + I / 2, ySbathW + I / 2]
    ])
  },
  {
    id: "study",
    name: "多功能",
    mat: "wood",
    poly: roundPoly([
      [xSecond0, yStudyE],
      [W - T, yStudyE],
      [W - T, yWest - I / 2],
      [xSecond0, yWest - I / 2]
    ])
  }
];

rooms.forEach((r) => {
  r.at = at(r.poly);
  r.area = areaM2(r.poly);
});

const OFFICIAL = {
  客餐厅: 40.26,
  主卧: 23.71,
  次卧: 10.11,
  多功能: 11.79,
  厨房: 8.24,
  主卫: 4.44,
  次卫: 4.44
};

const U702 = "#c9c4bb";
const H1714 = "#8a6a4a";
const byId = Object.fromEntries(rooms.map((r) => [r.id, r]));

function cab(name, cx, cy, w, d, rot, color) {
  return { type: "wardrobe", name, cx: Math.round(cx), cy: Math.round(cy), w, d, rot, color };
}

const furniture = [
  cab("主卧衣柜", byId.master.at[0] + 900, yMasterW - 500, 600, 1425, 90, U702),
  cab("主卧衣帽间", xMaster1 - 1100, T + 400, 2185, 600, 0, U702),
  cab("主卧阳台柜", (T + xBay) / 2, byId.bayS.at[1], 600, 1060, 90, H1714),
  cab("次卧衣柜", xBayN - 400, byId.second.at[1], 600, 1620, 90, U702),
  cab("书房衣柜", xBayN - 400, byId.study.at[1] - 200, 600, 1142, 90, U702),
  cab("客厅阳台储物", (T + xBay) / 2, byId.bayL.at[1], 600, 1070, 90, H1714),
  cab("家政柜", xBayN + 400, yWest - 400, 600, 412, 90, U702),
  cab("餐边柜", xMbath1 + 400, yWest - 450, 1100, 400, 0, H1714),
  cab("门厅柜", byId.entry.at[0], yWest - 250, 960, 400, 0, U702),
  { type: "bed", name: "双人床 1.8m", cx: byId.master.at[0] - 200, cy: byId.master.at[1] - 200, w: 1800, d: 2000, rot: 0 },
  { type: "nightstand", name: "床头柜", cx: byId.master.at[0] - 1100, cy: T + 700, w: 450, d: 400, rot: 0 },
  { type: "nightstand", name: "床头柜", cx: byId.master.at[0] + 700, cy: T + 700, w: 450, d: 400, rot: 0 },
  { type: "bed", name: "双人床 1.5m", cx: byId.second.at[0], cy: byId.second.at[1], w: 1500, d: 2000, rot: 90 },
  { type: "desk", name: "长书桌", cx: byId.study.at[0] - 200, cy: byId.study.at[1] - 400, w: 1600, d: 700, rot: 0 },
  { type: "officechair", name: "办公椅", cx: byId.study.at[0] - 200, cy: byId.study.at[1] + 200, w: 620, d: 620, rot: 0 },
  { type: "sofa", name: "三人沙发", cx: (xMaster0 + xLivingN) / 2 - 400, cy: H - T - 900, w: 2400, d: 900, rot: 180 },
  { type: "tvstand", name: "电视柜", cx: (xMaster0 + xLivingN) / 2 - 400, cy: yLivingE + 280, w: 2400, d: 400, rot: 0 },
  { type: "coffeetable", name: "茶几", cx: (xMaster0 + xLivingN) / 2 - 400, cy: byId.living.at[1] + 400, w: 1300, d: 650, rot: 0 },
  { type: "table", name: "餐桌", cx: xMbath1 + 200, cy: (yLivingE + yWest) / 2, w: 1400, d: 800, rot: 0 },
  { type: "counter", name: "橱柜台面", cx: byId.kitchen.at[0], cy: yMasterW - 350, w: 2000, d: 600, rot: 0 },
  { type: "fridge", name: "冰箱", cx: xMbath1 + 350, cy: yMasterW - 400, w: 700, d: 700, rot: 0 },
  { type: "toilet", name: "马桶", cx: xMbath0 + 350, cy: byId.mbath.at[1], w: 400, d: 700, rot: 0 },
  { type: "shower", name: "淋浴房", cx: xMbath1 - 500, cy: byId.mbath.at[1], w: 900, d: 900, rot: 0 },
  { type: "vanity", name: "浴室柜", cx: byId.mbath.at[0], cy: T + 320, w: 800, d: 500, rot: 0 },
  { type: "toilet", name: "马桶", cx: xKit1 + 400, cy: byId.sbath.at[1], w: 400, d: 700, rot: 0 },
  { type: "shower", name: "淋浴房", cx: xKit1 + 1400, cy: byId.sbath.at[1], w: 900, d: 900, rot: 0 }
];

const CEILING_LIGHTS = [
  [...byId.living.at, "down"],
  [xMbath1 + 200, (yLivingE + yWest) / 2, "down"],
  [...byId.master.at, "down"],
  [...byId.second.at, "down"],
  [...byId.study.at, "down"],
  [...byId.kitchen.at, "down"],
  [...byId.entry.at, "down"],
  [...byId.mbath.at, "down"],
  [...byId.sbath.at, "down"]
];

const arr = (a) => JSON.stringify(a);
const roomJs = rooms
  .map(
    (r) =>
      `  {id:'${r.id}', name:'${r.name}', poly:${arr(r.poly)}, mat:'${r.mat}', at:${arr(r.at)}${r.counted === false ? ", counted:false" : ""}}`
  )
  .join(",\n");
const wallJs = WALLS.map((w) => `  ${arr(w)}`).join(",\n");
const winJs = WINS.map((w) => `  ${arr(w)}`).join(",\n");
const doorJs = DOORS.map((d) => {
  const extra = d.entry ? ",entry:true" : "";
  return `  {name:'${d.name}',rect:${arr(d.rect)},h:${arr(d.h)},c:${arr(d.c)},o:${arr(d.o)},len:${d.len}${extra}}`;
}).join(",\n");
const slideJs = SLIDES.map((s) => `  {rect:${arr(s.rect)},v:true}`).join(",\n");
const lightJs = CEILING_LIGHTS.map((L) => `  [${Math.round(L[0])}, ${Math.round(L[1])}, '${L[2]}']`).join(",\n");
const furnLines = furniture.map((f) => {
  const color = f.color ? `,'${f.color}'` : "";
  return `  F('${f.type}','${f.name}',${f.cx},${f.cy},${f.w},${f.d},${f.rot}${color})`;
});

const js = `/* ============================================================
 *  户型数据 · 西北旺 902（博洛尼）
 *  单位 mm。x 南→北，y 东→西。按原始建筑平面图毫米链，西侧缺角。
 *  入户在玄关西墙（凹口），向东平开。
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
const CEILING_LIGHTS = [
${lightJs}
];
const ROOMS = [
${roomJs}
];
`;

const furnJs = `function defaultFurniture(){ return [
${furnLines.join(",\n")}
];}`;

const meta = {
  width: W,
  height: H,
  bounds: { x: -600, y: -600, w: W + 1200, h: H + 2370 }
};

const dir = path.dirname(fileURLToPath(import.meta.url));
fs.writeFileSync(path.join(dir, "nw-902.fragment.js"), js + "\n" + furnJs + "\n");
fs.writeFileSync(path.join(dir, "nw-902.meta.json"), JSON.stringify(meta, null, 2));

console.log("套内净面积（不含墙）vs 选料单建筑面积");
console.log("房间".padEnd(8), "净m²".padStart(8), "选料单".padStart(8));
for (const r of rooms) {
  const off = OFFICIAL[r.name];
  const mark = r.counted === false ? "*" : "";
  console.log(
    (r.name + mark).padEnd(10),
    r.area.toFixed(2).padStart(8),
    (off ? off.toFixed(2) : "—").padStart(8)
  );
}
const inner = rooms.filter((r) => r.counted !== false).reduce((a, r) => a + r.area, 0);
console.log("合计套内", inner.toFixed(2), "  选料单七室", Object.values(OFFICIAL).reduce((a, b) => a + b, 0).toFixed(2));
console.log("walls", WALLS.length);
