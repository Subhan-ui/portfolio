"use client";

import { useEffect, useState } from "react";
import shared from "./shared.module.css";
import styles from "./Loza.module.css";

const TOOLS = [
  {
    name: "Summary",
    text: "Sara wants to launch on Monday. Ali needs two more days to test. We agreed on Wednesday.",
    result: "Launch on Wednesday, after two more days of testing.",
  },
  {
    name: "Reply",
    text: "Hi, can we move our call from Tuesday to Thursday at 3 pm?",
    result: "Hi, Thursday at 3 pm works for me. I have moved the call. See you then.",
  },
  {
    name: "Tasks",
    text: "Ali will finish testing on Tuesday. Sara will write the launch email.",
    result: "Ali: finish testing by Tuesday. Sara: write the launch email.",
  },
];

/** Choose a tool and run it. The result arrives word by word. */
export default function Loza() {
  const [chosen, setChosen] = useState(0);
  /** How many words have arrived; undefined before the first run. */
  const [words, setWords] = useState<number>();
  const tool = TOOLS[chosen];
  const all = tool.result.split(" ");
  const running = words !== undefined && words < all.length;

  useEffect(() => {
    if (!running) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setWords(still ? all.length : words + 1), words ? 70 : 350);
    return () => clearTimeout(timer);
  }, [running, words, all.length]);

  return (
    <div className={`${shared.shot} ${styles.tools}`}>
      <div
        className={`${shared.window} ${styles.window}`}
        role="group"
        aria-label="Working model of an AI tools screen, with invented data"
      >
        <div className={styles.tabs} role="group" aria-label="Tool">
          {TOOLS.map((t, i) => (
            <button
              key={t.name}
              aria-pressed={i === chosen}
              onClick={() => {
                setChosen(i);
                setWords(undefined);
              }}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div className={styles.field}>
          <span>Your text</span>
          <p tabIndex={0}>{tool.text}</p>
        </div>
        <button className={styles.run} aria-disabled={running} onClick={() => !running && setWords(0)}>
          {running ? "Running" : words ? "Run again" : "Run tool"}
        </button>
        <div className={styles.field}>
          <span>Result</span>
          <p className={styles.result} tabIndex={0} aria-live="polite" aria-busy={running}>
            {words === undefined ? "Run the tool to see its result." : all.slice(0, words).join(" ")}
          </p>
        </div>
      </div>
    </div>
  );
}
