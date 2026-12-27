"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { education, jobs } from "@/lib/content";
import { gsap, MOVES, ScrollTrigger } from "@/lib/motion";
import styles from "./Experience.module.css";

/** How far each step reaches, from the first job to today: its height on a computer, its width on a phone. */
const HEIGHTS = [34, 49, 65, 82, 100];
const WIDTHS = [64, 73, 82, 91, 100];
/** Oldest first, as the steps stand on the page. */
const climb = [...jobs].reverse();

export default function Experience() {
  const [chosen, setChosen] = useState(climb.length - 1);
  const steps = useRef<HTMLDivElement>(null);
  const parcel = useRef<HTMLElement>(null);
  const move = useRef<(to: number) => void>(undefined);

  useEffect(() => {
    const box = steps.current!;
    const item = parcel.current!;
    const buttons = [...box.querySelectorAll("button")];
    let at = climb.length - 1;
    let line: gsap.core.Timeline | undefined;

    /** On top of a step on a computer, at the end of it on a phone. */
    const place = (i: number) => {
      const b = buttons[i];
      const upright = getComputedStyle(box).display === "grid";
      const size = item.offsetWidth;
      return upright
        ? { x: b.offsetLeft + 18, y: b.offsetTop - size, upright }
        : { x: b.offsetLeft + b.offsetWidth - size - 14, y: b.offsetTop + (b.offsetHeight - size) / 2, upright };
    };
    const stand = (i: number) => {
      const { x, y } = place(i);
      return { x, y, autoAlpha: 1 };
    };
    const settle = () => {
      line?.kill();
      gsap.set(item, stand(at));
    };
    /** One hop, in an arc over the higher of the two steps. */
    const hop = (to: gsap.core.Timeline, from: number, i: number) => {
      const [a, b] = [place(from), place(i)];
      if (!b.upright) return to.to(item, { x: b.x, y: b.y, duration: 0.45, ease: "power3.out" });
      const top = Math.min(a.y, b.y) - 46;
      return to
        .to(item, { x: b.x, duration: 0.5, ease: "none" })
        .to(item, { y: top, duration: 0.22, ease: "power2.out" }, "<")
        .to(item, { y: b.y, duration: 0.28, ease: "power2.in" }, ">");
    };

    const resize = new ResizeObserver(settle);
    resize.observe(box);

    const media = gsap.matchMedia();
    media.add(MOVES, () => {
      move.current = (to) => {
        line?.kill();
        line = hop(gsap.timeline(), at, to);
        at = to;
      };
      // The first time it comes into view, the parcel climbs the whole career.
      const first = ScrollTrigger.create({
        trigger: box,
        start: "top 60%",
        once: true,
        onEnter() {
          if (at !== climb.length - 1) return;
          line?.kill();
          line = gsap.timeline();
          line.set(item, stand(0));
          for (let i = 1; i < climb.length; i++) hop(line, i - 1, i);
        },
      });
      return () => {
        first.kill();
        move.current = undefined;
      };
    });
    media.add("(prefers-reduced-motion: reduce)", () => {
      move.current = (to) => {
        at = to;
        settle();
      };
    });
    return () => {
      line?.kill();
      resize.disconnect();
      media.revert();
    };
  }, []);

  return (
    <section className="band" id="experience">
      <h2>Experience</h2>
      <p className="intro">3 years so far. Press a step to read about it.</p>
      <div className={styles.career}>
        <div className={styles.steps} ref={steps} role="group" aria-label="Career steps">
          <i ref={parcel} className={styles.parcel} aria-hidden="true" />
          {climb.map((job, i) => (
            <button
              key={job.short}
              aria-pressed={i === chosen}
              onClick={() => {
                if (i === chosen) return;
                setChosen(i);
                move.current?.(i);
              }}
              style={{ "--h": `${HEIGHTS[i]}%`, "--w": `${WIDTHS[i]}%`, "--tint": `${42 + i * 12}%` } as CSSProperties}
            >
              <b>{job.short}</b>
              <span>{job.when}</span>
              {job.note && <span>{job.note}</span>}
            </button>
          ))}
        </div>
        {/* All jobs share one place, as tall as the longest, so nothing moves when another one is chosen. */}
        <div className={styles.all}>
          {climb.map((job, i) => (
            <article key={job.short} className={i === chosen ? styles.on : undefined}>
              <div>
                <h3>{job.summary}</h3>
                <p>
                  {job.company}. {job.role}. {job.when}
                </p>
              </div>
              <ul>
                {job.figures?.map(([figure, meaning]) => (
                  <li key={meaning}>
                    <b>{figure}</b> {meaning}
                  </li>
                ))}
                {job.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
      <p className={styles.education}>
        <b>{education.degree}</b>, {education.school}, {education.when}
      </p>
    </section>
  );
}
