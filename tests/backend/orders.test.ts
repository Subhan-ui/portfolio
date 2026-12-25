import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { after, before, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MongoClient } from "mongodb";
import { startQueue, type QueueState } from "../../dev/queue.ts";
import { SERVICE_IDS, type ServiceId } from "../../lib/town/content.ts";
import type { RealStatus } from "../../lib/town/real.ts";
import type { OrderDoc } from "../../server/db.ts";

/** Runs the built site against a real MongoDB and the stand-in queue. Needs `docker compose up -d`. */
const MONGODB_URI = "mongodb://127.0.0.1:27017/portfolio-test";
const [PORT, QUEUE] = [4100, 4101];
const site = `http://127.0.0.1:${PORT}`;
const mongo = new MongoClient(MONGODB_URI);
const orders = mongo.db().collection<OrderDoc>("orders");
let running: ChildProcess | undefined;
let stopQueue: () => void;

const queue = async () => (await (await fetch(`http://127.0.0.1:${QUEUE}`)).json()) as QueueState;

async function until(check: () => unknown, ms = 20_000) {
  for (const end = Date.now() + ms; ; await sleep(40)) {
    if (
      await Promise.resolve()
        .then(check)
        .catch(() => false)
    )
      return;
    if (Date.now() > end) throw new Error(`Timed out: ${check}`);
  }
}
const unlimited = { MAX_ORDERS_PER_DAY: "100000", MAX_REQUESTS_PER_MINUTE: "100000", MAX_CHECKS_PER_MINUTE: "100000" };
async function start(env: Record<string, string> = {}) {
  running = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: ["ignore", "ignore", process.env.LOG ? "inherit" : "ignore"],
    env: { ...process.env, MONGODB_URI, QUEUE_URL: `http://127.0.0.1:${QUEUE}`, ...unlimited, ...env },
  });
  await until(async () => (await fetch(`${site}/robots.txt`)).ok);
}
const stop = () =>
  new Promise<void>((done) => {
    const p = running!;
    running = undefined;
    p.once("exit", () => done());
    p.kill("SIGKILL");
  });

