import type { Look } from "@/lib/look";

const COLORS = {
  stage: { day: "#bcd3ea", night: "#0e1b33" },
  ground: { day: "#9db8d3", night: "#0a1428" },
  sky: { day: "#dbe8f4", night: "#2c4470" },
  rim: { day: "#ffffff", night: "#86a4e0" },
  /** The ground. */
  land: { day: "#c3d3e4", night: "#2b4066" },
  /** Its sides. */
  cliff: { day: "#8ea8c4", night: "#16264a" },
  pad: { day: "#edf2f7", night: "#48608c" },
  road: { day: "#8fa8c4", night: "#1a2b4e" },
  roof: { day: "#3f5f86", night: "#5876ab" },
  steel: { day: "#93a6bc", night: "#8195bb" },
  dark: { day: "#1d3252", night: "#101d38" },
  leaf: { day: "#6f97a0", night: "#33597a" },
  leafLight: { day: "#8db1b4", night: "#41698a" },
  trunk: { day: "#8a94a0", night: "#3a4a68" },
  water: { day: "#b4d4ec", night: "#3d5f94" },
  box: { day: "#d9c3a1", night: "#b59a72" },
  wall: { day: "#ffffff", night: "#b9c7e2" },
  wallOff: { day: "#7f92a8", night: "#35486c" },
  glass: { day: "#4d7aad", night: "#22365c" },
  /** Light from inside. */
  window: { day: "#ffe9c2", night: "#ffc873" },
  accent: { day: "#ffb648", night: "#ffb648" },
  glow: { day: "#ff9a10", night: "#ffa21f" },
  /** The visitor's own parcel. */
  own: { day: "#ff4a14", night: "#ff5a26" },
  ownLight: { day: "#ff7a45", night: "#ff7a45" },
  parcel: { day: "#ffffff", night: "#ffffff" },
  /** The lights along the roads. */
  arrow: { day: "#b9cce0", night: "#4a68a0" },
  arrowLit: { day: "#ffffff", night: "#ffffff" },
  arrowOff: { day: "#8298af", night: "#131f3a" },
  ok: { day: "#57d3a0", night: "#57d3a0" },
} satisfies Record<string, Record<Look, string>>;

export type Colors = Record<keyof typeof COLORS, string>;
export const colorsFor = (look: Look) => Object.fromEntries(Object.entries(COLORS).map(([name, c]) => [name, c[look]])) as Colors;

export const BROKEN = "#ff3d1f";
