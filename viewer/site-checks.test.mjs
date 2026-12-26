import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { siteMessages } from "./site-checks.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/site-checks.json.gz", import.meta.url))));
test("overlapping preservation layers survive the join", () => {
  const notes = siteMessages(data, "F_759007_2961748").join(" ");
  assert.match(notes, /Old Cambridge historic/);
  assert.match(notes, /landmark or preservation easement/);
});
test("wetland proximity differs from overlap and map failure differs from no flags", () => {
  assert.match(siteMessages(data, "F_760518_2954747").join(" "), /Within 100 ft/);
  assert.match(siteMessages(data, "F_748764_2965399").join(" "), /Mapped wetland overlap/);
  assert.deepEqual(siteMessages(data, "F_766939_2960510"), []);
  assert.match(siteMessages(null, "F_766939_2960510")[0], /unavailable/);
  assert.ok(Object.values(data.sites).some(s => s.flood100 && !s.flood500));
  assert.ok(Object.values(data.sites).every(s => !s.floodway || s.flood100));
});
