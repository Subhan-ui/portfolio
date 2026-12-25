import { SERVICES } from "../lib/town/content.ts";
import { OUTAGE_MS, type NewOrder, type RealStatus, type Switches } from "../lib/town/real.ts";
import { limits, ORDER_LIFE_MS } from "./config.ts";
import { allow, database } from "./db.ts";
import { enqueue, type Job } from "./queue.ts";

/** A visitor has switched this service off. The queue delivers the job again later. */
export class ServiceOff extends Error {}

/** Takes an order. It is safe once the queue has it, so the order isn't written before that. */
export async function accept({ id, visitor, source, off, twice }: NewOrder) {
  const month = new Date().toISOString().slice(0, 7);
  if (!(await allow(`month:${month}`, limits.ordersPerMonth, 40 * 86_400_000))) return false;
  // Also when nothing is off: that ends an outage from the visitor's earlier order.
  await setSwitches({ visitor, off });
  const job: Job = { service: "intake", order: id, visitor, source, placedAt: Date.now(), copy: 0 };
  await enqueue(job);
  if (twice) await enqueue({ ...job, copy: 1 });
  return true;
}

export async function setSwitches({ visitor, off }: Switches) {
  const { switches } = await database();
  if (!off.length) return void (await switches.deleteOne({ _id: visitor }));
  await switches.updateOne({ _id: visitor }, { $set: { off, until: new Date(Date.now() + OUTAGE_MS * 2) } }, { upsert: true });
}

/**
 * Does one job. The queue may deliver a job more than once, and two copies may run at the same time, so every write here
 * happens only if it hasn't happened yet.
 */
export async function work(job: Job, tries: number) {
  const { orders, switches } = await database();
  const { service, order, copy } = job;

  if (Date.now() - job.placedAt < OUTAGE_MS) {
    const visitor = await switches.findOne({ _id: job.visitor });
    if (visitor?.off.includes(service)) throw new ServiceOff(service);
  }

  if (service === "intake") {
    const isNew = await record(job, tries);
    if (!isNew) {
      const { matchedCount: repeat } = await orders.updateOne({ _id: order, copies: { $ne: copy } }, { $addToSet: { copies: copy } });
      // Another copy of an order that is already here stops at Intake.
      if (repeat) return;
    }
  } else {
    const step = `steps.${service}`;
    await orders.updateOne({ _id: order, [step]: { $exists: false } }, { $set: { [step]: { at: new Date(), tries } } });
  }
  // Also after a repeated delivery: the function may have stopped between the write above and this line.
  await Promise.all(SERVICES[service].next.map((next) => enqueue({ ...job, service: next, copy: 0 })));
}

/** Creates the order. False if it is there already. */
async function record({ order, source, placedAt, copy }: Job, tries: number) {
  const { orders } = await database();
  const now = new Date();
  try {
    await orders.insertOne({
      _id: order,
      source,
      placedAt: new Date(placedAt),
      copies: [copy],
      steps: { intake: { at: now, tries } },
      until: new Date(placedAt + ORDER_LIFE_MS),
    });
    return true;
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return false;
    throw e;
  }
}

/** How long the queue waits before it delivers a job again, in seconds. */
export const retryAfter = (error: unknown, tries: number) => (error instanceof ServiceOff ? Math.min(tries, 7) : Math.min(60, 2 ** tries));

export async function status(id: string): Promise<RealStatus | undefined> {
  const { orders } = await database();
  const doc = await orders.findOne({ _id: id });
  if (!doc) return;
  const steps = Object.entries(doc.steps).map(([service, s]) => [service, { ms: s.at.getTime() - doc.placedAt.getTime(), tries: s.tries }]);
  return { steps: Object.fromEntries(steps), repeats: doc.copies.length - 1 };
}
