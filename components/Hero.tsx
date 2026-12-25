import { hero, profile, results } from "@/lib/content";
import { look } from "@/lib/look";
import styles from "./Hero.module.css";

export default function Hero() {
  const [last, ...rest] = [...hero.fields].reverse();
  const first = rest.reverse();
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.in}>
          <div>
            <p className={styles.who}>{hero.who}</p>
            <h1>{hero.title}</h1>
            <p className={styles.lead}>
              {hero.lead}{" "}
              {first.map((f, i) => (
                <span key={f}>
                  <strong>{f}</strong>
                  {i < first.length - 1 ? ", " : " and "}
                </span>
              ))}
              <strong>{last}</strong>.
            </p>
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
            <p className={styles.open}>{hero.open}</p>
          </div>
          <a className={styles.pic} href="#playground" aria-label="Go to the playground">
            {/* Already sized for phones and computers, so the image service has nothing to add. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/town-${look}.webp`}
              srcSet={`/town-${look}-800.webp 800w, /town-${look}.webp 1600w`}
              sizes="(max-width: 900px) 104vw, 62vw"
              width={1600}
              height={1160}
              fetchPriority="high"
              alt="A 3D town where each building is a back-end service, joined by roads carrying orders"
            />
          </a>
        </div>
      </section>
      <section className={`band ${styles.results}`} aria-label="Key results">
        {results.map(([figure, meaning]) => (
          <div key={figure}>
            <b>{figure}</b>
            <p>{meaning}</p>
          </div>
        ))}
      </section>
    </>
  );
}
