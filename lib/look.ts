export type Look = "blue" | "dark" | "green";

/** The colours of the whole site, both playgrounds included. Change this one word to switch. */
export const look: Look = "blue";

/** The colour of the browser's own bar on phones. */
export const barColor: Record<Look, string> = { blue: "#2447d8", dark: "#17181b", green: "#125244" };
