import * as THREE from "three";
import { DOORS, type ServiceId, type SourceId } from "@/lib/town/content";
import type { Colors } from "./colors";
import { ball, box, column, prism, type Put } from "./shapes";

/** Makes a material: colour, roughness, metalness, and the colour of its own light. */
export function material(color: THREE.ColorRepresentation, roughness = 0.7, metalness = 0, light?: THREE.ColorRepresentation) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...(light !== undefined && { emissive: light, emissiveIntensity: 0 }),
  });
}

/** Materials that many things share. */
export const palette = (c: Colors) => ({
  land: material(c.land, 0.95),
  cliff: material(c.cliff, 0.95),
  pad: material(c.pad, 0.85),
  road: material(c.road, 0.95),
  roof: material(c.roof, 0.5),
  steel: material(c.steel, 0.35, 0.5),
  dark: material(c.dark, 0.6),
  leaf: material(c.leaf, 0.9),
  leafLight: material(c.leafLight, 0.9),
  trunk: material(c.trunk, 0.9),
  water: material(c.water, 0.12, 0.1),
  box: material(c.box, 0.85),
});
export type Palette = ReturnType<typeof palette>;

type Parts = { put: Put; wall: THREE.Material; glass: THREE.Material; m: Palette };
type Draw = (parts: Parts) => void;

/** A row of windows on the front. */
function front({ put, glass }: Parts, n: number, w: number, h: number, y: number, z: number, x: number, gap: number) {
  for (let i = 0; i < n; i++) put(box(w, h, 0.1, 0.04), glass, x + i * gap, y, z);
}
/** A row of windows on the right side. */
function side({ put, glass }: Parts, n: number, w: number, h: number, y: number, x: number, z: number, gap: number) {
  for (let i = 0; i < n; i++) put(box(0.1, h, w, 0.04), glass, x, y, z + i * gap);
}

/** An open door in its frame, facing the front, or the right side. Parcels pass through it. */
function door({ put, wall, m }: Parts, x: number, y: number, z: number, onSide = false) {
  const size = (across: number, deep: number): [number, number] => (onSide ? [deep, across] : [across, deep]);
  const piece = (g: [number, number], h: number, material: THREE.Material, up: number, out: number, r: number) =>
    put(box(g[0], h, g[1], r), material, onSide ? x + out : x, y + up, onSide ? z : z + out);
  piece(size(0.86, 0.12), 0.86, wall, 0, 0, 0.04);
  piece(size(0.66, 0.06), 0.76, m.dark, 0, 0.05, 0.02);
  piece(size(0.98, 0.34), 0.08, m.roof, 0.86, 0.12, 0.03);
}
const entrance = (p: Parts, id: ServiceId, y = 0.15) => door(p, DOORS[id][0], y, DOORS[id][1]);

