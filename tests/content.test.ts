import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { skills } from "../lib/content.ts";
import { iconId } from "../lib/icon.ts";

test("every skill has an icon", () => {
  const sprite = readFileSync(new URL("../public/skills.svg", import.meta.url), "utf8");
  for (const layer of skills) for (const tool of layer.tools) assert.ok(sprite.includes(`id="${iconId(tool)}"`), tool);
});
