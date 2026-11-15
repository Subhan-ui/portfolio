"use client";

import { Billboard, RoundedBox, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { experience, layers } from "@/lib/content";
import { clamp, lerp, seg } from "@/lib/story";
import { live } from "./live";
import { FONT, FONT_BOLD, PAL, useLayout, usePrefersReducedMotion } from "./shared";

/* ───────── geometry ───────── */

const W = 3.4;
const H = 0.32;
const D = 2.2;
const TILE_W = 0.72;
const TILE_D = 0.82;
const TILE_H = 0.1;
const GAP = 0.08;
const LIFT = 0.34;

const LOOK = [
  { slab: PAL.ivory, metal: 0.02, rough: 0.42, tile: PAL.emerald, text: "#ffffff" },
  { slab: PAL.emerald, metal: 0.05, rough: 0.38, tile: PAL.ivory, text: PAL.ink },
  { slab: PAL.graphite, metal: 0.1, rough: 0.4, tile: PAL.sage, text: PAL.ink },
  { slab: PAL.brass, metal: 0.85, rough: 0.3, tile: PAL.graphite, text: PAL.ivory },
];

/* ───────── story poses ───────── */

export type Pose = { x: number; y: number; z: number; ry: number };

/** Weights of each chapter transition at story time `t` (with a per-slab stagger). */
export function weights(t: number) {
  return {
    explode: seg(t, 0.9, 2.0),
    timeline: seg(t, 5.35, 6.6),
    distant: seg(t, 10.2, 11.0),
    final: seg(t, 16.25, 17.2),
  };
}

/** Where a timeline platform sits. r = 0 oldest role … 3 newest. */
export function platform(r: number, wide: boolean) {
  const sx = wide ? 0 : 0;
  return new THREE.Vector3(sx + (r - 1.5) * 2.9, -0.55 + r * 0.6, 1.0 - r * 1.35);
}

/** Slab i (0 = top layer) maps to role 3 - i, so the top layer is the current job. */
const roleOf = (i: number) => 3 - i;

function slabPose(i: number, t: number, time: number, side: number, wide: boolean, idle: boolean): Pose {
  const tt = t + (i - 1.5) * 0.08; // small cascade between slabs
  const w = weights(tt);
  const sway = idle ? Math.sin(time * 0.35) * 0.18 : 0;

  // 1. assembled stack (hero)
  let x = side;
  let y = 0.72 - i * 0.42;
  let z = 0;
  let ry = -0.62 + sway;

  // 2. exploded, focused layer slides forward
  const focus = clamp(1 - Math.abs(t - 2 - i));
  x = lerp(x, side, w.explode);
  y = lerp(y, 2.55 - i * 1.35, w.explode);
  z = lerp(z, focus * 0.9, w.explode);
  ry = lerp(ry, -0.42, w.explode);

  // 3. timeline platforms
  const p = platform(roleOf(i), wide);
  x = lerp(x, p.x, w.timeline);
  y = lerp(y, p.y, w.timeline);
  z = lerp(z, p.z, w.timeline);
  ry = lerp(ry, -0.28, w.timeline);

  // 4. far away while the project gallery is in front
  x = lerp(x, 0, w.distant);
  y = lerp(y, 0.9 - i * 0.42, w.distant);
  z = lerp(z, -11, w.distant);
  ry = lerp(ry, -0.62 + sway, w.distant);

  // 5. back together for the finale
  x = lerp(x, side, w.final);
  y = lerp(y, 0.72 - i * 0.42, w.final);
  z = lerp(z, 0, w.final);
  ry = lerp(ry, -0.62 + sway + (idle ? time * 0.0 : 0), w.final);

  return { x, y, z, ry };
}

/* ───────── glow texture (soft rounded rectangle) ───────── */

let glowTex: THREE.CanvasTexture | null = null;
function getGlow() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 360;
  const g = c.getContext("2d")!;
  g.filter = "blur(26px)";
  g.fillStyle = "#3fbf98";
  g.beginPath();
  g.roundRect(60, 60, 392, 240, 30);
  g.fill();
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

/* ───────── one slab with its skill tiles ───────── */

function Slab({ index }: { index: number }) {
  const { side, wide } = useLayout();
  const reduced = usePrefersReducedMotion();
  const group = useRef<THREE.Group>(null!);
  const glow = useRef<THREE.MeshBasicMaterial>(null!);
  const born = useRef(0); // seconds of intro played so far
  const tiles = useRef<(THREE.Group | null)[]>([]);
  const look = LOOK[index];
  const labels = layers[index].tiles;

  const slots = useMemo(() => {
    const cols = 4;
    return labels.map((_, k) => {
      const row = Math.floor(k / cols);
      const inRow = Math.min(cols, labels.length - row * cols);
      const col = k % cols;
      const offset = (cols - inRow) / 2;
      return {
        x: (col + offset - (cols - 1) / 2) * (TILE_W + GAP),
        z: (row - 0.5) * (TILE_D + GAP),
      };
    });
  }, [labels]);

  useFrame((state, delta) => {
    const t = live.t;
    const time = state.clock.elapsedTime;
    const p = slabPose(index, t, time, side, wide, !reduced);
    // Opening moment: the layers drop in and stack up, bottom layer first.
    // Advance with a capped step so the intro is never skipped by a slow first frame.
    born.current += Math.min(delta, 1 / 30);
    const k = reduced ? 1 : clamp((born.current - 0.25 - (3 - index) * 0.17) / 1.0);
    const intro = 1 - Math.pow(1 - k, 3);
    group.current.position.set(p.x, p.y + (1 - intro) * 3.2, p.z);
    group.current.rotation.set(0, p.ry + (1 - intro) * 0.7, 0);
    group.current.visible = k > 0;

    const w = weights(t);
    const skillFocus = clamp(1 - Math.abs(t - 2 - index)) * w.explode * (1 - w.timeline);
    const roleFocus = clamp(1 - Math.abs(t - 7 - roleOf(index))) * w.timeline * (1 - w.distant);
    glow.current.opacity = Math.max(skillFocus, roleFocus) * 0.9;

    tiles.current.forEach((tile, k) => {
      if (!tile) return;
      const lift = clamp(skillFocus * 1.5 - k * 0.06);
      const e = lift * lift * (3 - 2 * lift);
      tile.position.y = H / 2 + TILE_H / 2 - 0.03 + e * LIFT;
    });
  });

  return (
    <group ref={group}>
      <RoundedBox args={[W, H, D]} radius={0.06} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial color={look.slab} roughness={look.rough} metalness={look.metal} clearcoat={0.6} clearcoatRoughness={0.35} />
      </RoundedBox>
      <mesh position={[0, -H / 2 - 0.03, 0]} rotation-x={-Math.PI / 2} renderOrder={-1}>
        <planeGeometry args={[W * 1.5, D * 1.5]} />
        <meshBasicMaterial ref={glow} map={getGlow()} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      {labels.map((label, k) => (
        <group
          key={label}
          ref={(el) => {
            tiles.current[k] = el;
          }}
          position={[slots[k].x, H / 2 + TILE_H / 2 - 0.03, slots[k].z]}
        >
          <RoundedBox args={[TILE_W, TILE_H, TILE_D]} radius={0.035} smoothness={3} castShadow>
            <meshPhysicalMaterial color={look.tile} roughness={0.35} clearcoat={0.5} />
          </RoundedBox>
          <Text
            font={FONT}
            fontSize={label.length > 9 ? 0.105 : 0.13}
            maxWidth={TILE_W - 0.08}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            color={look.text}
            position={[0, TILE_H / 2 + 0.002, 0]}
            rotation-x={-Math.PI / 2}
          >
            {label}
          </Text>
        </group>
      ))}
    </group>
  );
}

/* ───────── request pulses travelling through the exploded stack ───────── */

const PULSES = 26;

function Pulses() {
  const { side } = useLayout();
  const reduced = usePrefersReducedMotion();
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const group = useRef<THREE.Group>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: PULSES }, (_, i) => ({
        x: ((i * 0.618) % 1) * (W - 0.6) - (W - 0.6) / 2,
        z: ((i * 0.382 + 0.2) % 1) * (D - 0.5) - (D - 0.5) / 2,
        phase: (i * 0.137) % 1,
        speed: 0.18 + ((i * 7) % 5) * 0.03,
      })),
    [],
  );

  useFrame((state) => {
    const t = live.t;
    const w = weights(t);
    const vis = w.explode * (1 - seg(t, 4.9, 5.45));
    group.current.position.set(side, 0, 0);
    group.current.rotation.y = -0.42;
    const top = 2.55;
    const bottom = 2.55 - 3 * 1.35;
    const time = reduced ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < PULSES; i++) {
      const s = seeds[i];
      const k = (s.phase + time * s.speed) % 1;
      const down = i % 2 === 0;
      const y = down ? lerp(top, bottom, k) : lerp(bottom, top, k);
      dummy.position.set(s.x, y, s.z);
      const fade = Math.sin(k * Math.PI);
      dummy.scale.setScalar(vis * (0.018 + fade * 0.022));
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[undefined, undefined, PULSES]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color={PAL.emeraldGlow} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/* ───────── timeline: path + role labels ───────── */

function Timeline() {
  const { wide } = useLayout();
  const pathMat = useRef<THREE.MeshBasicMaterial>(null!);
  const labelGroups = useRef<(THREE.Group | null)[]>([]);
  const titles = useRef<({ fillOpacity: number; color: THREE.Color | string } | null)[]>([]);
  const dates = useRef<({ fillOpacity: number } | null)[]>([]);

  const geo = useMemo(() => {
    const pts = [0, 1, 2, 3].map((r) => platform(r, wide).add(new THREE.Vector3(0, -0.42, 0)));
    pts.unshift(pts[0].clone().add(new THREE.Vector3(-2.2, -0.3, 0.9)));
    pts.push(pts[pts.length - 1].clone().add(new THREE.Vector3(2.0, 0.35, -1.0)));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    return new THREE.TubeGeometry(curve, 240, 0.022, 8, false);
  }, [wide]);

  const ink = useMemo(() => new THREE.Color(PAL.ink), []);
  const accent = useMemo(() => new THREE.Color(PAL.emerald), []);

  useFrame(() => {
    const t = live.t;
    const w = weights(t);
    const vis = w.timeline * (1 - w.distant);
    const progress = clamp((t - 5.8) / 4.6);
    const total = geo.index ? geo.index.count : 0;
    geo.setDrawRange(0, Math.floor(total * progress));
    pathMat.current.opacity = vis;
    pathMat.current.visible = vis > 0.02;

    for (let r = 0; r < 4; r++) {
      const focus = clamp(1 - Math.abs(t - 7 - r));
      const g = labelGroups.current[r];
      if (g) {
        // Hide labels completely outside the experience chapter (fading alone can leave a ghost).
        g.visible = vis > 0.02;
        g.scale.setScalar(0.9 + focus * 0.15);
      }
      const title = titles.current[r];
      if (title) {
        title.fillOpacity = vis * (0.45 + focus * 0.55);
        (title.color as THREE.Color).copy(ink).lerp(accent, focus);
      }
      const date = dates.current[r];
      if (date) date.fillOpacity = vis * (0.4 + focus * 0.5);
    }
  });

  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial ref={pathMat} color={PAL.brass} transparent opacity={0} toneMapped={false} />
      </mesh>
      {experience.map((role, r) => {
        const p = platform(r, wide);
        return (
          <Billboard key={role.company} position={[p.x, p.y + 0.95, p.z]}>
            <group
              ref={(el) => {
                labelGroups.current[r] = el;
              }}
            >
              <Text
                ref={(el: unknown) => {
                  titles.current[r] = el as { fillOpacity: number; color: THREE.Color };
                }}
                font={FONT_BOLD}
                fontSize={0.22}
                color={new THREE.Color(PAL.ink)}
                anchorX="center"
                anchorY="bottom"
                fillOpacity={0}
              >
                {role.company.replace(" Technologies", "").replace(" Solutions", "")}
              </Text>
              <Text
                ref={(el: unknown) => {
                  dates.current[r] = el as { fillOpacity: number };
                }}
                font={FONT}
                fontSize={0.13}
                color={PAL.ink}
                anchorX="center"
                anchorY="top"
                position={[0, -0.06, 0]}
                fillOpacity={0}
              >
                {`${role.start} – ${role.end}`}
              </Text>
            </group>
          </Billboard>
        );
      })}
    </group>
  );
}

export default function Stack() {
  return (
    <group>
      {layers.map((l, i) => (
        <Slab key={l.id} index={i} />
      ))}
      <Pulses />
      <Timeline />
    </group>
  );
}
