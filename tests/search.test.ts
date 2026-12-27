import assert from "node:assert/strict";
import { test } from "node:test";
import { jobs, profile, projects, skills } from "../lib/content.ts";
import { llmsText, structuredData } from "../lib/search.ts";

test("the description names Subhan and fits in a search result", () => {
  assert.ok(profile.description.startsWith(profile.name));
  assert.ok(profile.description.length <= 155, `${profile.description.length} characters`);
});

test("the structured data links to nothing that is missing", () => {
  const graph = structuredData["@graph"];
  const ids = graph.map((node) => node["@id"]);
  const links = [...JSON.stringify(graph).matchAll(/\{"@id":"([^"]+)"\}/g)].map(([, id]) => id);
  assert.ok(links.length);
  for (const id of links) assert.ok(ids.includes(id), id);
});

test("llms.txt has every project, job and skill", () => {
  const text = llmsText();
  const names = [...Object.values(projects).map((p) => p.name), ...jobs.map((j) => j.company), ...skills.flatMap((s) => s.tools)];
  for (const name of names) assert.ok(text.includes(name), name);
  assert.ok(!/undefined|\[object/.test(text));
});
