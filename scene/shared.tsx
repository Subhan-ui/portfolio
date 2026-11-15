"use client";

import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";

export const FONT = "/fonts/mona-600.woff";
export const FONT_BOLD = "/fonts/mona-700.woff";

export const PAL = {
  bg: "#ecedea",
  ink: "#16181d",
  emerald: "#0e6b57",
  emeraldGlow: "#3fbf98",
  ivory: "#f7f7f3",
  graphite: "#23272f",
  brass: "#c4a062",
  sage: "#a9c2b4",
  stone: "#d9dbd5",
};

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Layout facts the scene needs: is the screen wide enough to put text left and 3D right? */
export function useLayout() {
  const { width, height } = useThree((s) => s.size);
  const wide = width / Math.max(height, 1) > 1.15;
  return {
    wide,
    /** Horizontal offset that pushes the 3D focus to the right of the text column. */
    side: 0,
  };
}
