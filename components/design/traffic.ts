import type { PartId } from "@/lib/design/content";
import { shortNumber } from "@/lib/design/format";
import { capacity, evaluate, has, working, type Design, type Result } from "@/lib/design/model";
import { place, type Board, type Point } from "./layout";

export type Colors = { read: string; write: string; line: string; hot: string; board: string };

/** The traffic on one line, in requests a second. */
type Flow = {
  from: PartId;
  to: PartId;
  reads: number;
  writes: number;
  /** Moves the line sideways, so that two lines at one card stay apart. */
  shift: number;
  jammed?: boolean;
  label?: string;
};

function flows(d: Design, m: Result): Flow[] {
  const { broken } = d;
  const list: Flow[] = [];
  const add = (from: PartId, to: PartId, reads: number, writes: number, shift = 0, jammed = false, label?: string) =>
    list.push({ from, to, reads, writes, shift, jammed, label });

  const cdn = d.cdn && !broken.cdn;
  const web = m.dynamic - m.writes + (cdn ? 0 : m.origin);
  const busy = m.load.server > 1;
  if (cdn) {
    add("users", "cdn", m.files, 0, -14);
    add("cdn", d.files ? "files" : "server", m.origin, 0, d.files ? 0 : -14);
  }
  if (has(d, "lb")) {
    add("users", "lb", web, m.writes);
    add("lb", "server", web, m.writes, 0, busy);
  } else add("users", "server", web, m.writes, 0, busy);
  if (d.cache && !broken.cache) add("server", "cache", m.reads, 0, -14);
  add("server", "db", m.misses, m.writes, 0, m.load.db > 1 || m.dbGone || m.takingOver);
  if (d.search) add("server", "search", m.finds, 0, 14, m.load.search > 1);
  if (d.files) add("server", "files", cdn ? 0 : m.origin, m.jobs, 0, !!broken.files);
  if (d.live) {
    if (m.far) add("users", "live", 0, m.far, 14, m.load.live > 1);
    else add("users", "live", m.connections / 40, 0, 14, m.load.live > 1, `${shortNumber(m.connections)} open`);
    add("server", "live", m.far ? m.finds + 1 : 0, m.far ? 0 : m.writes * 0.5 + 1, 14, false, "");
  }
  if (d.worker) {
    add("server", "queue", 0, m.jobs);
    add("queue", "worker", 0, Math.min(m.jobs, working(d, "worker") * capacity(d, "worker")), 0, m.load.worker > 1);
  }
  return list;
}

/** A line as short straight pieces, with the length up to each point, so that dots can follow it. */
type Path = { points: Point[]; lengths: number[]; length: number; label: Point; labelled: boolean };

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** The corners of a line with right angles between two cards. */
function corners(b: Board, { from, to, shift }: Flow, at: (p: PartId) => Point, own: boolean): { corners: Point[]; sideways: boolean } {
  const { cardWidth: cw, cardHeight: ch } = b;
  const A = at(from);
  const B = at(to);
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const sx = Math.sign(dx) || 1;
  const sy = Math.sign(dy) || 1;
  const aside = shift * 0.35;

  // In two columns, the lines to this card run down the middle, unless the visitor has put it elsewhere.
  if (own && !b.wide && to === "live") {
    const x = b.width / 2;
    const left = B[0] - cw / 2;
    return {
      sideways: false,
      corners:
        from === "users"
          ? [
              [x + 5, A[1] + ch / 2],
              [x + 5, B[1] - 6],
              [left, B[1] - 6],
            ]
          : [
              [A[0] - cw / 2, A[1] + 16],
              [x - 6, A[1] + 16],
              [x - 6, B[1] + 10],
              [left, B[1] + 10],
            ],
    };
  }
  if (Math.abs(dx) > cw + 16 || (!b.wide && Math.abs(dx) > cw * 0.9 && from !== "users")) {
    const start = A[0] + (sx * cw) / 2;
    const end = B[0] - (sx * cw) / 2;
    if (Math.abs(dy) < 3)
      return {
        sideways: true,
        corners: [
          [start, A[1]],
          [end, B[1]],
        ],
      };
    const turn = (start + end) / 2 + (b.wide ? 0 : aside);
    const leavesApart = from === "server" || from === "users";
    const y0 = A[1] + (leavesApart ? shift : 0);
    const y1 = B[1] + (leavesApart ? 0 : shift);
    return {
      sideways: true,
      corners: [
        [start, y0],
        [turn, y0],
        [turn, y1],
        [end, y1],
      ],
    };
  }
  const start = A[1] + (sy * ch) / 2;
  const end = B[1] - (sy * ch) / 2;
  const turn = (start + end) / 2;
  return {
    sideways: false,
    corners:
      Math.abs(dx) < 3
        ? [
            [A[0], start],
            [B[0], end],
          ]
        : [
            [A[0] + aside, start],
            [A[0] + aside, turn],
            [B[0], turn],
            [B[0], end],
          ],
  };
}

