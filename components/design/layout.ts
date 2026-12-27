import type { PartId } from "@/lib/design/content";

/** The board and its cards, in pixels. On narrow screens the cards stand in two columns. */
export type Board = { width: number; height: number; wide: boolean; cardWidth: number; cardHeight: number };
export type Point = [x: number, y: number];

const COLUMNS = [0.11, 0.37, 0.63, 0.89];
const ROWS = [0.12, 0.37, 0.62, 0.87];
const TALL_ROWS = [0.08, 0.247, 0.414, 0.581, 0.748, 0.915];

const WIDE: Record<PartId, [column: number, row: number]> = {
  users: [0, 1],
  cdn: [1, 0],
  lb: [1, 1],
  live: [1, 2],
  files: [2, 0],
  server: [2, 1],
  queue: [2, 3],
  cache: [3, 0],
  db: [3, 1],
  search: [3, 2],
  worker: [3, 3],
};
const TALL: Record<PartId, [column: number, row: number]> = {
  users: [0.5, 0],
  cdn: [0, 1],
  lb: [1, 1],
  files: [0, 2],
  server: [1, 2],
  cache: [0, 3],
  db: [1, 3],
  search: [0, 4],
  live: [1, 4],
  queue: [0, 5],
  worker: [1, 5],
};

export function measure(width: number, height: number, container: number): Board {
  const wide = width >= 660 && container > 700;
  return {
    width,
    height,
    wide,
    cardWidth: wide ? Math.min(176, width * 0.21) : Math.min(210, width * 0.45),
    cardHeight: wide ? 84 : 58,
  };
}

/** The middle of a card. */
export function place(b: Board, part: PartId, moved: Partial<Record<PartId, Point>>): Point {
  if (moved[part]) return moved[part];
  if (!b.wide) {
    const [column, row] = TALL[part];
    return [(0.25 + column * 0.5) * b.width, TALL_ROWS[row] * b.height];
  }
  const [column, row] = WIDE[part];
  return [COLUMNS[column] * b.width, ROWS[row] * b.height];
}

/** Keeps a card that is dragged on the board. */
export const inside = (b: Board, [x, y]: Point): Point => [
  Math.max(b.cardWidth / 2 + 8, Math.min(b.width - b.cardWidth / 2 - 8, x)),
  Math.max(b.cardHeight / 2 + 8, Math.min(b.height - b.cardHeight / 2 - 14, y)),
];
