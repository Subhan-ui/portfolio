"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, MOVES, ScrollTrigger } from "@/lib/motion";

/** Eases the steps of a mouse wheel. Touch, the keyboard and the scrollbar stay the browser's own. */
export default function SmoothScroll() {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(`${MOVES} and (pointer: fine)`, () => {
      const lenis = new Lenis({ lerp: 0.12, allowNestedScroll: true, anchors: true });
      const run = (seconds: number) => lenis.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(run);
      return () => {
        gsap.ticker.remove(run);
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, []);
  return null;
}
