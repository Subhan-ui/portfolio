import type { ReactNode } from "react";
import { projects, type Project } from "@/lib/content";
import InMind from "./models/InMind";
import Khazra from "./models/Khazra";
import Loza from "./models/Loza";
import SkinSync from "./models/SkinSync";
import StreamVerse from "./models/StreamVerse";
import styles from "./Work.module.css";

function Card({ project, children }: { project: Project; children: ReactNode }) {
  return (
    <article className={styles.project}>
      {children}
      <h3>{project.name}</h3>
      <p>{project.about}</p>
      <p>
        {project.part}
        {project.link && (
          <>
            {" "}
            <a href={project.link.href}>{project.link.label}</a>
          </>
        )}
      </p>
      <p className={styles.tech}>{project.tech}</p>
    </article>
  );
}

export default function Work() {
  return (
    <section className={`band ${styles.work}`} id="work">
      <h2>Selected work</h2>
      <div className={styles.grid}>
        <Card project={projects.streamverse}>
          <StreamVerse />
        </Card>
        <Card project={projects.skinsync}>
          <SkinSync />
        </Card>
      </div>
      <div className={`${styles.grid} ${styles.three}`}>
        <Card project={projects.inmind}>
          <InMind />
        </Card>
        <Card project={projects.khazra}>
          <Khazra />
        </Card>
        <Card project={projects.loza}>
          <Loza />
        </Card>
      </div>
      <p className={styles.note}>Product screens are small working models with invented data. Try them.</p>
    </section>
  );
}
