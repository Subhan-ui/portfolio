"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { chapter, chapterFor } from "@/lib/store";
import { measureStory, story } from "@/lib/story";

/** Smooth scrolling + the loop that turns scroll position into story time for the 3D scene. */
export default function Driver() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduced ? null : new Lenis({ lerp: 0.09, anchors: true, smoothWheel: true });

    let raf = 0;
    const loop = (time: number) => {
      lenis?.raf(time);
      story.t = measureStory();
      chapter.set(chapterFor(story.t));
      const bar = document.getElementById("progress");
      if (bar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onPointer = (e: PointerEvent) => {
      story.px = (e.clientX / window.innerWidth) * 2 - 1;
      story.py = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      lenis?.destroy();
    };
  }, []);
  return null;
}
