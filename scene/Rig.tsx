"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { clamp, lerp, seg, smooth, story } from "@/lib/story";
import { live } from "./live";
import { platform } from "./Stack";
import { usePrefersReducedMotion } from "./shared";

type Shot = { tgt: THREE.Vector3; pos: THREE.Vector3 };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function mix(a: Shot, b: Shot, k: number): Shot {
  const e = smooth(k);
  return { tgt: a.tgt.clone().lerp(b.tgt, e), pos: a.pos.clone().lerp(b.pos, e) };
}

/** Camera choreography: a target and a position for every moment of the story. */
function shotAt(t: number, wide: boolean): Shot {
  const side = 0;
  const hero: Shot = { tgt: V(side, 0.35, 0), pos: V(side + 0.3, 2.3, 9.4) };
  const intro: Shot = { tgt: V(side, 0.6, 0), pos: V(side + 0.2, 3.2, 10.5) };
  const layer = (a: number): Shot => {
    const y = 2.55 - clamp(a, 0, 3) * 1.35;
    return { tgt: V(side, y - 0.15, 0.6), pos: V(side + 0.15, y + 4.3, 9.0) };
  };
  const overview: Shot = (() => {
    const c = platform(1.5, wide);
    return { tgt: V(c.x, c.y + 0.3, c.z), pos: V(c.x + 0.8, c.y + 4.2, c.z + 11.5) };
  })();
  const role = (a: number): Shot => {
    const p = platform(clamp(a, 0, 3), wide);
    return { tgt: V(p.x, p.y + 0.45, p.z), pos: V(p.x + 1.7, p.y + 3.1, p.z + 8.6) };
  };
  const gx = 0;
  const work: Shot = { tgt: V(gx, 1.1, 0), pos: V(gx, 1.45, 8.4) };
  const final: Shot = { tgt: V(side, 0.35, 0), pos: V(side - 0.4, 2.6, 9.8) };

  if (t <= 1) return mix(hero, intro, t);
  if (t <= 2) return mix(intro, layer(0), t - 1);
  if (t <= 5) return layer(t - 2);
  if (t <= 6) return mix(layer(3), overview, t - 5);
  if (t <= 7) return mix(overview, role(0), t - 6);
  if (t <= 10) return role(t - 7);
  if (t <= 11) return mix(role(3), work, t - 10);
  if (t <= 16) return work;
  return mix(work, final, t - 16);
}

export default function Rig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const reduced = usePrefersReducedMotion();
  const look = useMemo(() => new THREE.Vector3(0, 0.4, 0), []);
  const first = useMemo(() => ({ done: false }), []);

  useFrame((_, dt) => {
    // Smooth the story time so the scene glides even with wheel-step scrolling.
    const k = first.done ? 1 - Math.exp(-(reduced ? 20 : 5.5) * Math.min(dt, 0.1)) : 1;
    live.t += (story.t - live.t) * k;

    const wide = size.width / Math.max(size.height, 1) > 1.15;
    const shot = shotAt(live.t, wide);

    if (!wide) {
      // Phones: text sits in the lower half, so lift the subject and step back a little.
      const t = live.t;
      const hero = 1 - seg(t, 0, 1);
      const work = seg(t, 10.5, 11.5) * (1 - seg(t, 16.2, 17));
      const lift = lerp(lerp(1.3, 3.1, hero), 1.75, work);
      const back = lerp(lerp(1.45, 2.25, hero), 2.15, work);
      const off = shot.pos.clone().sub(shot.tgt).multiplyScalar(back);
      shot.tgt.y -= lift;
      shot.pos.copy(shot.tgt).add(off);
    }
    if (wide) {
      // Desktop: slide the frame so the subject sits in the right half, clear of the text column.
      const aspect = size.width / Math.max(size.height, 1);
      const dist = shot.pos.distanceTo(shot.tgt);
      const shift = dist * Math.tan(THREE.MathUtils.degToRad(16)) * aspect * 0.46;
      shot.tgt.x -= shift;
      shot.pos.x -= shift;
    }
    // Subtle pointer parallax.
    if (!reduced) {
      shot.pos.x += story.px * 0.35;
      shot.pos.y += story.py * 0.2;
    }

    const c = first.done ? 1 - Math.exp(-6 * Math.min(dt, 0.1)) : 1;
    camera.position.lerp(shot.pos, c);
    look.lerp(shot.tgt, c);
    camera.lookAt(look);
    first.done = true;
  }, -1);

  return null;
}
