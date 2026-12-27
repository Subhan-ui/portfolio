import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

/** For gsap.matchMedia: nothing moves by itself, or with the page, for people who asked for less motion. */
export const MOVES = "(prefers-reduced-motion: no-preference)";
export { gsap, ScrollTrigger };
