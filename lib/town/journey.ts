import { COLLECTOR_X, HOMES_X, HOMES_Z, SERVICE_IDS, SPOTS, STREET_X } from "./content.ts";

/** One order's way through the town on the first screen, from the website to the door. */
const HOME = 0;
const DOOR_Z = HOMES_Z[HOME] + 1.15;
const PATH: [x: number, z: number][] = [
  [SPOTS.web[0] + 1.6, SPOTS.web[1]],
  [COLLECTOR_X, SPOTS.web[1]],
  [COLLECTOR_X, 0],
  SPOTS.intake,
  SPOTS.orders,
  SPOTS.stock,
  SPOTS.ship,
  [STREET_X, SPOTS.ship[1]],
  [STREET_X, DOOR_Z],
  [HOMES_X - 1.7, DOOR_Z],
];
/** The point of the path where the order leaves in a van. */
const VAN_FROM = PATH.indexOf(SPOTS.ship);

const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
/** How much of a parcel is outside a building, by its distance from the middle. */
const outside = (d: number) => clamp((d - 1.9) / 0.9);

/** Where the order is at a point of the path: 3.5 is halfway from the fourth corner to the fifth. */
export function orderAt(corner: number) {
  const i = Math.max(0, Math.min(PATH.length - 2, Math.floor(corner)));
  const t = clamp(corner - i);
  const [a, b] = [PATH[i], PATH[i + 1]];
  const at = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const free = outside(Math.min(...SERVICE_IDS.map((id) => far(at, SPOTS[id]))));
  const arrived = corner >= PATH.length - 1;
  return {
    x: at[0],
    z: at[1],
    facing: Math.atan2(a[1] - b[1], b[0] - a[0]),
    size: clamp(corner * 4) * free,
    van: i >= VAN_FROM && !arrived ? free : 0,
  };
}
export const CORNERS = PATH.length - 1;
export { HOME };
