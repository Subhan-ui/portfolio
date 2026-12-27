import * as THREE from "three";

/** A box with round corners, standing on the ground: light catches every edge. */
export function box(w: number, h: number, d: number, r = 0.1): THREE.BufferGeometry {
  const bevel = Math.min(r, 0.09, h / 3);
  const x = w / 2 - r;
  const z = d / 2 - r;
  const corner = Math.max(r - bevel, 0.001);
  const shape = new THREE.Shape();
  shape.absarc(x, z, corner, 0, Math.PI / 2);
  shape.absarc(-x, z, corner, Math.PI / 2, Math.PI);
  shape.absarc(-x, -z, corner, Math.PI, 1.5 * Math.PI);
  shape.absarc(x, -z, corner, 1.5 * Math.PI, 2 * Math.PI);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: h - 2 * bevel,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 5,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}
/** A round column that stands on the ground. */
export function column(top: number, bottom: number, h: number, sides = 36): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(top, bottom, h, sides);
  g.translate(0, h / 2, 0);
  return g;
}
export const ball = (r: number, across = 20, down = 14): THREE.BufferGeometry => new THREE.SphereGeometry(r, across, down);
/** A flat outline made d thick. */
export function prism(points: [number, number][], d: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(...p))), { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

export type Put = (
  g: THREE.BufferGeometry,
  m: THREE.Material,
  x?: number,
  y?: number,
  z?: number,
  rx?: number,
  ry?: number,
  rz?: number,
) => void;

/** Collects pieces and joins them into one mesh for each material, so a whole building costs a few draw calls. */
export function assemble(parent: THREE.Object3D, build: (put: Put) => void, castShadow = true) {
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const at = new THREE.Object3D();
  build((g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    at.position.set(x, y, z);
    at.rotation.set(rx, ry, rz);
    at.updateMatrix();
    const piece = g.index ? g.toNonIndexed() : g;
    piece.applyMatrix4(at.matrix);
    pieces.set(m, [...(pieces.get(m) ?? []), piece]);
  });
  for (const [material, list] of pieces) {
    const size = list.reduce((n, g) => n + g.attributes.position.count * 3, 0);
    const joined = new THREE.BufferGeometry();
    for (const name of ["position", "normal"]) {
      const all = new Float32Array(size);
      let i = 0;
      for (const g of list) {
        all.set(g.attributes[name].array, i);
        i += g.attributes[name].count * 3;
      }
      joined.setAttribute(name, new THREE.BufferAttribute(all, 3));
    }
    const mesh = new THREE.Mesh(joined, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
