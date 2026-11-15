"use client";

import { useSyncExternalStore } from "react";

type Listener = () => void;

function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => value,
    set: (next: T) => {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l: Listener) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export function useStore<T>(store: ReturnType<typeof createStore<T>>) {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export type Chapter = "top" | "skills" | "experience" | "work" | "about" | "contact";

/** Which chapter is in the middle of the screen (drives the nav highlight). */
export const chapter = createStore<Chapter>("top");

export function chapterFor(t: number): Chapter {
  if (t < 0.6) return "top";
  if (t < 5.5) return "skills";
  if (t < 10.5) return "experience";
  if (t < 16.5) return "work";
  if (t < 17.5) return "about";
  return "contact";
}
