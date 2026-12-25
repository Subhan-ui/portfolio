import { createHash } from "node:crypto";
import { attachDatabasePool } from "@vercel/functions";
import { MongoClient } from "mongodb";
import type { ServiceId, SourceId } from "../lib/town/content.ts";

export type OrderDoc = {
  _id: string;
  source: SourceId;
  placedAt: Date;
  /** Which copies of the order have arrived. */
  copies: number[];
  steps: Partial<Record<ServiceId, { at: Date; tries: number }>>;
  until: Date;
};
type SwitchDoc = { _id: string; off: ServiceId[]; until: Date };
type CounterDoc = { _id: string; n: number; until: Date };

async function open() {
  const client = new MongoClient(process.env.MONGODB_URI!, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 });
  // Closes unused connections before Vercel puts the function to sleep.
  attachDatabasePool(client);
  await client.connect();
  const db = client.db();
  const collections = {
    orders: db.collection<OrderDoc>("orders"),
    switches: db.collection<SwitchDoc>("switches"),
    counters: db.collection<CounterDoc>("counters"),
  };
  // MongoDB deletes each document once its time is up.
  await Promise.all(Object.values(collections).map((c) => c.createIndex({ until: 1 }, { expireAfterSeconds: 0 })));
  return { ...collections, client };
}

let opened: ReturnType<typeof open> | undefined;
/** One connection for each running function. After a failure the next call tries again. */
export function database() {
  opened ??= open().catch((e) => {
    opened = undefined;
    throw e;
  });
  return opened;
}

/** Counts one more and says whether that is still within the limit. */
export async function allow(name: string, limit: number, lifeMs: number) {
  const { counters } = await database();
  const count = () =>
    counters.findOneAndUpdate(
      { _id: name },
      { $inc: { n: 1 }, $setOnInsert: { until: new Date(Date.now() + lifeMs) } },
      { upsert: true, returnDocument: "after" },
    );
  // Two first requests at the same moment can both try to create the counter. The second try finds it.
  const doc = await count().catch(count);
  return !!doc && doc.n <= limit;
}

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
export type Limited = "orders" | "requests" | "checks";

/**
 * Counts one more request from an address and says whether that is still within the limit. The address is never stored, only a
 * mark that changes with every minute or day.
 */
export function allowAddress(request: Request, what: Limited, limit: number) {
  const window = what === "orders" ? DAY : MINUTE;
  // Vercel sets this header itself, so a visitor can't choose it.
  const address = network(request.headers.get("x-real-ip") ?? "");
  const mark = createHash("sha256")
    .update([process.env.MONGODB_URI, what, Math.floor(Date.now() / window), address].join())
    .digest("base64url")
    .slice(0, 22);
  return allow(`${what}:${mark}`, limit, window + MINUTE);
}

/** One home gets a whole block of IPv6 addresses, so its first half counts as one. */
export function network(address: string) {
  if (!address.includes(":")) return address;
  if (address.includes(".")) return address.slice(address.lastIndexOf(":") + 1);
  const [head] = address.split("::");
  const groups = head.split(":").filter(Boolean);
  return Array.from({ length: 4 }, (_, i) => groups[i] ?? "0").join(":");
}
