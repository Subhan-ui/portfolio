"use client";

import { useEffect, useRef, type FocusEvent, type ReactNode } from "react";
import { gsap, MOVES } from "@/lib/motion";
import styles from "./Work.module.css";

/** Projects lie on each other like sheets: each one slides over the one before, which sinks back a little. */
export default function Sheets({ children }: { children: ReactNode }) {
  const pile = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = gsap.matchMedia();
    // The same condition as in Work.module.css, where the sheets stick.
    media.add(`${MOVES} and (min-width: 1000px) and (min-height: 660px)`, () => {
      const sheets = [...pile.current!.children];
      sheets.slice(0, -1).forEach((sheet, i) => {
        gsap.to(sheet.querySelector("[data-sheet]"), {
          yPercent: -14,
          opacity: 0.25,
          ease: "none",
          scrollTrigger: { trigger: sheets[i + 1], start: "top bottom", end: "top top+=64", scrub: true },
        });
      });
    });
    return () => media.revert();
  }, []);

  /** The keyboard can reach a sheet that lies under others, so bring it back up. */
  const uncover = (e: FocusEvent) => {
    const sheets = [...pile.current!.children] as HTMLElement[];
    const i = sheets.findIndex((s) => s.contains(e.target));
    if (!sheets[i + 1] || !e.target.matches(":focus-visible")) return;
    // Where the next sheet would be if it didn't stick, and where it must be to leave this control in view.
    const next = pile.current!.getBoundingClientRect().top + sheets.slice(0, i + 1).reduce((sum, s) => sum + s.offsetHeight, 0);
    const missing = e.target.getBoundingClientRect().bottom + 140 - next;
    if (missing > 0) window.scrollBy({ top: -missing, behavior: "instant" });
  };

  return (
    <div ref={pile} className={styles.pile} onFocus={uncover}>
      {children}
    </div>
  );
}
