"use client";

import { useEffect, useState } from "react";
import styles from "./Toast.module.css";

const NAME = "site:say";

/** Shows a short message at the bottom of the screen. */
export const say = (text: string) => window.dispatchEvent(new CustomEvent(NAME, { detail: text }));

export default function Toast() {
  const [text, setText] = useState("");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      setText((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setText(""), 4200);
    };
    window.addEventListener(NAME, show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(NAME, show);
    };
  }, []);

  return (
    <p role="status" className={text ? styles.toast : undefined}>
      {text}
    </p>
  );
}
