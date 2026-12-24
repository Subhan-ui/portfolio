import { skills } from "@/lib/content";
import { iconId } from "@/lib/icon";
import styles from "./Skills.module.css";

export default function Skills() {
  return (
    <section className="band soft" id="skills">
      <h2>Skills</h2>
      <p className="intro">The tools I use at each layer of a product, from the screen to the cloud.</p>
      <ol className={styles.stack}>
        {skills.map(({ layer, about, tools }) => (
          <li key={layer}>
            <div>
              <h3>{layer}</h3>
              <p>{about}</p>
            </div>
            <ul>
              {tools.map((tool) => (
                <li key={tool}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <use href={`/skills.svg#${iconId(tool)}`} />
                  </svg>
                  {tool}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