export const SERVICE_BUILDINGS: Record<ServiceId, Draw> = {
  /** A gate: checked parcels leave under it. */
  intake(p) {
    const { put, wall, m } = p;
    for (const z of [-1.35, 1.35]) {
      put(box(2.9, 2.3, 1, 0.16), wall, -0.1, 0.15, z - 0.35);
      put(box(3.05, 0.16, 1.15, 0.18), m.dark, -0.1, 2.42, z - 0.35);
      front(p, 2, 0.5, 0.6, 1.35, z + 0.17, -1.15, 0.75);
      side(p, 1, 0.5, 0.6, 1.35, 1.37, z - 0.35, 1);
    }
    put(box(1.9, 0.95, 3.6, 0.14), wall, -0.1, 2.55, -0.35);
    side(p, 4, 0.5, 0.5, 2.78, 0.87, -1.55, 0.8);
    put(box(2.05, 0.14, 3.75, 0.16), m.dark, -0.1, 3.48, -0.35);
    put(box(0.12, 0.34, 1.5, 0.04), m.roof, 1.42, 2, -0.35);
    put(box(2.9, 0.06, 1.6, 0.05), m.steel, -0.1, 0.17, -0.35);
    entrance(p, "intake");
  },
  /** A round hall of glass on a wide base. */
  orders(p) {
    const { put, wall, glass, m } = p;
    put(box(3.7, 1.35, 3.7, 0.5), wall, 0, 0.15, 0);
    put(box(3.9, 0.16, 3.9, 0.55), m.dark, 0, 1.48, 0);
    front(p, 1, 0.5, 0.62, 0.5, 1.83, -1.1, 1);
    side(p, 2, 0.5, 0.62, 0.5, 1.83, -1.1, 2.2);
    entrance(p, "orders");
    door(p, 0, 0.15, 1.85);
    door(p, 1.85, 0.15, 0, true);
    put(column(1.28, 1.28, 1.15), glass, 0, 1.6, 0);
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      put(column(0.045, 0.045, 1.15, 8), wall, 1.3 * Math.cos(a), 1.6, 1.3 * Math.sin(a));
    }
    put(column(1.5, 1.5, 0.18), wall, 0, 2.74, 0);
    put(column(0.95, 1.35, 0.3), wall, 0, 2.9, 0);
    put(column(0.4, 0.5, 0.34), m.steel, 0, 3.2, 0);
  },
  /** A warehouse with a saw-tooth roof, and racks outside. */
  stock(p) {
    const { put, wall, glass, m } = p;
    put(box(4.2, 1.7, 3.2, 0.14), wall, -0.1, 0.15, -0.6);
    for (let i = 0; i < 3; i++) {
      const x = -2.1 + i * 1.4;
      put(
        prism(
          [
            [0, 0],
            [1.4, 0],
            [0, 0.85],
          ],
          3.1,
        ),
        wall,
        x,
        1.82,
        -0.6,
      );
      put(box(0.06, 0.66, 2.8, 0.02), glass, x - 0.02, 1.9, -0.6);
    }
    entrance(p, "stock");
    door(p, 2, 0.15, 0, true);
    side(p, 2, 0.6, 0.5, 0.75, 1.98, -1.7, 0.85);
    for (const y of [0.15, 0.72, 1.29]) put(box(1.5, 0.05, 0.62, 0.03), m.steel, -1.05, y + 0.05, 1.4);
    for (const x of [-1.76, -0.34]) put(box(0.06, 1.7, 0.6, 0.02), m.steel, x, 0.15, 1.4);
    const goods = [
      [0.5, 0.22],
      [0.95, 0.22],
      [1.4, 0.22],
      [0.55, 0.79],
      [1.3, 0.79],
      [0.8, 1.36],
      [1.25, 1.36],
    ];
    for (const [x, y] of goods) put(box(0.36, 0.33, 0.4, 0.04), m.box, x - 2, y, 1.4);
  },
  /** A bank with columns and a coin. */
  pay(p) {
    const { put, wall, glass, m } = p;
    for (let i = 0; i < 3; i++) put(box(4 - i * 0.26, 0.14, 3.5 - i * 0.26, 0.08), wall, -0.1, 0.15 + i * 0.13, -0.3);
    put(box(3.1, 1.5, 2.1, 0.08), wall, -0.1, 0.54, -0.55);
    put(box(0.75, 1.1, 0.1, 0.03), glass, -0.1, 0.55, 0.52);
    front(p, 1, 0.5, 0.6, 0.95, 0.51, -1.2, 1);
    entrance(p, "pay", 0.54);
    side(p, 2, 0.55, 0.7, 0.85, 1.46, -1, 0.95);
    for (const x of [-1.5, -0.8, 0.45, 1.45]) {
      put(column(0.13, 0.15, 1.5, 16), wall, x, 0.54, 0.92);
      put(box(0.38, 0.1, 0.38, 0.03), wall, x, 2.02, 0.92);
    }
    put(box(3.7, 0.24, 3.1, 0.06), wall, -0.1, 2.1, -0.25);
    put(
      prism(
        [
          [-1.85, 0],
          [1.85, 0],
          [0, 0.8],
        ],
        3,
      ),
      wall,
      -0.1,
      2.33,
      -0.25,
    );
    put(column(0.36, 0.36, 0.1, 30), m.roof, -0.1, 2.62, 1.25, Math.PI / 2);
  },
  /** A depot with three gates. */
  ship(p) {
    const { put, wall, m } = p;
    put(box(4.4, 1.45, 2.5, 0.14), wall, 0, 0.15, -1);
    put(box(4.6, 0.16, 2.7, 0.16), m.dark, 0, 1.58, -1);
    put(box(4.4, 0.1, 1, 0.05), m.roof, 0, 1.34, 0.65);
    for (let i = 0; i < 3; i++) {
      put(box(1.05, 0.98, 0.1, 0.04), m.dark, -1.4 + i * 1.4, 0.15, 0.26);
      // Parcels use the other two, so their shutters are up.
      if (!i) for (let j = 0; j < 4; j++) put(box(1, 0.04, 0.06, 0.01), m.steel, -1.4, 0.32 + j * 0.2, 0.32);
    }
    side(p, 2, 0.6, 0.55, 0.6, 2.18, -1.5, 1);
    put(box(1.7, 0.85, 1.4, 0.12), wall, -1, 1.74, -1.1);
    front(p, 2, 0.55, 0.42, 1.92, -0.38, -1.36, 0.72);
    side(p, 1, 0.7, 0.42, 1.92, -0.13, -1.1, 1);
  },
  /** An office. The scene puts moving bars on its roof. */
  stats(p) {
    const { put, wall, m } = p;
    put(box(3.7, 1.5, 3.2, 0.2), wall, -0.1, 0.15, -0.35);
    put(box(3.9, 0.16, 3.4, 0.22), m.dark, -0.1, 1.62, -0.35);
    front(p, 3, 0.42, 0.75, 0.5, 1.24, -1.5, 0.7);
    entrance(p, "stats");
    side(p, 4, 0.45, 0.75, 0.5, 1.74, -1.45, 0.72);
  },
  /** An envelope and a mast. The scene adds the waves. */
  msg(p) {
    const { put, wall, m } = p;
    put(box(3.1, 1.1, 2.6, 0.3), wall, -0.2, 0.15, -0.5);
    put(box(3.25, 0.14, 2.75, 0.32), m.dark, -0.2, 1.23, -0.5);
    front(p, 2, 0.6, 0.5, 0.48, 0.79, -1.15, 0.8);
    entrance(p, "msg");
    side(p, 2, 0.65, 0.5, 0.48, 1.34, -0.95, 0.9);
    put(box(1.7, 1.12, 0.2, 0.08), wall, -0.75, 1.36, 0.2);
    put(box(1, 0.06, 0.05, 0.02), m.roof, -1.13, 2.13, 0.33, 0, 0, -0.58);
    put(box(1, 0.06, 0.05, 0.02), m.roof, -0.37, 2.13, 0.33, 0, 0, 0.58);
    for (const a of [0, 2.1, 4.2])
      put(
        column(0.04, 0.07, 2.6, 8),
        m.steel,
        0.65 + Math.cos(a) * 0.26,
        1.36,
        -0.9 + Math.sin(a) * 0.26,
        -Math.sin(a) * 0.09,
        0,
        Math.cos(a) * 0.09,
      );
    for (const y of [1.9, 2.5, 3.1]) put(box(0.5, 0.05, 0.5, 0.05), m.steel, 0.65, y, -0.9);
  },
};

