import { HOME_PRACTICE } from "../knowledge/home-practice.ts";
import { FIXTURE_KIND_LABELS } from "./layers.ts";
import type { FixtureKind } from "../knowledge/fixtures.ts";

export function downlightSpacing(input: { mountingM: number; beamDeg: number }): number {
  const half = (input.beamDeg * Math.PI) / 360;
  return 2 * input.mountingM * Math.tan(half) * HOME_PRACTICE.spacingOverlap;
}

export type LayoutGrid = {
  rows: number;
  cols: number;
  count: number;
  spacingX: number;
  spacingY: number;
  wallOffsetX: number;
  wallOffsetY: number;
};

export function layoutGrid(input: { lengthM: number; widthM: number; maxSpacingM: number }): LayoutGrid {
  const cols = Math.max(1, Math.ceil(input.widthM / input.maxSpacingM));
  const rows = Math.max(1, Math.ceil(input.lengthM / input.maxSpacingM));
  return {
    rows,
    cols,
    count: rows * cols,
    spacingX: input.widthM / cols,
    spacingY: input.lengthM / rows,
    wallOffsetX: input.widthM / cols / 2,
    wallOffsetY: input.lengthM / rows / 2
  };
}

export function layoutForCount(input: {
  lengthM: number;
  widthM: number;
  count: number;
}): LayoutGrid {
  const count = Math.max(1, input.count);
  let rows = Math.max(1, Math.round(Math.sqrt((count * input.lengthM) / input.widthM)));
  let cols = Math.ceil(count / rows);
  while (rows * cols < count) cols += 1;
  return {
    rows,
    cols,
    count,
    spacingX: input.widthM / cols,
    spacingY: input.lengthM / rows,
    wallOffsetX: input.widthM / cols / 2,
    wallOffsetY: input.lengthM / rows / 2
  };
}

export type SchemeMark = {
  kind: FixtureKind;
  count: number;
  meters: number;
  label: string;
};

type Pt = { x: number; y: number };

function gridPts(count: number, inset: number): Pt[] {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 0.5, y: 0.5 }];
  if (count === 2) return [
    { x: 0.5, y: inset },
    { x: 0.5, y: 1 - inset }
  ];
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const pts: Pt[] = [];
  let left = count;
  for (let r = 0; r < rows; r++) {
    const n = Math.min(cols, left);
    left -= n;
    for (let c = 0; c < n; c++) {
      pts.push({
        x: n === 1 ? 0.5 : inset + ((1 - 2 * inset) * (c + 0.5)) / n,
        y: rows === 1 ? 0.5 : inset + ((1 - 2 * inset) * (r + 0.5)) / rows
      });
    }
  }
  return pts;
}

function wallRow(count: number, y: number, inset: number): Pt[] {
  if (count <= 0) return [];
  return Array.from({ length: count }, (_, i) => ({
    x: count === 1 ? 0.5 : inset + ((1 - 2 * inset) * (i + 0.5)) / count,
    y
  }));
}

function farFrom(pts: Pt[], avoid: Pt[], min = 0.16): Pt[] {
  if (!avoid.length) return pts;
  const kept = pts.filter((p) => avoid.every((a) => Math.hypot(p.x - a.x, p.y - a.y) >= min));
  return kept.length ? kept : pts;
}

export const MARK_CLASS: Record<FixtureKind, string> = {
  downlight: "pl-downlight",
  ceiling: "pl-ceiling",
  pendant: "pl-pendant",
  spot: "pl-spot",
  wallwash: "pl-wallwash",
  bed_pendant: "pl-bed",
  track: "pl-track",
  strip: "pl-strip",
  floor: "pl-floor",
  sconce: "pl-sconce"
};

function drawDot(pt: Pt, kind: FixtureKind, margin: number, w: number, h: number): string {
  const x = margin + pt.x * w;
  const y = margin + pt.y * h;
  const cls = MARK_CLASS[kind];
  if (kind === "ceiling" || kind === "pendant") {
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" class="${cls}"></circle>`;
  }
  if (kind === "spot" || kind === "track") {
    return `<polygon points="${x.toFixed(1)},${(y - 7).toFixed(1)} ${(x + 6.5).toFixed(1)},${(y + 5).toFixed(1)} ${(x - 6.5).toFixed(1)},${(y + 5).toFixed(1)}" class="${cls}"></polygon>`;
  }
  if (kind === "wallwash") {
    return `<rect x="${(x - 8).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="16" height="8" rx="2" class="${cls}"></rect>`;
  }
  if (kind === "floor") {
    return `<rect x="${(x - 5).toFixed(1)}" y="${(y - 8).toFixed(1)}" width="10" height="16" rx="2" class="${cls}"></rect>`;
  }
  if (kind === "sconce" || kind === "bed_pendant") {
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" class="${cls}"></circle>`;
  }
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" class="${cls}"></circle>`;
}

export function svgCeilingPlan(input: {
  lengthM: number;
  widthM: number;
  rows: number;
  cols: number;
  count: number;
}): string {
  return svgSchemePlan({
    lengthM: input.lengthM,
    widthM: input.widthM,
    marks: [{ kind: "downlight", count: input.count, meters: 0, label: "筒灯" }]
  }).svg;
}

