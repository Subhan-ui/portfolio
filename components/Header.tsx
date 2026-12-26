import { profile } from "@/lib/content";
import styles from "./Header.module.css";

const links = [
  ["#work", "Work"],
  ["#design", "Playground"],
  ["#experience", "Experience"],
  ["#skills", "Skills"],
  ["#contact", "Contact"],
];

export default function Header() {
  return (
    <header className={styles.nav}>
      <b>{profile.name}</b>
      <nav aria-label="Sections">
        {links.map(([href, label]) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </nav>
      <a className={styles.cv} href={profile.cv} download>
        Download CV
      </a>
    </header>
  );
}
