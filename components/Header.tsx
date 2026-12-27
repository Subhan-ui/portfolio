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

/** Stays at the top and marks the section in view. On a phone the links open from its Menu button. */
export default function Header() {
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState<string>();
  const header = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    const sections = links.map(([href]) => document.querySelector(href)!);
    const look = () => {
      // The last section whose top has passed under the header.
      const passed = sections.filter((s) => s.getBoundingClientRect().top <= header.current!.offsetHeight + 2);
      const last = passed.at(-1);
      setHere(last && `#${last.id}`);
    };
    look();
    addEventListener("scroll", look, { passive: true });
    addEventListener("resize", look);
    return () => {
      removeEventListener("scroll", look);
      removeEventListener("resize", look);
    };
  }, []);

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
    <header className={`${styles.nav} ${here ? styles.past : ""}`} ref={header}>
      <a className={styles.name} href="#main">
        {profile.name}
      </a>
      <button ref={button} className={styles.menu} aria-expanded={open} aria-controls="sections" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="sections" aria-label="Sections" className={open ? styles.open : undefined}>
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={close} aria-current={href === here ? "true" : undefined}>
            <span>{label}</span>
          </a>
        ))}
        <a className={styles.cv} href={profile.cv} download onClick={close}>
          <span>Download CV</span>
        </a>
      </nav>
    </header>
  );
}
