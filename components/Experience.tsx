"use client";

import { useState, type CSSProperties } from "react";
import { education, jobs } from "@/lib/content";
import styles from "./Experience.module.css";

/** How far each step reaches, from the first job to today: its height on a computer, its width on a phone. */
const HEIGHTS = [34, 49, 65, 82, 100];
const WIDTHS = [56, 67, 78, 89, 100];

export default function Experience() {
  const [chosen, setChosen] = useState(0);
  return (
    <section className="band" id="experience">
      <h2>Experience</h2>
      <p className="intro">3 years, including internships.</p>
      <div className={styles.career}>
        <div className={styles.steps} role="group" aria-label="Career steps">
          {jobs
            .map((job, i) => (
              <button
                key={job.short}
                aria-pressed={i === chosen}
                onClick={() => setChosen(i)}
                style={
                  {
                    "--h": `${HEIGHTS.at(-1 - i)}%`,
                    "--w": `${WIDTHS.at(-1 - i)}%`,
                    "--tint": `${10 + (jobs.length - 1 - i) * 5}%`,
                  } as CSSProperties
                }
              >
                <b>{job.short}</b>
                <span>{job.when}</span>
                {job.note && <span>{job.note}</span>}
              </button>
            ))
            .reverse()}
        </div>
        {/* All jobs share one place, as tall as the longest, so nothing moves when another one is chosen. */}
        <div className={styles.all}>
          {jobs.map((job, i) => (
            <article key={job.short} className={i === chosen ? styles.on : undefined}>
              <p className={styles.job}>
                {job.company}. {job.role}. {job.when}
              </p>
              <h3>{job.summary}</h3>
              {job.figures && (
                <div className={styles.figures}>
                  {job.figures.map(([figure, meaning]) => (
                    <div key={meaning}>
                      <b>{figure}</b>
                      <span>{meaning}</span>
                    </div>
                  ))}
                </div>
              )}
              <ul>
                {job.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
      <p className={styles.education}>
        <b>{education.degree}</b>, {education.rest}
      </p>
    </section>
  );
}
