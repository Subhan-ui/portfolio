"use client";

import { useEffect, useState } from "react";
import { say } from "../Toast";
import shared from "./shared.module.css";
import styles from "./StreamVerse.module.css";

const PLATFORMS = ["Platform A", "Platform B", "Platform C", "Platform D"];
const two = (n: number) => String(n).padStart(2, "0");

/** Choose platforms, go live, end the stream. */
export default function StreamVerse() {
  const [on, setOn] = useState([true, true, true, false]);
  const [live, setLive] = useState(true);
  const [seconds, setSeconds] = useState(42);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      if (!document.hidden) setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [live]);

  const toggle = (i: number) => {
    const next = on.map((v, j) => (j === i ? !v : v));
    if (next.some(Boolean)) setOn(next);
    else say("Keep at least one platform selected.");
  };

  return (
    <div
      className={`${shared.shot} ${styles.stream} ${live ? styles.live : ""}`}
      role="group"
      aria-label="Working model of a streaming app"
    >
      <div className={`${shared.phone} ${styles.phone}`}>
        <svg viewBox="0 0 150 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="150" height="300" fill="#4b2a8c" />
          <path d="M0 220Q40 160 75 190T150 160V300H0z" fill="#8a4fd0" />
          <path d="M0 256Q50 214 90 240T150 220V300H0z" fill="#f0719a" />
          <circle cx="104" cy="96" r="24" fill="#ffd0a8" />
        </svg>
        <span className={styles.tag}>{live ? `Live ${two(Math.floor(seconds / 60))}:${two(seconds % 60)}` : "Ready"}</span>
        <button
          className={styles.go}
          onClick={() => {
            setLive(!live);
            setSeconds(0);
          }}
        >
          {live ? "End stream" : "Go live"}
        </button>
      </div>
      <svg className={styles.wires} viewBox="0 0 96 266" preserveAspectRatio="none" aria-hidden="true">
        {[28, 98, 168, 238].map((y, i) => (
          <path key={y} d={`M0 133C50 133 46 ${y} 96 ${y}`} className={on[i] ? styles.on : undefined} />
        ))}
      </svg>
      <div className={styles.platforms}>
        {PLATFORMS.map((name, i) => (
          <button key={name} aria-pressed={on[i]} onClick={() => toggle(i)}>
            {name}
            <small>{on[i] ? (live ? "Receiving" : "Selected") : "Off"}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
