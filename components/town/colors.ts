import type { Look } from "@/lib/look";

const COLORS = {
  stage: { blue: "#2447d8", dark: "#17181b", green: "#125244" },
  ground: { blue: "#1b3ac4", dark: "#0e0f11", green: "#0b3d31" },
  sky: { blue: "#5570c4", dark: "#5b606c", green: "#3b6b5d" },
  rim: { blue: "#d5e0ff", dark: "#dfe3ec", green: "#cfeee2" },
  /** The ground. */
  land: { blue: "#8fb0f7", dark: "#3a3d45", green: "#2a8069" },
  /** Its sides. */
  cliff: { blue: "#0f2a93", dark: "#212328", green: "#0d3f33" },
  pad: { blue: "#f1f4fd", dark: "#5a5e69", green: "#e6ede6" },
  road: { blue: "#5f84e6", dark: "#2a2c32", green: "#17503f" },
  roof: { blue: "#ff6a4d", dark: "#7ee2b0", green: "#f6a51c" },
  steel: { blue: "#95a3c4", dark: "#9aa0ac", green: "#8ea79d" },
  dark: { blue: "#1b2b63", dark: "#25272d", green: "#16382e" },
  leaf: { blue: "#3f66dd", dark: "#5b606c", green: "#4fa07f" },
  leafLight: { blue: "#5b80ee", dark: "#6d7380", green: "#73b795" },
  trunk: { blue: "#4a5a94", dark: "#4a4d55", green: "#7b5b3a" },
  water: { blue: "#d5e5ff", dark: "#74808f", green: "#7fc6bd" },
  box: { blue: "#ffb199", dark: "#a9cdbb", green: "#d9a566" },
  wall: { blue: "#ffffff", dark: "#eceef2", green: "#f7f5ee" },
  wallOff: { blue: "#6a759c", dark: "#53565e", green: "#5c6d66" },
  glass: { blue: "#3a5bd0", dark: "#474c57", green: "#2b6d62" },
  /** Light from inside. */
  window: { blue: "#ffc9a8", dark: "#fff0d6", green: "#ffb648" },
  accent: { blue: "#ff6a4d", dark: "#7ee2b0", green: "#ffb429" },
  glow: { blue: "#ff4a2a", dark: "#3fd68f", green: "#ff9a10" },
  /** The visitor's own parcel. */
  own: { blue: "#ff4a28", dark: "#45d995", green: "#ff9d0a" },
  ownLight: { blue: "#ff7a5c", dark: "#7ee2b0", green: "#ffae30" },
  parcel: { blue: "#ffffff", dark: "#eef0f4", green: "#f3e7cf" },
  /** The lights along the roads. */
  arrow: { blue: "#7d9df2", dark: "#5d626e", green: "#2f7f69" },
  arrowLit: { blue: "#ffffff", dark: "#ffffff", green: "#e9fff6" },
  arrowOff: { blue: "#2a479f", dark: "#1f2126", green: "#0f3a2f" },
  ok: { blue: "#57d3a0", dark: "#57d3a0", green: "#37b98d" },
} satisfies Record<string, Record<Look, string>>;

export type Colors = Record<keyof typeof COLORS, string>;
export const colorsFor = (look: Look) =>
  Object.fromEntries(Object.entries(COLORS).map(([name, c]) => [name, c[look]])) as Colors;

export const BROKEN = "#ff3d1f";
