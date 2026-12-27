import type { ReactNode } from "react";
import type { Icon as Name } from "@/lib/design/content";
import styles from "./Design.module.css";

const paths: Record<Name, ReactNode> = {
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.300.8 3.500 2.700 3.500 5.500" />
    </>
  ),
  cdn: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9" />
    </>
  ),
  lb: (
    <>
      <circle cx="5" cy="12" r="2.5" />
      <circle cx="19" cy="5" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="M7.500 12H12M16.500 5C12 5 12 8 12 12s0 7 4.500 7" />
    </>
  ),
  server: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14" />,
  cache: <path d="M13 2 4.500 13.500H11L10 22l8.500-11.500H12z" />,
  db: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 1.700 3.600 3 8 3s8-1.300 8-3V5M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3" />
    </>
  ),
  queue: <path d="M3 6h4v12H3zM10 6h4v12h-4zM17 12h4M19 9.500l2.500 2.500-2.500 2.500" />,
  worker: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.500v3.300M12 18.200v3.300M2.500 12h3.300M18.200 12h3.300M5.300 5.300l2.300 2.300M16.400 16.400l2.300 2.300M18.700 5.300l-2.300 2.300M7.600 16.400l-2.300 2.300" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.500 15.500 5.500 5.500" />
    </>
  ),
  live: (
    <>
      <path d="M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14M8.500 15.500a5 5 0 0 1 0-7M15.500 8.500a5 5 0 0 1 0 7" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  files: <path d="M3 7.500V19h18V7.500H12L9.500 5H3zM8 15l2.500-2.500L13 15l2-2 2.500 2.500" />,
  plan: <path d="M3 4h7v6H3zM14 14h7v6h-7zM14 4h7v6h-7zM6.500 10v7H14" />,
  growth: <path d="M4 17l5-5 4 4 7-8M15 8h5v5" />,
  break: <path d="M12 4 2.500 20h19zM12 10v4.500M12 17.300v.1" />,
};

export default function Icon({ name }: { name: Name }) {
  return (
    <span className={styles.icon}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {paths[name]}
      </svg>
    </span>
  );
}
