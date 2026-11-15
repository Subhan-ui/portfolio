"use client";

/**
 * "Story time" ties the page scroll to the 3D scene.
 * Every scroll step in the HTML carries a `data-t` value (hero = 0 … contact = 18). The tracker finds the
 * two steps around the middle of the screen and interpolates between them, so the scene always knows
 * exactly where in the story the visitor is, whatever the screen size.
 */
export const story = {
  /** Raw story time from the scroll position. */
  t: 0,
  /** Pointer position, -1..1 on both axes (used for a subtle parallax). */
  px: 0,
  py: 0,
};

/** Story-time landmarks shared by the HTML and the 3D scene. */
export const T = {
  hero: 0,
  skillsIntro: 1,
  layer: (i: number) => 2 + i, // 2..5
  experienceIntro: 6,
  role: (i: number) => 7 + i, // 7..10
  workIntro: 11,
  project: (i: number) => 12 + i, // 12..16
  about: 17,
  contact: 18,
};

export function measureStory() {
  const marks = Array.from(document.querySelectorAll<HTMLElement>("[data-t]"));
  if (!marks.length) return story.t;
  const c = window.innerHeight / 2;
  const pts = marks.map((el) => {
    const r = el.getBoundingClientRect();
    return { y: r.top + r.height / 2, t: Number(el.dataset.t) };
  });
  if (c <= pts[0].y) return pts[0].t;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (c >= a.y && c <= b.y) {
      const k = b.y === a.y ? 0 : (c - a.y) / (b.y - a.y);
      return a.t + (b.t - a.t) * k;
    }
  }
  return pts[pts.length - 1].t;
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
/** 0 before `a`, 1 after `b`, eased in between. */
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
