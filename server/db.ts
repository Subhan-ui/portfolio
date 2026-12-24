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

/** A visitor's address is never stored, only a mark that changes every minute. */
export function addressMark(address: string) {
  const minute = Math.floor(Date.now() / 60_000);
  return `address:${createHash("sha256").update(`${process.env.MONGODB_URI}:${minute}:${address}`).digest("base64url").slice(0, 22)}`;
}
