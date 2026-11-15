"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, SMAA, Vignette } from "@react-three/postprocessing";
import { Environment, Grid, Lightformer } from "@react-three/drei";
import { useEffect, useState } from "react";
import Gallery from "./Gallery";
import Rig from "./Rig";
import Stack from "./Stack";
import { PAL } from "./shared";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Soft contact shading (ambient occlusion) gives the layers a real, photographed feel. Skipped on small screens. */
function Finish() {
  const width = useThree((s) => s.size.width);
  if (width < 760) return null;
  return (
    <EffectComposer multisampling={0}>
      <N8AO halfRes aoRadius={1.1} intensity={2.4} distanceFalloff={0.8} color="#16181d" />
      <SMAA />
      <Vignette offset={0.3} darkness={0.32} />
    </EffectComposer>
  );
}

function Scene() {
  return (
    <>
      <color attach="background" args={[PAL.bg]} />
      <fog attach="fog" args={[PAL.bg, 15, 38]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 11, 7]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} position={[0, 6, 4]} scale={[12, 4, 1]} rotation-x={Math.PI / 2.4} />
        <Lightformer intensity={1.2} position={[-7, 2, 2]} scale={[4, 6, 1]} rotation-y={Math.PI / 2} />
        <Lightformer intensity={1.0} position={[7, 3, -2]} scale={[4, 6, 1]} rotation-y={-Math.PI / 2} color="#fff6e8" />
        <Lightformer intensity={0.6} position={[0, -4, 0]} scale={[12, 12, 1]} rotation-x={-Math.PI / 2} color="#dcdfd8" />
      </Environment>

      <mesh rotation-x={-Math.PI / 2} position={[0, -1.6, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial transparent opacity={0.14} />
      </mesh>
      <Grid
        position={[0, -1.599, 0]}
        infiniteGrid
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#d6d8d1"
        sectionSize={2.5}
        sectionThickness={1}
        sectionColor="#c4c8bf"
        fadeDistance={32}
        fadeStrength={1.6}
      />

      <Stack />
      <Gallery />
      <Rig />
      <Finish />
    </>
  );
}

/** The fixed 3D backdrop. Everything in it is driven by the page scroll (see lib/story.ts). */
export default function World() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => setOk(hasWebGL()), []);
  if (!ok) return null;
  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 32, position: [2.8, 2.3, 9.4], near: 0.1, far: 120 }}
        gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
