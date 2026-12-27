import { hero, profile, results } from "@/lib/content";
import styles from "./Hero.module.css";
import Journey from "./Journey";

export default function Hero() {
  const [first, last] = hero.title;
  return (
    <section className={styles.hero} aria-label="Introduction">
      <div className={styles.behind}>
        <Journey />
      </div>
      <div className={styles.open} data-words>
        <h1>
          <span>
            <span>{first}</span>
          </span>{" "}
          <span>
            <span>{last}</span>
          </span>
        </h1>
        <div className={styles.lead}>
          <p>{hero.lead}</p>
          <div>
            <div className="btns">
              <a className="btn go" href="#work">
                See my work
              </a>
              <a className="btn" href="#contact">
                Contact me
              </a>
              <a className="btn" href={profile.cv} download>
                Download CV
              </a>
            </div>
            <p>{hero.open}</p>
          </div>
        </div>
      </div>
      {results.map(({ result, picture }) => (
        <div key={result} className={styles.stop}>
          <div>
            <p>{result}</p>
            <small>{picture}</small>
          </div>
        </div>
      ))}
    </section>
  );
}
