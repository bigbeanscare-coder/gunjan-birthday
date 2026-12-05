export type Pt = { x: number; y: number };
type Bez = [Pt, Pt, Pt, Pt];

export type ShapeName = "arch" | "circle" | "heart" | "polaroid" | "oval" | "hexagon" | "squircle" | "leaf";
export type LayoutName = "portrait" | "wide";

const SIZE_K = 1.17; // photos are big!
const sh = (name: ShapeName, w: number, h: number) => ({ name, w: Math.round(w * SIZE_K), h: Math.round(h * SIZE_K) });
export const SHAPES: { name: ShapeName; w: number; h: number }[] = [
  sh("arch", 92, 116),
  sh("circle", 104, 104),
  sh("heart", 114, 112),
  sh("polaroid", 98, 120),
  sh("oval", 84, 114),
  sh("hexagon", 104, 112),
  sh("squircle", 98, 98),
  sh("leaf", 94, 122),
];

interface Layout {
  w: number;
  h: number;
  cx: number;
  baseY: number;
  maxW: number;
  maxH: number;
  maxScale: number;
  lens: number[];
  widths: number[];
  spread: [number, number];
  side: [number, number];
  clamp: number;
  bend: number;
  minDist: number;
  photoX: [number, number];
  photoY: [number, number];
  signDx: number;
}

const LAYOUTS: Record<LayoutName, Layout> = {
  // phones: a tall, slim tree
  portrait: {
    w: 480,
    h: 1040,
    cx: 240,
    baseY: 996,
    maxW: 476,
    maxH: 772,
    maxScale: 1.3,
    lens: [380, 296, 210, 150, 110],
    widths: [48, 27, 15.5, 9.5, 5.5],
    spread: [0.55, 0.15],
    side: [1.1, 0.25],
    clamp: 1.5,
    bend: 0.7,
    minDist: 146,
    photoX: [32, 448],
    photoY: [215, 852],
    signDx: 132,
  },
  // desktops / tablets: a wide, spreading tree
  wide: {
    w: 1000,
    h: 700,
    cx: 500,
    baseY: 658,
    maxW: 900,
    maxH: 520,
    maxScale: 1.5,
    lens: [200, 168, 138, 106, 80],
    widths: [32, 19, 11.5, 7, 4.5],
    spread: [0.46, 0.24],
    side: [0.95, 0.3],
    clamp: 1.4,
    bend: 0.7,
    minDist: 156,
    photoX: [40, 960],
    photoY: [150, 588],
    signDx: 230,
  },
};

export interface Seg {
  d: string;
  w: number;
  a: number; // start / end as a fraction of the branch's growth window
  b: number;
}
export interface Branch {
  id: number;
  parent: number;
  depth: number;
  bez: Bez;
  len: number;
  t0: number;
  t1: number;
  segs: Seg[];
}
export interface Site {
  x: number; // anchor on the branch
  y: number;
  cx: number; // photo centre
  cy: number;
  t: number;
  shape: ShapeName;
  w: number;
  h: number;
}
export interface Leaf {
  x: number;
  y: number;
  rot: number;
  s: number;
  t: number;
  color: string;
  heart: boolean;
}
export interface Bulb {
  x: number;
  y: number;
  len: number;
  t: number;
  delay: number;
}
export interface TreeData {
  branches: Branch[];
  sites: Site[];
  leaves: Leaf[];
  bulbs: Bulb[];
  bird: { x: number; y: number; t: number } | null;
  seed: number;
  vb: { w: number; h: number; cx: number; baseY: number; maxH: number; signDx: number };
}

const STRING = 18;
const MAX_DEPTH = 4;
const SEGS_PER_DEPTH = [10, 6, 4, 3, 2, 1];
const LEAF_COLORS = ["#c3d3b2", "#e8b3bb", "#f1d7ad", "#b5c9a6", "#f2c6cc"];

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bezierAt(b: Bez, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u;
  const bb = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * b[0].x + bb * b[1].x + c * b[2].x + d * b[3].x,
    y: a * b[0].y + bb * b[1].y + c * b[2].y + d * b[3].y,
  };
}
function tangentAt(b: Bez, t: number): Pt {
  const p1 = bezierAt(b, Math.max(0, t - 0.02));
  const p2 = bezierAt(b, Math.min(1, t + 0.02));
  return { x: p2.x - p1.x, y: p2.y - p1.y };
}
const lerp = (p: Pt, q: Pt, t: number): Pt => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
function splitAt(b: Bez, t: number): [Bez, Bez] {
  const p01 = lerp(b[0], b[1], t);
  const p12 = lerp(b[1], b[2], t);
  const p23 = lerp(b[2], b[3], t);
  const p012 = lerp(p01, p12, t);
  const p123 = lerp(p12, p23, t);
  const m = lerp(p012, p123, t);
  return [
    [b[0], p01, p012, m],
    [m, p123, p23, b[3]],
  ];
}
function subBezier(b: Bez, u0: number, u1: number): Bez {
  const right = u0 > 0 ? splitAt(b, u0)[1] : b;
  if (u1 >= 1) return right;
  return splitAt(right, (u1 - u0) / (1 - u0))[0];
}

