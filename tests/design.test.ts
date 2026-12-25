import assert from "node:assert/strict";
import { test } from "node:test";
import { KINDS, type KindId } from "../lib/design/content.ts";
import { advise, apply, create, evaluate, firstDesign, people } from "../lib/design/model.ts";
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
