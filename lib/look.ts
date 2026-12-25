export type Look = "teal" | "blue" | "dark";

/** The colours of the whole site, both playgrounds included. Change this one word to switch. */
export const look: Look = "teal";

/** The colour of the browser's own bar on phones. */
export const barColor: Record<Look, string> = { teal: "#02555c", blue: "#2447d8", dark: "#17181b" };
