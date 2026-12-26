/** What the page and the real back end say to each other about a visitor's own order. */

import { SERVICE_IDS, SOURCE_IDS, type ServiceId, type SourceId } from "./content.ts";

export type NewOrder = {
  /** Chosen by the page, so that an order that is sent again is still the same order. */
  id: string;
  /** A number for this visit only. It isn't stored in the browser. */
  visitor: string;
  source: SourceId;
  /** Services that the visitor has switched off. */
  off: ServiceId[];
  /** Sends the order to the queue a second time, to show that it is stored once. */
  twice?: boolean;
};
export type Switches = { visitor: string; off: ServiceId[] };

/** ms: from the moment the order was accepted. tries: how often the queue delivered the job. */
export type RealStep = { ms: number; tries: number };
export type RealStatus = {
  steps: Partial<Record<ServiceId, RealStep>>;
  /** Copies that were stopped. */
  repeats: number;
};

/** A visitor's outage ends by itself, this long after the order was placed. */
export const OUTAGE_MS = 30_000;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

type Fields = Record<string, unknown>;
function fields(v: unknown, allowed: string[]): v is Fields {
  return typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).every((k) => allowed.includes(k));
}
const isOff = (v: unknown): v is ServiceId[] =>
  Array.isArray(v) && v.length <= SERVICE_IDS.length && v.every((s) => (SERVICE_IDS as unknown[]).includes(s));

/** Returns the message only if it has exactly the known shape. */
export function parseOrder(v: unknown): NewOrder | undefined {
  if (!fields(v, ["id", "visitor", "source", "off", "twice"])) return;
  const { id, visitor, source, off, twice } = v;
  if (!isId(id) || !isId(visitor) || !(SOURCE_IDS as unknown[]).includes(source) || !isOff(off)) return;
  if (twice !== undefined && typeof twice !== "boolean") return;
  return { id, visitor, source: source as SourceId, off, twice };
}
export function parseSwitches(v: unknown): Switches | undefined {
  if (!fields(v, ["visitor", "off"]) || !isId(v.visitor) || !isOff(v.off)) return;
  return { visitor: v.visitor, off: v.off };
}
