import assert from "node:assert/strict";
import { test } from "node:test";
import { SERVICE_IDS } from "../lib/town/content.ts";
import { isId, parseOrder, parseSwitches } from "../lib/town/real.ts";
import { Simulation } from "../lib/town/simulation.ts";

/** The same numbers each time. */
function town() {
  let seed = 7;
  return new Simulation("blue", () => (seed = (seed * 16807) % 2147483647) / 2147483647);
}
const run = (s: Simulation, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) s.tick(1 / 30);
};
const noneLost = (s: Simulation) => assert.equal(s.finished + s.orders.size, s.placed);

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