const f = (n: number) => n.toFixed(1);
const pathOf = (b: Bez) =>
  `M${f(b[0].x)} ${f(b[0].y)} C${f(b[1].x)} ${f(b[1].y)} ${f(b[2].x)} ${f(b[2].y)} ${f(b[3].x)} ${f(b[3].y)}`;

function build(seed: number, count: number, L: Layout, distF: number): TreeData {
  const rng = mulberry32(seed);
  const raw: { parent: number; depth: number; bez: Bez; len: number }[] = [];
  const clampA = (a: number) => Math.max(-L.clamp, Math.min(L.clamp, a));

  const grow = (parent: number, start: Pt, ang: number, depth: number, scale: number) => {
    const len = L.lens[depth] * scale * (0.86 + rng() * 0.28);
    const bend = (rng() - 0.5) * (depth === 0 ? 0.2 : L.bend);
    const a2 = ang + bend;
    const ac = ang + bend * 0.5;
    const end = { x: start.x + Math.sin(ac) * len, y: start.y - Math.cos(ac) * len };
    const c1 = { x: start.x + Math.sin(ang) * len * 0.4, y: start.y - Math.cos(ang) * len * 0.4 };
    const c2 = { x: end.x - Math.sin(a2) * len * 0.4, y: end.y + Math.cos(a2) * len * 0.4 };
    const bez: Bez = [start, c1, c2, end];
    const id = raw.length;
    raw.push({ parent, depth, bez, len });
    if (depth >= MAX_DEPTH) return;

    if (depth === 0) {
      (
        [
          [0.46, -1],
          [0.7, 1],
        ] as const
      ).forEach(([fr, side]) => {
        grow(id, bezierAt(bez, fr), clampA(side * (L.side[0] + rng() * L.side[1])), 1, 0.84);
      });
    }
    const kids =
      depth === 0 ? 3 : depth === 1 ? 2 : depth === 2 ? (rng() < 0.3 ? 3 : 2) : 1 + (rng() < 0.5 ? 1 : 0);
    const spread = L.spread[0] + rng() * L.spread[1];
    for (let k = 0; k < kids; k++) {
      const off = kids === 1 ? (rng() - 0.5) * 0.6 : kids === 2 ? (k === 0 ? -1 : 1) * spread : (k - 1) * spread * 1.2;
      grow(id, end, clampA(a2 + off + (rng() - 0.5) * 0.22), depth + 1, 1);
    }
  };
  grow(-1, { x: 320, y: 905 }, (rng() - 0.5) * 0.05, 0, 1);

  // fit into the viewBox
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  raw.forEach((r) => {
    for (let i = 0; i <= 10; i++) {
      const p = bezierAt(r.bez, i / 10);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  });
  const s = Math.min(L.maxScale, L.maxW / (maxX - minX), L.maxH / (maxY - minY));
  const cx0 = (minX + maxX) / 2;
  const T = (p: Pt): Pt => ({ x: L.cx + (p.x - cx0) * s, y: L.baseY + (p.y - maxY) * s });
  const ws = Math.min(1.15, Math.max(0.8, s));

  // branches grow strictly one after another (depth-first), each taking a slice of the scroll
  const branches: Branch[] = [];
  let cursor = 0;
  raw.forEach((r, id) => {
    const bez = r.bez.map(T) as Bez;
    const len = r.len * s;
    const dur = (len + 40) / 900;
    const t0 = cursor;
    cursor += dur;
    const w0 = L.widths[r.depth] * ws;
    const w1 = (r.depth < MAX_DEPTH ? L.widths[r.depth + 1] : L.widths[r.depth] * 0.6) * ws;
    const K = SEGS_PER_DEPTH[r.depth];
    const segs: Seg[] = [];
    for (let k = 0; k < K; k++) {
      const u0 = k / K;
      const u1 = (k + 1) / K;
      segs.push({
        d: pathOf(subBezier(bez, u0, u1)),
        w: Math.max(1.8, w0 + (w1 - w0) * ((u0 + u1) / 2)),
        a: u0,
        b: u1,
      });
    }
    branches.push({ id, parent: r.parent, depth: r.depth, bez, len, t0, t1: t0 + dur, segs });
  });
  const kScale = 0.84 / cursor;
  branches.forEach((b) => {
    b.t0 = 0.03 + b.t0 * kScale;
    b.t1 = 0.03 + b.t1 * kScale;
  });

  // photo sites
  const cands: { x: number; y: number; t: number }[] = [];
  branches.forEach((b) => {
    if (b.depth < 1) return;
    const us = b.depth >= 2 ? [0.45, 0.72, 1] : [0.6, 1];
    us.forEach((u) => {
      const p = bezierAt(b.bez, u);
      cands.push({ x: p.x, y: p.y, t: b.t0 + (b.t1 - b.t0) * u });
    });
  });
  for (let i = cands.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cands[i], cands[j]] = [cands[j], cands[i]];
  }
  const minDist = L.minDist * distF;
  const place = (order: typeof cands) => {
    const out: Site[] = [];
    for (const c of order) {
      const shape = SHAPES[out.length % SHAPES.length];
      const ccx = c.x;
      const ccy = c.y + STRING + shape.h / 2;
      if (ccx < L.photoX[0] || ccx > L.photoX[1] || ccy < L.photoY[0] || ccy > L.photoY[1]) continue;
      if (out.some((p) => Math.hypot(p.cx - ccx, p.cy - ccy) < minDist)) continue;
      // keep frames from touching each other (rect bounds + breathing room)
      const ok = out.every((p) => {
        const dx = Math.abs(p.cx - ccx);
        const dy = Math.abs(p.cy - ccy);
        return dx >= (p.w + shape.w) / 2 + 12 * distF || dy >= (p.h + shape.h) / 2 + 14 * distF;
      });
      if (!ok) continue;
      out.push({ x: c.x, y: c.y, cx: ccx, cy: ccy, t: c.t, shape: shape.name, w: shape.w, h: shape.h });
      if (out.length >= count) break;
    }
    return out;
  };
  // try a few orderings so every photo finds a spot
  let picked: Site[] = [];
  const byY = [...cands].sort((a, b) => a.y - b.y);
  const byX = [...cands].sort((a, b) => a.x - b.x);
  const byT = [...cands].sort((a, b) => a.t - b.t);
  for (const order of [cands, byY, byX, byT]) {
    const got = place(order);
    if (got.length > picked.length) picked = got;
    if (picked.length >= count) break;
  }
  // a few leaves (some are tiny hearts)
  const leaves: Leaf[] = [];
  branches.forEach((b) => {
    if (b.depth < 2) return;
    if (rng() > (b.depth >= 4 ? 0.5 : b.depth === 3 ? 0.4 : 0.24)) return;
    const n = 1 + (rng() < 0.3 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const u = 0.45 + rng() * 0.55;
      const p = bezierAt(b.bez, u);
      const tg = tangentAt(b.bez, u);
      const base = Math.atan2(tg.y, tg.x) * (180 / Math.PI);
      const side = rng() < 0.5 ? -1 : 1;
      leaves.push({
        x: p.x,
        y: p.y,
        rot: base + side * (35 + rng() * 40),
        s: 0.85 + rng() * 0.6,
        t: b.t0 + (b.t1 - b.t0) * u + 0.006,
        color: LEAF_COLORS[Math.floor(rng() * LEAF_COLORS.length)],
        heart: rng() < 0.2,
      });
    }
  });

  // fairy-light bulbs dangling from twigs (away from the photos)
  const bulbs: Bulb[] = [];
  branches.forEach((b) => {
    if (b.depth < 2 || bulbs.length >= 15) return;
    if (rng() > 0.3) return;
    const u = 0.4 + rng() * 0.6;
    const p = bezierAt(b.bez, u);
    const len = 7 + rng() * 11;
    const bx = p.x;
    const by = p.y + len;
    if (picked.some((q) => Math.abs(q.cx - bx) < q.w * 0.5 + 14 && Math.abs(q.cy - by) < q.h * 0.5 + 24)) return;
    if (bulbs.some((q) => Math.hypot(q.x - bx, q.y - by) < 38)) return;
    bulbs.push({ x: bx, y: p.y, len, t: b.t0 + (b.t1 - b.t0) * u + 0.01, delay: rng() * 3 });
  });

  // lovebirds perch on the highest twig
  let bird: TreeData["bird"] = null;
  let topY = Infinity;
  branches.forEach((b) => {
    if (b.depth < 3) return;
    const p = b.bez[3];
    // perch on the highest twig that still clears the heading text
    if (p.y < topY && p.y > L.baseY - L.maxH + 46 && p.x > L.cx - L.maxW * 0.3 && p.x < L.cx + L.maxW * 0.3) {
      topY = p.y;
      bird = { x: p.x, y: p.y, t: b.t1 };
    }
  });

  return {
    branches,
    sites: picked,
    leaves,
    bulbs,
    bird,
    seed,
    vb: { w: L.w, h: L.h, cx: L.cx, baseY: L.baseY, maxH: L.maxH, signDx: L.signDx },
  };
}

export function generateTree(count: number, layout: LayoutName): TreeData {
  const L = LAYOUTS[layout];
  let best: TreeData | null = null;
  for (const distF of [1, 0.93, 0.86, 0.8]) {
    for (let seed = 11; seed < 460; seed += 3) {
      const t = build(seed, count, L, distF);
      if (!best || t.sites.length > best.sites.length) best = t;
      if (t.sites.length >= count) return t;
    }
  }
  return best!;
}
