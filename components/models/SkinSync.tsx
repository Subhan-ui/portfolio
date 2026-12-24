"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import shared from "./shared.module.css";
import styles from "./SkinSync.module.css";

const MEASURES = ["Hydration", "Texture", "Tone"];
const SAMPLES = [
  [72, 58, 81],
  [64, 82, 73],
  [85, 71, 78],
];

/** Press a measure to see it, or analyze the next sample photo. */
export default function SkinSync() {
  const [sample, setSample] = useState(0);
  const [measure, setMeasure] = useState<number>();
  const [busy, setBusy] = useState(false);
  const again = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);

  useEffect(() => {
    if (!busy) {
      if (refocus.current) again.current?.focus({ preventScroll: true });
      refocus.current = false;
      return;
    }
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () => {
        setSample((s) => (s + 1) % SAMPLES.length);
        setBusy(false);
      },
      quick ? 300 : 1100,
    );
    return () => clearTimeout(timer);
  }, [busy]);

  const values = SAMPLES[sample];
  const shown = measure === undefined ? Math.round(values.reduce((a, b) => a + b) / values.length) : values[measure];

  return (
    <div className={`${shared.shot} ${styles.skin}`} role="group" aria-label="Working model of a facial analysis app">
      <div className={`${shared.phone} ${styles.phone}`}>
        <b>Your results</b>
        <svg
          viewBox="0 0 164 150"
          role="img"
          aria-label={busy ? "Analyzing" : `${measure === undefined ? "Overall" : MEASURES[measure]}: ${shown}`}
        >
          <circle cx="82" cy="75" r="60" fill="none" stroke="#f3dfd8" strokeWidth="13" />
          <circle
            className={styles.ring}
            cx="82"
            cy="75"
            r="60"
            fill="none"
            stroke="#b4422f"
            strokeWidth="13"
            pathLength="100"
            strokeDasharray={`${busy ? 0 : shown} 100`}
            transform="rotate(-90 82 75)"
          />
          <text x="82" y="82" fontSize="42" fontWeight="700" textAnchor="middle" fill="#101627">
            {busy ? "…" : shown}
          </text>
          <text x="82" y="102" fontSize="14" textAnchor="middle" fill="#5d4a45">
            {busy ? "Analyzing" : measure === undefined ? "Overall" : MEASURES[measure]}
          </text>
        </svg>
        <div className={styles.measures}>
          {MEASURES.map((name, i) => (
            <button
              key={name}
              aria-pressed={i === measure}
              style={{ "--v": `${busy ? 0 : values[i]}%` } as CSSProperties}
              onClick={() => !busy && setMeasure(i === measure ? undefined : i)}
            >
              <span>{name}</span>
              <span>{busy ? "" : values[i]}</span>
            </button>
          ))}
        </div>
        <button
          ref={again}
          className={styles.again}
          disabled={busy}
          onClick={() => {
            refocus.current = true;
            setMeasure(undefined);
            setBusy(true);
          }}
        >
          {busy ? "Analyzing photo" : "Analyze a new photo"}
        </button>
      </div>
    </div>
  );
}