function toPath(b: Board, flow: Flow, at: (p: PartId) => Point, own: boolean): Path {
  const { corners: c, sideways } = corners(b, flow, at, own);
  const points = [c[0]];
  for (let i = 1; i < c.length - 1; i++) {
    const [before, corner, after] = [c[i - 1], c[i], c[i + 1]];
    const r = Math.min(14, distance(before, corner) / 2, distance(corner, after) / 2);
    const toward = (p: Point): Point => {
      const l = distance(p, corner) || 1;
      return [corner[0] + ((p[0] - corner[0]) / l) * r, corner[1] + ((p[1] - corner[1]) / l) * r];
    };
    const [s, e] = [toward(before), toward(after)];
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      const u = 1 - t;
      points.push([0, 1].map((k) => u * u * s[k] + 2 * u * t * corner[k] + t * t * e[k]) as Point);
    }
  }
  points.push(c[c.length - 1]);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + distance(points[i], points[i - 1]));

  // The label sits on the longest straight piece.
  let best = 0;
  let label = c[0];
  for (let i = 1; i < c.length; i++) {
    const l = distance(c[i], c[i - 1]);
    if (l > best) [best, label] = [l, middle(c[i], c[i - 1])];
  }
  return { points, lengths, length: lengths[lengths.length - 1], label, labelled: b.wide || (!sideways && flow.to !== "live") };
}

function along({ points, lengths }: Path, d: number): Point {
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < d) i++;
  const t = Math.max(0, Math.min(1, (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)));
  const [a, b] = [points[i - 1], points[i]];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** The same number between 0 and 1 for the same i, so that dots keep their place and colour. */
function steady(i: number) {
  const v = Math.sin(i * 78.233 + 1.7) * 43758.5;
  return v - Math.floor(v);
}

/** Draws the lines with their traffic. t is the time in seconds, or 0 for a still picture. */
export function paint(
  ctx: CanvasRenderingContext2D,
  scene: { design: Design; board: Board; moved: Partial<Record<PartId, Point>> },
  colors: Colors,
  font: string,
  t: number,
) {
  const { design, board, moved } = scene;
  const ratio = ctx.canvas.width / board.width;
  const list = flows(design, evaluate(design)).map((flow) => ({
    flow,
    path: toPath(board, flow, (p) => place(board, p, moved), !moved[flow.from] && !moved[flow.to]),
  }));

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, board.width, board.height);
  ctx.lineCap = ctx.lineJoin = "round";

  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.line;
  for (const { path } of list) {
    ctx.beginPath();
    path.points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.stroke();
  }

  ctx.lineWidth = 3.6;
  list.forEach(({ flow, path }, f) => {
    const { length } = path;
    const traffic = flow.reads + flow.writes;
    if (traffic <= 0 || length < 4) return;
    const wanted = Math.round((length / 100) * (0.6 + 1.35 * Math.log10(1 + traffic / 6)));
    const n = Math.max(1, Math.min(Math.floor(length / 15), wanted));
    for (let i = 0; i < n; i++) {
      const p = ((i + steady(i + f * 31) * 0.7) / n + (t * (flow.jammed ? 38 : 115)) / length) % 1;
      const d = p * length;
      const stuck = flow.jammed && p > 0.4 && steady(i * 5 + f) < 0.55;
      const writes = steady(i * 7 + f * 13 + 2) < flow.writes / traffic;
      ctx.strokeStyle = stuck ? colors.hot : writes ? colors.write : colors.read;
      ctx.globalAlpha = Math.min(1, d / 10, (length - d) / 8 + 0.15);
      ctx.beginPath();
      ctx.moveTo(...along(path, d));
      ctx.lineTo(...along(path, Math.min(length, d + 7)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

  ctx.font = `600 12.5px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 1;
  for (const { flow, path } of list) {
    const text = flow.label ?? `${shortNumber(flow.reads + flow.writes)}/s`;
    if (!path.labelled || !text) continue;
    const [x, y] = path.label;
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = colors.board;
    ctx.strokeStyle = flow.jammed ? colors.hot : colors.line;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 10, w, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flow.jammed ? colors.hot : "#fff";
    ctx.fillText(text, x, y + 0.5);
  }
}