function heart() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-0.5, 0.42, -1.05, 0.8, -1.05, 1.3);
  s.bezierCurveTo(-1.05, 1.95, -0.25, 2.05, 0, 1.5);
  s.bezierCurveTo(0.25, 2.05, 1.05, 1.95, 1.05, 1.3);
  s.bezierCurveTo(1.05, 0.8, 0.5, 0.42, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  g.translate(0, 0, -0.2);
  return g;
}

/** Small, each a picture of itself, with parts in the colour of its parcels. */
export const SOURCE_BUILDINGS: Record<SourceId, (parts: Parts & { tint: THREE.Material }) => void> = {
  /** A browser window. */
  web({ put, wall, glass, tint, m }) {
    put(box(0.4, 1.9, 2.6, 0.08), wall, 0, 0.3, 0);
    put(box(0.46, 0.42, 2.66, 0.08), tint, 0, 1.82, 0);
    for (const z of [-1, -0.72, -0.44]) put(ball(0.08, 10, 8), wall, 0.24, 2.04, z);
    put(box(0.1, 0.7, 1.05, 0.03), glass, 0.2, 0.85, -0.62);
    for (const y of [0.9, 1.15, 1.4]) put(box(0.08, 0.1, 0.85, 0.02), tint, 0.2, y, 0.6);
    put(box(1.1, 0.16, 1.6, 0.1), m.dark, 0, 0.15, 0);
  },
  /** A phone. */
  app({ put, wall, glass, tint, m }) {
    put(box(0.4, 2.6, 1.5, 0.12), tint, 0, 0.2, 0);
    put(box(0.1, 2.05, 1.24, 0.04), wall, 0.2, 0.48, 0);
    for (const y of [0.75, 1.3, 1.85]) for (const z of [-0.34, 0.32]) put(box(0.08, 0.38, 0.44, 0.03), glass, 0.26, y, z);
    put(box(1, 0.16, 1.6, 0.1), m.dark, 0, 0.15, 0);
  },
  /** A market stall. */
  market({ put, wall, tint, m }) {
    for (const x of [-0.9, 0.9]) for (const z of [-1.1, 1.1]) put(column(0.06, 0.06, 1.75, 8), m.steel, x, 0.15, z);
    for (let i = 0; i < 6; i++) put(box(2.3, 0.12, 0.42, 0.03), i % 2 ? wall : tint, 0, 1.95, -1.05 + i * 0.42, 0, 0, -0.16);
    put(box(1.5, 0.7, 2.2, 0.06), wall, 0, 0.15, 0);
    put(box(0.4, 0.34, 0.4, 0.05), m.box, 0.4, 0.86, 0);
    for (const z of [-0.7, 0.7]) put(box(0.4, 0.34, 0.4, 0.05), m.box, 0.4, 0.86, z);
    for (const z of [-0.35, 0.4]) put(box(0.4, 0.34, 0.4, 0.05), tint, -0.2, 0.86, z);
  },
  /** A heart on a stand. */
  social(p) {
    const { put, wall, tint } = p;
    put(box(1.5, 0.7, 1.8, 0.2), wall, 0, 0.15, 0);
    side(p, 2, 0.5, 0.3, 0.34, 0.73, -0.4, 0.8);
    put(heart(), tint, 0, 0.86, 0, 0, Math.PI / 2);
  },
  /** A till. */
  till({ put, wall, glass, tint, m }) {
    put(box(2, 0.62, 2.2, 0.12), tint, 0, 0.15, 0);
    put(box(0.06, 0.24, 1.7, 0.03), wall, 1, 0.32, 0);
    put(
      prism(
        [
          [-0.95, 0],
          [0.8, 0],
          [-0.35, 0.85],
          [-0.95, 0.85],
        ],
        2,
      ),
      wall,
      0,
      0.8,
      0,
    );
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) put(box(0.2, 0.1, 0.3, 0.03), tint, 0.54 - i * 0.34, 0.98 + i * 0.25, -0.6 + j * 0.42, 0, 0, -0.63);
    put(box(0.14, 0.62, 1.2, 0.05), m.dark, -0.65, 1.68, 0);
    put(box(0.06, 0.44, 1, 0.03), glass, -0.56, 1.77, 0);
  },
  /** A handset. */
  phone({ put, wall, tint }) {
    put(box(1.7, 0.8, 2.3, 0.3), wall, 0, 0.15, 0);
    put(column(0.5, 0.5, 0.1, 28), tint, 0.35, 0.96, 0);
    put(new THREE.TorusGeometry(0.95, 0.2, 10, 24, Math.PI), tint, -0.25, 1.25, 0, 0, Math.PI / 2);
    for (const z of [-0.95, 0.95]) put(column(0.36, 0.3, 0.4, 20), tint, -0.25, 0.96, z);
  },
};