const post = (path: string, body: unknown, method = "POST", headers: Record<string, string> = {}) =>
  fetch(site + path, {
    method,
    headers: { origin: site, "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const order = (off: ServiceId[] = [], more = {}) => ({
  id: crypto.randomUUID(),
  visitor: crypto.randomUUID(),
  source: "app",
  off,
  ...more,
});
const place = async (o: ReturnType<typeof order>) => assert.equal((await post("/api/orders", o)).status, 202);
const status = async (id: string) => (await (await fetch(`${site}/api/orders/${id}`)).json()) as RealStatus;
const finished = (id: string) => until(async () => Object.keys((await status(id)).steps).length === SERVICE_IDS.length, 45_000);

before(async () => {
  await mongo.db().dropDatabase();
  stopQueue = startQueue(QUEUE, () => running && site, 3000);
  await start();
});
after(async () => {
  await stop();
  stopQueue();
  await mongo.close();
});

test("an order goes through every service and is saved once", async () => {
  const from = await queue();
  const o = order();
  await place(o);
  await finished(o.id);
  await until(async () => (await queue()).left === 0);
  const { steps, repeats } = await status(o.id);
  assert.equal(repeats, 0);
  for (const s of SERVICE_IDS) assert.equal(steps[s]!.tries, 1, s);
  const used = (await queue()).operations - from.operations;
  assert.ok(used <= 40, `one order used ${used} queue operations`);
});

test("an order that arrives twice is saved once, and the copy is counted", async () => {
  const o = order([], { twice: true });
  await place(o);
  await finished(o.id);
  await until(async () => (await status(o.id)).repeats === 1);
  assert.equal(await orders.countDocuments({ _id: o.id }), 1);
});

test("a service that is off gets its job when it is back on, and the rest goes on", async () => {
  const o = order(["pay"]);
  await place(o);
  await until(async () => (await status(o.id)).steps.stock);
  await sleep(1500);
  assert.equal((await status(o.id)).steps.pay, undefined);
  assert.equal((await post("/api/switches", { visitor: o.visitor, off: [] }, "PUT")).status, 204);
  await finished(o.id);
  assert.ok((await status(o.id)).steps.pay!.tries > 1);
});

test("a new order with everything on ends the visitor's earlier outage", async () => {
  const first = order(["stock"]);
  await place(first);
  await until(async () => (await status(first.id)).steps.pay);
  const second = order([], { visitor: first.visitor, twice: true });
  await place(second);
  await until(async () => Object.keys((await status(second.id)).steps).length === SERVICE_IDS.length, 5000);
  await finished(first.id);
});

test("one visitor's switches don't touch another visitor's order", async () => {
  const mine = order(["pay"]);
  const other = order();
  await Promise.all([place(mine), place(other)]);
  await finished(other.id);
  assert.equal((await status(mine.id)).steps.pay, undefined);
  await post("/api/switches", { visitor: mine.visitor, off: [] }, "PUT");
});

test("orders survive when the server is killed in the middle of the work", async () => {
  const all = Array.from({ length: 40 }, () => order());
  await Promise.all(all.map(place));
  await until(async () => (await orders.countDocuments({ _id: { $in: all.map((o) => o.id) } })) > 5);
  await stop();
  const halfway = await orders.find({ _id: { $in: all.map((o) => o.id) } }).toArray();
  assert.ok(
    halfway.length < 40 || halfway.some((o) => Object.keys(o.steps).length < SERVICE_IDS.length),
    "killed too late to test anything",
  );
  await start();
  for (const o of all) await finished(o.id);
  await until(async () => (await queue()).left === 0);
  for (const o of all) assert.equal((await status(o.id)).repeats, 0);
});

test("only valid messages from the site's own page are taken", async () => {
  const from = (await queue()).deliveries;
  assert.equal((await post("/api/orders", order(), "POST", { origin: "https://example.com" })).status, 403);
  assert.equal((await post("/api/orders", "not json")).status, 400);
  assert.equal((await post("/api/orders", { ...order(), id: { $gt: "" } })).status, 400);
  assert.equal((await post("/api/orders", { ...order(), more: 1 })).status, 400);
  assert.equal((await post("/api/orders", { ...order(), source: "x" })).status, 400);
  assert.equal((await post("/api/orders", "x".repeat(2000))).status, 413);
  assert.equal((await post("/api/switches", { visitor: "x", off: [] }, "PUT")).status, 400);
  assert.equal((await fetch(`${site}/api/orders/nothing`)).status, 404);
  assert.equal((await fetch(`${site}/api/orders/${crypto.randomUUID()}`)).status, 404);
  assert.equal((await queue()).deliveries, from);
});

test("the limits hold, and no address is stored", async () => {
  await stop();
  await start({ MAX_REQUESTS_PER_MINUTE: "3" });
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await post("/api/orders", order(), "POST", { "x-real-ip": "203.0.113.9" })).status);
  // Nine requests can fall in two different minutes.
  assert.ok(codes.filter((c) => c === 202).length <= 6 && codes.includes(429), codes.join());

  await stop();
  await start({ MAX_ORDERS_PER_DAY: "3", MAX_CHECKS_PER_MINUTE: "5" });
  const from = (last: number) => ({ "x-real-ip": `2001:db8:1:2::${last}` });
  const daily = [];
  for (let i = 0; i < 9; i++) daily.push((await post("/api/orders", order(), "POST", from(i))).status);
  assert.ok(daily.filter((c) => c === 202).length <= 6 && daily.at(-1) === 429, daily.join());
  assert.equal((await post("/api/orders", order(), "POST", { "x-real-ip": "203.0.113.10" })).status, 202);
  const checks = [];
  for (let i = 0; i < 11; i++) checks.push((await fetch(`${site}/api/orders/${crypto.randomUUID()}`, { headers: from(i) })).status);
  assert.ok(checks.includes(404) && checks.includes(429), checks.join());

  const marks = await mongo.db().collection("counters").find().toArray();
  assert.ok(!JSON.stringify(marks).match(/203\.0\.113|2001:db8/));

  await stop();
  await start({ MAX_ORDERS_PER_MONTH: "0" });
  assert.equal((await post("/api/orders", order())).status, 503);
});
