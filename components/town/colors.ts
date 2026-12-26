import type { Look } from "@/lib/look";

const COLORS = {
  stage: { teal: "#02555c", blue: "#2447d8", dark: "#17181b" },
  ground: { teal: "#044a50", blue: "#1b3ac4", dark: "#0e0f11" },
  sky: { teal: "#37686d", blue: "#5570c4", dark: "#5b606c" },
  rim: { teal: "#cfe6e8", blue: "#d5e0ff", dark: "#dfe3ec" },
  /** The ground. */
  land: { teal: "#83bdc3", blue: "#8fb0f7", dark: "#3a3d45" },
  /** Its sides. */
  cliff: { teal: "#0b666c", blue: "#0f2a93", dark: "#212328" },
  pad: { teal: "#eff6f6", blue: "#f1f4fd", dark: "#5a5e69" },
  road: { teal: "#417a80", blue: "#5f84e6", dark: "#2a2c32" },
  roof: { teal: "#ffa11c", blue: "#ff6a4d", dark: "#7ee2b0" },
  steel: { teal: "#90a9ab", blue: "#95a3c4", dark: "#9aa0ac" },
  dark: { teal: "#0c4a51", blue: "#1b2b63", dark: "#25272d" },
  leaf: { teal: "#1d7a6c", blue: "#3f66dd", dark: "#5b606c" },
  leafLight: { teal: "#46987f", blue: "#5b80ee", dark: "#6d7380" },
  trunk: { teal: "#6b5a44", blue: "#4a5a94", dark: "#4a4d55" },
  water: { teal: "#d4e8ea", blue: "#d5e5ff", dark: "#74808f" },
  box: { teal: "#f0b765", blue: "#ffb199", dark: "#a9cdbb" },
  wall: { teal: "#ffffff", blue: "#ffffff", dark: "#eceef2" },
  wallOff: { teal: "#506467", blue: "#6a759c", dark: "#53565e" },
  glass: { teal: "#075f66", blue: "#3a5bd0", dark: "#474c57" },
  /** Light from inside. */
  window: { teal: "#ffe0a3", blue: "#ffc9a8", dark: "#fff0d6" },
  accent: { teal: "#ffae2b", blue: "#ff6a4d", dark: "#7ee2b0" },
  glow: { teal: "#ff9a10", blue: "#ff4a2a", dark: "#3fd68f" },
  /** The visitor's own parcel. */
  own: { teal: "#ff9d0a", blue: "#ff4a28", dark: "#45d995" },
  ownLight: { teal: "#ffb43c", blue: "#ff7a5c", dark: "#7ee2b0" },
  parcel: { teal: "#ffffff", blue: "#ffffff", dark: "#eef0f4" },
  /** The lights along the roads. */
  arrow: { teal: "#68aeb5", blue: "#7d9df2", dark: "#5d626e" },
  arrowLit: { teal: "#ffffff", blue: "#ffffff", dark: "#ffffff" },
  arrowOff: { teal: "#0a484e", blue: "#2a479f", dark: "#1f2126" },
  ok: { teal: "#57d3a0", blue: "#57d3a0", dark: "#57d3a0" },
} satisfies Record<string, Record<Look, string>>;

export type Colors = Record<keyof typeof COLORS, string>;
export const colorsFor = (look: Look) => Object.fromEntries(Object.entries(COLORS).map(([name, c]) => [name, c[look]])) as Colors;

export const BROKEN = "#ff3d1f";
