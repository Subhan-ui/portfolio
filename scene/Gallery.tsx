"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { projects } from "@/lib/content";
import { clamp, seg } from "@/lib/story";
import { live } from "./live";
import { drawers } from "./screens";
import { PAL, useLayout, usePrefersReducedMotion } from "./shared";

const PHONE = new Set(["skinsync", "streamverse"]);

function useScreenTexture(slug: keyof typeof drawers, phone: boolean) {
  const { tex, redraw } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = phone ? 420 : 1024;
    canvas.height = phone ? 860 : 640;
    const g = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const redraw = () => {
      g.clearRect(0, 0, canvas.width, canvas.height);
      drawers[slug](g, canvas.width, canvas.height);
      tex.needsUpdate = true;
    };
    redraw();
    return { tex, redraw };
  }, [slug, phone]);
  // Redraw once the web font is ready so the screen text uses Mona Sans.
  useEffect(() => {
    document.fonts?.ready.then(redraw).catch(() => {});
  }, [redraw]);
  return tex;
}

function Screen({ index }: { index: number }) {
  const p = projects[index];
  const phone = PHONE.has(p.slug);
  const tex = useScreenTexture(p.slug, phone);
  const ref = useRef<THREE.Group>(null!);
  const { wide } = useLayout();
  const reduced = usePrefersReducedMotion();
  const w = phone ? 1.12 : 3.4;
  const h = phone ? 2.3 : 2.125;

  useFrame((state) => {
    const t = live.t;
    const vis = seg(t, 10.5, 11.5) * (1 - seg(t, 16.3, 17.1));
    const d = index - (t - 12);
    const g = ref.current;
    g.visible = vis > 0.01 && Math.abs(d) < 3.2;
    if (!g.visible) return;
    const gx = 0;
    const spacing = wide ? 3.9 : 3.6;
    const float = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.8 + index) * 0.05;
    g.position.set(gx + d * spacing, 1.15 + float + (1 - vis) * -1.2, -Math.abs(d) * 1.9);
    g.rotation.set(0, clamp(-d * 0.55, -1, 1), 0);
    const near = clamp(1 - Math.abs(d) / 2.8);
    g.scale.setScalar(vis * (0.75 + near * 0.25));
  });

  return (
    <group ref={ref} visible={false}>
      <RoundedBox args={[w + 0.12, h + 0.12, 0.08]} radius={phone ? 0.12 : 0.06} smoothness={4} castShadow>
        <meshPhysicalMaterial color={PAL.graphite} roughness={0.3} clearcoat={0.8} />
      </RoundedBox>
      <mesh position={[0, 0, 0.042]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {!phone && (
        <mesh position={[0, -h / 2 - 0.36, -0.25]} rotation-x={-0.25}>
          <boxGeometry args={[0.5, 0.06, 0.4]} />
          <meshStandardMaterial color={PAL.brass} metalness={0.8} roughness={0.3} />
        </mesh>
      )}
    </group>
  );
}

export default function Gallery() {
  return (
    <group>
      {projects.map((p, i) => (
        <Screen key={p.slug} index={i} />
      ))}
    </group>
  );
}