export function svgSchemePlan(input: {
  lengthM: number;
  widthM: number;
  marks: SchemeMark[];
}): { svg: string; legend: Array<{ kind: FixtureKind; label: string; qty: string }> } {
  const scale = 56;
  const margin = 44;
  const w = Math.max(48, input.widthM * scale);
  const h = Math.max(48, input.lengthM * scale);
  const W = w + margin * 2;
  const H = h + margin * 2;
  const byKind = new Map<FixtureKind, SchemeMark>();
  for (const mark of input.marks) {
    if (mark.count > 0 || mark.meters > 0) byKind.set(mark.kind, mark);
  }
  const shapes: string[] = [];
  const used: Array<{ kind: FixtureKind; pts: Pt[] }> = [];

  const strip = byKind.get("strip");
  if (strip) {
    const pad = 10;
    shapes.push(
      `<rect x="${margin + pad}" y="${margin + pad}" width="${(w - pad * 2).toFixed(1)}" height="${(h - pad * 2).toFixed(1)}" rx="6" class="pl-strip"></rect>`
    );
  }

  const track = byKind.get("track");
  if (track) {
    const x = margin + w * 0.22;
    shapes.push(`<line x1="${x.toFixed(1)}" y1="${(margin + 12).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(margin + h - 12).toFixed(1)}" class="pl-track-line"></line>`);
    const n = Math.max(2, track.count);
    for (let i = 0; i < n; i++) {
      const y = margin + h * ((i + 0.5) / n);
      shapes.push(`<polygon points="${x.toFixed(1)},${(y - 6).toFixed(1)} ${(x + 5.5).toFixed(1)},${(y + 4).toFixed(1)} ${(x - 5.5).toFixed(1)},${(y + 4).toFixed(1)}" class="pl-track"></polygon>`);
    }
  }

  const centerKinds: FixtureKind[] = ["ceiling", "pendant"];
  const centerPts: Pt[] = [];
  for (const kind of centerKinds) {
    const mark = byKind.get(kind);
    if (!mark) continue;
    const pts = gridPts(Math.max(1, mark.count), 0.28);
    centerPts.push(...pts);
    used.push({ kind, pts });
    for (const pt of pts) shapes.push(drawDot(pt, kind, margin, w, h));
  }

  const down = byKind.get("downlight");
  if (down) {
    const pts = farFrom(gridPts(down.count, 0.18), centerPts, 0.18);
    used.push({ kind: "downlight", pts });
    for (const pt of pts) shapes.push(drawDot(pt, "downlight", margin, w, h));
  }

  const spots = byKind.get("spot");
  if (spots) {
    const avoid = [...centerPts, ...(used.find((u) => u.kind === "downlight")?.pts ?? [])];
    const pts = farFrom(gridPts(spots.count, 0.12), avoid, 0.14);
    for (const pt of pts) shapes.push(drawDot(pt, "spot", margin, w, h));
  }

  const wash = byKind.get("wallwash");
  if (wash) {
    for (const pt of wallRow(wash.count, 0.1, 0.16)) shapes.push(drawDot(pt, "wallwash", margin, w, h));
  }

  const bed = byKind.get("bed_pendant");
  if (bed) {
    for (const pt of wallRow(Math.max(2, bed.count), 0.18, 0.28)) shapes.push(drawDot(pt, "bed_pendant", margin, w, h));
  }

  const sconce = byKind.get("sconce");
  if (sconce) {
    const n = Math.max(2, sconce.count);
    for (let i = 0; i < n; i++) {
      const pt = { x: i % 2 === 0 ? 0.08 : 0.92, y: 0.35 + 0.3 * Math.floor(i / 2) };
      shapes.push(drawDot(pt, "sconce", margin, w, h));
    }
  }

  const floor = byKind.get("floor");
  if (floor) {
    const corners: Pt[] = [
      { x: 0.12, y: 0.88 },
      { x: 0.88, y: 0.88 },
      { x: 0.12, y: 0.12 }
    ];
    for (const pt of corners.slice(0, Math.max(1, floor.count))) shapes.push(drawDot(pt, "floor", margin, w, h));
  }

  const legend = [...byKind.values()].map((mark) => ({
    kind: mark.kind,
    label: FIXTURE_KIND_LABELS[mark.kind],
    qty: mark.kind === "strip" ? `${mark.meters} m` : `${mark.count}`
  }));

  const svg = `<svg class="plan-svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="天花布点">
    <rect x="${margin}" y="${margin}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" class="pl-room"></rect>
    <text x="${(margin + w / 2).toFixed(1)}" y="${margin - 16}" text-anchor="middle" class="pl-dim">${input.widthM.toFixed(1)} m</text>
    <text x="${margin - 16}" y="${(margin + h / 2).toFixed(1)}" text-anchor="middle" class="pl-dim" transform="rotate(-90 ${margin - 16} ${(margin + h / 2).toFixed(1)})">${input.lengthM.toFixed(1)} m</text>
    ${shapes.join("")}
  </svg>`;
  return { svg, legend };
}

