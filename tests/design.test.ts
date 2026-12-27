import assert from "node:assert/strict";
import { test } from "node:test";
import { KINDS, type KindId } from "../lib/design/content.ts";
import { advise, apply, create, evaluate, firstDesign, lineTime, people } from "../lib/design/model.ts";
import { search } from "../lib/design/search.ts";

const NOW = 1e12;
const kinds = Object.keys(KINDS) as KindId[];

test("following the advice leads to a design that holds, at every size", () => {
  for (const kind of kinds)
    for (let scale = 0; scale <= 80; scale += 5) {
      let d = { ...firstDesign(kind), scale };
      for (let i = 0; i < 100; i++) {
        const next = advise(d, evaluate(d, NOW));
        if (!next) break;
        d = apply(d, next.action, NOW);
      }
      assert.equal(advise(d, evaluate(d, NOW)), undefined, `${kind} at ${people(scale)} users`);
      assert.ok(evaluate(d, NOW).failed < 0.001, `${kind} at ${people(scale)} users`);
    }
});

test("without a copy, breaking the database fails requests, and repairing it brings them back", () => {
  const broken = apply(create("video", 20), "break:db", NOW);
  assert.ok(evaluate(broken, NOW + 60_000).failed > 0.1);
  assert.ok(evaluate(apply(broken, "repair", NOW), NOW + 60_000).failed < 0.001);
});

test("the search understands problems, features and numbers", () => {
  const d = apply(create("ai", 64, { search: 1, live: 1, files: 1 }), "ideal");
  for (const words of ["slow", "fraud", "uploads", "safe", "break the cache"]) assert.ok(search(d, words).length, words);
  assert.match(search(d, "5 million users")[0].id, /^users:/);
  assert.deepEqual(search(d, "zzzz"), []);
});

test("every product starts small, and holds", () => {
  for (const kind of kinds) {
    const m = evaluate(firstDesign(kind), NOW);
    assert.ok(m.machines <= 4, `${kind} starts with ${m.machines} machines`);
    assert.ok(m.failed < 0.0005, kind);
  }
});

test("a machine that isn't full makes nobody wait, and a full one does", () => {
  // One server works on 40 requests of 20 ms at once.
  assert.ok(lineTime(20, 0.5, 1, 2000) < 20.1);
  assert.ok(lineTime(20, 0.98, 1, 2000) > 30);
  assert.ok(lineTime(20, 0.9, 8, 2000) < lineTime(20, 0.9, 1, 2000));
});

test("a product that can't work without a part fails when it is down", () => {
  const fails = (kind: KindId, part: "search" | "live" | "worker") => {
    const d = create(kind, 40, { [part]: 1 });
    return evaluate(apply({ ...d, [part]: 1 }, `break:${part}`, NOW), NOW + 60_000).failed;
  };
  assert.ok(fails("pay", "search") > 0.3);
  assert.ok(fails("ride", "live") > 0.5);
});
