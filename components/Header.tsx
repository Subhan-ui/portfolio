"use client";

import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/content";
import styles from "./Header.module.css";

const links = [
  ["#work", "Work"],
  ["#experience", "Experience"],
  ["#design", "Playground"],
  ["#skills", "Skills"],
  ["#contact", "Contact"],
];

/** On a phone it stays at the top, and the links open from its Menu button. */
export default function Header() {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    addEventListener("pointerdown", (e) => header.current?.contains(e.target as Node) || close(), { signal });
    addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Escape") return;
        close();
        button.current?.focus();
      },
      { signal },
    );
    return () => listeners.abort();
  }, [open]);

  return (
    <header className={styles.nav} ref={header}>
      <b>{profile.name}</b>
      <button ref={button} className={styles.menu} aria-expanded={open} aria-controls="sections" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="sections" aria-label="Sections" className={open ? styles.open : undefined}>
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={close}>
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
