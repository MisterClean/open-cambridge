import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { envelopeMesh, envelopeNotes, envelopeSources, volumes } from "./envelope.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/envelopes.json.gz", import.meta.url))));
const berkshire = "F_766939_2960510";

test("a volume without its own outline repeats the one below", () => {
  const [low, high] = volumes(data.lots[berkshire][0]);
  assert.deepEqual([low.floor, low.top, high.floor, high.top], [0, 45, 45, 74]);
  assert.equal(high.polygons, low.polygons);
});

test("the mesh rises to the limit, and only the comparison is see-through", () => {
  for (const seeThrough of [false, true]) {
    const mesh = envelopeMesh(data.lots[berkshire][0], seeThrough), solids = mesh.children.filter((o) => o.isMesh);
    const heights = solids.map((o) => (o.geometry.computeBoundingBox(), o.geometry.boundingBox.max.y));
    assert.deepEqual(heights, [45, 74]);
    assert.ok(solids.every((o) => o.material.transparent === seeThrough && (o.material.opacity < 1) === seeThrough));
  }
});

test("notes compare today's building only when one district sets the limit", () => {
  const text = (loc, peak) => envelopeNotes(data, loc, peak).lines.join(" ");
  assert.match(text(berkshire, 52), /4 stories, 45 ft, or 6 stories, 74 ft with inclusionary housing/);
  assert.match(text(berkshire, 52), /52 ft, 7 ft above the 45 ft reference height/);
  assert.match(text(berkshire, 45), /at the 45 ft reference height/);
  assert.match(text("F_759260_2966390", 102), /peaks near 102 ft\./);
  assert.match(text("F_759260_2966390", 0), /Inclusionary housing is required above 7 stories or 85 ft/);
});

test("lots without a drawing say why", () => {
  const open = Object.entries(data.lots).find(([, [parts]]) => parts.length === 1 && parts[0][0] === "OS")[0];
  assert.equal(envelopeNotes(data, open).drawn, false);
  assert.match(envelopeNotes(data, open).lines[0], /Housing is not allowed/);
  assert.equal(envelopeNotes(data, "F_0_0").drawn, false);
  assert.deepEqual(envelopeSources(data, "F_0_0").links, []);
  for (const [loc, [parts]] of Object.entries(data.lots)) {
    if (!volumes(parts).length) assert.ok(envelopeNotes(data, loc).lines.length, loc);
    for (const [, url] of envelopeSources(data, loc).links) assert.match(url, /^https:\/\/www\.cambridgema\.gov\//);
  }
});

test("2336 Massachusetts Ave separates the inclusionary and active-use thresholds", () => {
  const loc = "F_756426_2969462", parts = data.lots[loc][0];
  const tiers = volumes(parts);
  assert.deepEqual(tiers.map(v => [v.floor, v.top, v.conditional]), [[0,85,0], [85,100,1], [100,145,3]]);
  assert.equal(tiers[0].polygons, tiers[1].polygons);
  assert.notDeepEqual(tiers[1].polygons, tiers[2].polygons);
  for (const compare of [false, true]) {
    const meshes = envelopeMesh(parts, compare).children.filter(o => o.isMesh);
    assert.deepEqual(meshes.map(o => o.material.color.getHex()), [0x2a8a98, 0xf0a63c, 0xf0a63c]);
  }
  const notes = envelopeNotes(data, loc, 90).lines.join(" ");
  assert.match(notes, /above 7 stories or 85 ft/);
  assert.match(notes, /100 ft with inclusionary housing/);
  assert.match(notes, /145 ft with shops/);
  assert.match(notes, /15%.*10%.*15,000/);
  assert.match(notes, /5 ft above the 85 ft reference/);
});

test("no corridor base color extends past its inclusionary height on any mapped piece", () => {
  for (const [loc, [parts]] of Object.entries(data.lots)) {
    for (const part of parts) {
      const cap = { MAS: 85, CAM: 75 }[part[0].split("-")[0]];
      if (!cap) continue;
      for (const v of volumes([part])) {
        assert.ok(v.floor < v.top && (v.conditional || v.top <= cap), loc);
      }
    }
  }
});

test("Cambridge Street and Mass Ave have different open-space triggers", () => {
  for (const [code, trigger, height] of [["CAM-12", 7, 75], ["MAS-12", 9, 85]]) {
    const [loc] = Object.entries(data.lots).find(([, [parts]]) =>
      parts.length === 1 && parts[0][0] === code && parts[0][3].length);
    const notes = envelopeNotes(data, loc).lines.join(" ");
    assert.ok(notes.includes("At " + trigger + "+ stories, 15%"));
    assert.ok(notes.includes("stories or " + height + " ft"));
  }
});

import { scenarios, projectChecks } from "./envelope.mjs";
test("base only hides conditional floors and AHO stays a height comparison", () => {
  const loc = "F_756426_2969462";
  const scene = envelopeMesh(data.lots[loc][0], false, true);
  assert.equal(scene.children.filter(o => o.isMesh).length, 1);
  assert.deepEqual(scenarios(data, loc, 5893), {base:85, top:145, aho:[13,150], required:null, tall:[884,590]});
  assert.deepEqual(scenarios(data, berkshire, 7472).aho, [9,100]);
  assert.equal(scenarios(data, "F_759260_2966390", 108636).aho, null);
  assert.equal(scenarios(data, "missing", 0), null);
});

test("story, height, unit count and residential area work independently", () => {
  const check = props => projectChecks(data.rules["MAS-12"], { stories:7, height:85, units:9, residential:10000, ...props });
  assert.deepEqual(check({}), []);
  for (const props of [{ stories:8 }, {height:85.1}, {units:10}, {residential:10001}]) assert.equal(check(props).length, 1);
  assert.equal(check({stories:8, units:10, residential:10001}).length, 3);
});
