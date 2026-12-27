import assert from "node:assert/strict";
import { test } from "node:test";
import { HOMES_X, HOMES_Z, SERVICE_IDS, SPOTS } from "../lib/town/content.ts";
import { isId, parseOrder, parseSwitches } from "../lib/town/real.ts";
import { Simulation } from "../lib/town/simulation.ts";

/** The same numbers each time. */
function town() {
  let seed = 7;
  return new Simulation(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
}
const run = (s: Simulation, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) s.tick(1 / 30);
};
const noneLost = (s: Simulation) => {
  assert.equal(s.lost(), 0);
  assert.equal(s.finished + s.orders.size, s.placed);
};

test("the visitor's order passes every step", () => {
  const s = town();
  s.placeOrder();
  run(s, 60);
  for (const step of [...SERVICE_IDS, "home" as const]) assert.ok(s.mine!.done[step] !== undefined, step);
  noneLost(s);
});

test("no order is lost while services are off", () => {
  const s = town();
  s.setTraffic(2);
  for (const id of SERVICE_IDS) {
    s.toggle(id);
    run(s, 8);
    noneLost(s);
    s.toggle(id);
  }
  s.setTraffic(0);
  run(s, 240);
  noneLost(s);
  assert.ok(s.finished > 40);
});

test("an order whose parcel disappears counts as lost", () => {
  const s = town();
  s.toggle("stock");
  s.placeOrder();
  run(s, 20);
  noneLost(s);
  s.places.stock.queue.length = 0;
  for (const p of s.parcels.filter((p) => p.to === "stock")) s.parcels.splice(s.parcels.indexOf(p), 1);
  assert.ok(s.lost() > 0);
});

test("messages to the back end must have exactly the known shape", () => {
  const id = "0b8f7a52-6a53-4d5b-9d5e-2f1a0c7d9e11";
  const order = { id, visitor: id, source: "web", off: ["stock"] };
  assert.ok(parseOrder(order));
  assert.ok(parseOrder({ ...order, twice: true }));
  for (const wrong of [
    null,
    [],
    "x",
    {},
    { ...order, id: 1 },
    { ...order, off: ["web"] },
    { ...order, off: "stock" },
    { ...order, extra: 1 },
    { ...order, twice: "yes" },
  ])
    assert.equal(parseOrder(wrong), undefined, JSON.stringify(wrong));
  assert.equal(parseSwitches({ visitor: id, off: [{}] }), undefined);
  assert.equal(isId(`${id}\n`), false);
});

test("parcels go round the building they are sent to, and enter by its door", () => {
  const s = town();
  s.setTraffic(1);
  for (let i = 0; i < 60 * 30; i++) {
    s.tick(1 / 30);
    for (const p of s.parcels) {
      if (s.places[p.to].busy.includes(p)) continue;
      const [x, z] = SPOTS[p.to];
      assert.ok(Math.abs(p.pos.x - x) > 1.95 || Math.abs(p.pos.z - z) > 1.95, `${p.to} at ${p.pos.x - x}, ${p.pos.z - z}`);
    }
  }
});

/** Runs until the visitor's order is at the door, and returns how its item travelled. A building hides steps from door to middle. */
function follow(s: Simulation, seconds = 120) {
  const trip: string[] = [];
  let before = { ...s.whereIsMine()!.pos };
  for (let i = 0; i < seconds * 30; i++) {
    s.tick(1 / 30);
    const now = s.whereIsMine();
    assert.ok(now, `the item is nowhere after ${trip.join(", ")}`);
    if (now.at !== trip.at(-1)) trip.push(now.at);
    else assert.ok(Math.hypot(now.pos.x - before.x, now.pos.z - before.z) < 2.2, `the item jumps while it is ${now.at}`);
    before = { ...now.pos };
    if (now.at === "road")
      for (const id of ["pay", "msg", "stats"] as const) {
        const [x, z] = SPOTS[id];
        assert.ok(Math.hypot(now.pos.x - x, now.pos.z - z) > 3, `the item is shown at ${id}`);
      }
    if (s.mine!.done.home !== undefined) return trip;
  }
  assert.fail(`not delivered after ${trip.join(", ")}`);
}

test("the visitor's item goes by van to their door, and never to Reports", () => {
  for (const traffic of [0, 1, 2]) {
    const s = town();
    s.warmUp();
    s.setTraffic(traffic);
    for (const id of SERVICE_IDS) s.places[id].workers = 4;
    for (let i = 0; i < 6; i++) {
      s.placeOrder();
      assert.deepEqual(follow(s), ["road", "van", "door"]);
      assert.match(s.message, /^Your parcel is at your door/);
      const { x, z } = s.whereIsMine()!.pos;
      assert.ok(x > HOMES_X - 2 && Math.abs(z - HOMES_Z[s.mine!.home]) < 2, "it lies at the visitor's own door");
      run(s, 30);
      assert.ok(
        s.drops.some((d) => d.order === s.mine),
        "it stays at the door",
      );
    }
    noneLost(s);
  }
});

test("the visitor gets their parcel while Reports, Payments and Messages are off", () => {
  const s = town();
  for (const id of ["stats", "pay", "msg"] as const) s.toggle(id);
  s.placeOrder();
  assert.deepEqual(follow(s), ["road", "van", "door"]);
  assert.equal(s.message, "Your parcel is at your door. Still to finish: Payments, Messages, Reports.");
  run(s, 6);
  assert.equal(s.whereIsMine(), undefined);
  for (const id of ["stats", "pay", "msg"] as const) s.toggle(id);
  run(s, 20);
  assert.ok(!s.orders.has(s.mine!));
  noneLost(s);
});

test("an order gets through every experiment, whenever its button is pressed", () => {
  for (const id of ["msg", "stock", "twice", "one", "reset"] as const)
    for (let wait = 0; wait <= 16; wait += 2) {
      const s = town();
      s.warmUp();
      s.placeOrder();
      run(s, wait);
      s.experiment(id);
      run(s, 5);
      s.experiment("reset");
      run(s, 90);
      assert.ok(s.mine!.done.home !== undefined, `${id} after ${wait} s`);
      assert.ok(!s.orders.has(s.mine!), `${id} after ${wait} s`);
      noneLost(s);
    }
});

test("a service that is switched off and on again loses nothing of the visitor's order", () => {
  for (const id of SERVICE_IDS)
    for (let wait = 0; wait <= 14; wait += 0.5) {
      const s = town();
      s.placeOrder();
      run(s, wait);
      s.toggle(id);
      run(s, 12);
      noneLost(s);
      s.toggle(id);
      run(s, 60);
      assert.ok(!s.orders.has(s.mine!), `${id} after ${wait} s`);
      noneLost(s);
    }
});
