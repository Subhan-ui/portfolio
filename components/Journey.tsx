"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, MOVES } from "@/lib/motion";
import { CORNERS, HOME, orderAt } from "@/lib/town/journey";
import { Simulation } from "@/lib/town/simulation";
import styles from "./Hero.module.css";
import type { Pose, Scene } from "./town/scene";

type Shot = Partial<Pose>;
/** The camera on wide and on narrow screens: the whole town first, right under the words, then one stop for each text. */
const SHOTS: Record<"wide" | "narrow", { start: Pose; stops: [Shot, Shot, Shot] }> = {
  wide: {
    start: { x: -1.25, z: 0, zoom: 1.22, angle: 0.36, height: 0.5, right: 0, down: 0 },
    stops: [
      { x: -14, z: -2.5, zoom: 2.5, angle: 0.62, height: 0.62, right: 0.3, down: 0.04 },
      { x: 0, z: -4.5, zoom: 2.6, angle: 0.3, height: 0.6, right: 0.3, down: 0.04 },
      { x: 13.2, z: -6.6, zoom: 3.3, angle: -0.12, height: 0.46, right: 0.26, down: 0.06 },
    ],
  },
  narrow: {
    start: { x: -1.25, z: 0, zoom: 1.75, angle: 0.9, height: 0.56, right: 0, down: 0 },
    stops: [
      { x: -14, z: -2.5, zoom: 2.9, angle: 0.9, height: 0.66, down: -0.28 },
      { x: 0.5, z: -5, zoom: 2.9, angle: 0.5, height: 0.66, down: -0.28 },
      { x: 13.2, z: -6.8, zoom: 3.9, angle: -0.1, height: 0.5, down: -0.28 },
    ],
  },
};
/** Also in Hero.module.css. */
const WIDE = "(min-width: 760px) and (min-aspect-ratio: 1/1)";
/** When the camera and the order reach each stop, in screens scrolled. The texts are 1.1 screens apart (Hero.module.css). */
const STOPS = [1.05, 2.15, 3.25];
const TRIP: [corner: number, from: number, to: number][] = [
  [1.8, 0.3, 1.05],
  [3, 1.15, 1.35],
  [4.55, 1.4, 2.15],
  [CORNERS, 2.3, 3.2],
];

/** The live town behind the first screen. Scrolling carries one order through it. */
export default function Journey() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"waiting" | "ready" | "none">("waiting");

  useEffect(() => {
    const box = stage.current!;
    const hero = box.closest("section")!;
    const sim = new Simulation();
    const pose: Pose = { ...SHOTS.wide.start };
    const trip = { corner: 0 };
    /** The town moves down by `by` to make room for the words, as long as `on` is 1. */
    const room = { by: 0, on: 1 };
    const media = gsap.matchMedia();
    let scene: Scene | undefined;
    let frame = 0;
    let closed = false;
    let home = false;
    sim.warmUp();
    sim.setTraffic(1);

    const draw = (dt: number) => {
      scene!.pose({ ...pose, down: pose.down + room.by * room.on });
      const order = orderAt(trip.corner);
      scene!.carry(order);
      if (trip.corner > CORNERS - 0.02 !== home) {
        home = !home;
        if (home) scene!.cheer(HOME);
      }
      scene!.frame(dt);
    };

    const makeRoom = () => {
      if (!scene) return;
      const words = hero.querySelector<HTMLElement>("[data-words]")!.lastElementChild as HTMLElement;
      const bottom = (words.offsetTop + words.offsetHeight + 14) / box.clientHeight;
      room.by = scene.top(SHOTS[matchMedia(WIDE).matches ? "wide" : "narrow"].start) - (1 - 2 * bottom);
    };

    media.add({ wide: WIDE, moves: MOVES }, ({ conditions }) => {
      const { start, stops } = SHOTS[conditions!.wide ? "wide" : "narrow"];
      Object.assign(pose, start);
      if (!conditions!.moves) return;
      const line = gsap.timeline({
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom bottom", scrub: 0.6 },
      });
      line.fromTo(room, { on: 1 }, { on: 0, ease: "sine.inOut", duration: 0.7 }, 0.1);
      stops.forEach((stop, i) => {
        const from = i ? STOPS[i - 1] + 0.2 : 0.1;
        line.to(pose, { ...stop, ease: "sine.inOut", duration: STOPS[i] - 0.15 - from }, from);
      });
      for (const [corner, from, to] of TRIP) line.to(trip, { corner, ease: "none", duration: to - from }, from);
      line.set({}, {}, STOPS[2] + 0.05);
    });

    const still = !matchMedia(MOVES).matches;
    const redraw = new ResizeObserver(() => {
      makeRoom();
      if (scene && still) draw(9);
    });
    let visible = true;
    const seen = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    seen.observe(box);

    const load = async () => {
      try {
        const { createScene } = await import("./town/scene");
        if (closed) return;
        scene = createScene(box, canvas.current!, sim, "day");
        makeRoom();
        draw(still ? 9 : 0);
        setState("ready");
        redraw.observe(box);
        if (still) return;
        let last = performance.now();
        const loop = (now: number) => {
          frame = requestAnimationFrame(loop);
          // A frame can carry a time from before the town was built.
          const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
          last = now;
          if (!visible || document.hidden) return;
          sim.tick(dt);
          draw(dt);
        };
        frame = requestAnimationFrame(loop);
      } catch {
        if (!closed) setState("none");
      }
    };
    // The words come first. Three.js is large, so it waits until the page is up.
    const timer = setTimeout(load, 60);

    return () => {
      closed = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      seen.disconnect();
      redraw.disconnect();
      media.revert();
      scene?.dispose();
    };
  }, []);

  return (
    <div className={`${styles.stage} ${styles[state]}`} ref={stage}>
      {state === "none" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/town-day.webp" alt="" width={1600} height={1000} />
      ) : (
        <canvas ref={canvas} aria-hidden="true" />
      )}
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/town-day.webp" alt="" width={1600} height={1000} />
      </noscript>
    </div>
  );
}
