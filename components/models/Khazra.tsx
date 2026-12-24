"use client";

import { useState, type CSSProperties } from "react";
import shared from "./shared.module.css";
import styles from "./Khazra.module.css";

const DEPARTMENTS = ["Transport", "Buildings", "Energy", "Waste"];
const TONNES: Record<number, number[]> = {
  2024: [420, 310, 265, 120],
  2025: [372, 296, 214, 108],
  2026: [305, 271, 168, 96],
};
const LARGEST = Math.max(...Object.values(TONNES).flat());
const percent = (n: number) => `${Math.round(n * 100)}%`;

/** Choose a year and a department. */
export default function Khazra() {
  const [year, setYear] = useState(2026);
  const [chosen, setChosen] = useState(0);
  const values = TONNES[year];
  const share = values[chosen] / values.reduce((a, b) => a + b);
  const before = TONNES[year - 1]?.[chosen];

  return (
    <div className={`${shared.shot} ${styles.emissions}`}>
      <div
        className={`${shared.window} ${styles.window}`}
        role="group"
        aria-label="Working model of an emissions screen, with invented data"
      >
        <div className={styles.head}>
          <b>Emissions, tonnes CO₂e</b>
          <div className={styles.years} role="group" aria-label="Year">
            {Object.keys(TONNES).map((y) => (
              <button key={y} aria-pressed={+y === year} onClick={() => setYear(+y)}>
                {y}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.bars}>
          {DEPARTMENTS.map((name, i) => (
            <button key={name} aria-pressed={i === chosen} onClick={() => setChosen(i)}>
              <span>{name}</span>
              <u style={{ "--v": `${(values[i] / LARGEST) * 100}%` } as CSSProperties} />
              <span>{values[i]}</span>
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {DEPARTMENTS[chosen]} is {percent(share)} of the {year} total
          {before ? `, down ${percent(1 - values[chosen] / before)} from ${year - 1}.` : "."}
        </p>
      </div>
    </div>
  );
}
