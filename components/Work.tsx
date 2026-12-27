import type { ReactNode } from "react";
import { projects, type Project } from "@/lib/content";
import InMind from "./models/InMind";
import Khazra from "./models/Khazra";
import Loza from "./models/Loza";
import SkinSync from "./models/SkinSync";
import StreamVerse from "./models/StreamVerse";
import Sheets from "./Sheets";
import styles from "./Work.module.css";

const MODELS: [id: keyof typeof projects, model: ReactNode][] = [
  ["inmind", <InMind key="i" />],
  ["streamverse", <StreamVerse key="s" />],
  ["skinsync", <SkinSync key="k" />],
  ["khazra", <Khazra key="h" />],
  ["loza", <Loza key="l" />],
];

export default function Work() {
  return (
    <section id="work" className={styles.work}>
      <div className={styles.head}>
        <h2>Selected work</h2>
        <p>Each screen is a small working model with invented data. Try them.</p>
      </div>
      <Sheets>
        {MODELS.map(([id, model]) => {
          const project: Project = projects[id];
          return (
            <article key={id} className={`${styles.sheet} ${styles[id]}`}>
              <div className={styles.in} data-sheet>
                <div className={styles.words}>
                  <h3>{project.name}</h3>
                  <p className={styles.about}>{project.about}</p>
                  <p>{project.part}</p>
                  <p className={styles.tech}>{project.tech}</p>
                  {project.link && (
                    <a className="btn" href={project.link.href}>
                      {project.link.label}
                    </a>
                  )}
                </div>
                <div className={styles.model}>{model}</div>
              </div>
            </article>
          );
        })}
      </Sheets>
    </section>
  );
}
