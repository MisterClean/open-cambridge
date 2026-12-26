// Estimated housing envelope on a lot, from envelopes.py. Lots are keyed by loc_id:
// [[district, [stories, feet], conditional limit or null, volumes], ...], street frontage in feet, other
// overlays. Each volume is [top in feet, flags (1 inclusionary, 2 active uses, 3 both), polygons or 0 to repeat those below].
import * as T from "three";
import earcut from "earcut";

const COLORS = [0x2a8a98, 0xf0a63c, 0xf0a63c, 0xf0a63c];

export function volumes(parts) {
  return parts.flatMap(([, , , stack = []]) => {
    let floor = 0, shape;
    return stack.map(([top, conditional, polygons]) => {
      shape = polygons || shape;
      const volume = { floor, top, conditional, polygons: shape };
      floor = top;
      return volume;
    });
  });
}

// Outline corners, but not every step of the arc around a rounded setback.
function corner(r, i) {
  const n = r.length, a = (i + n - 2) % n, b = (i + 2) % n;
  const turn = Math.atan2(r[b + 1] - r[i + 1], r[b] - r[i]) - Math.atan2(r[i + 1] - r[a + 1], r[i] - r[a]);
  return Math.cos(turn) < 0.9;
}

export function envelopeMesh(parts, seeThrough, baseOnly = false) {
  const group = new T.Group();
  for (const { floor, top, conditional, polygons } of volumes(parts)) {
    if (baseOnly && conditional) continue;
    const faces = [], edges = [];
    for (const polygon of polygons) {
      const flat = [], holes = [];
      for (const r of polygon) {
        if (flat.length) holes.push(flat.length / 2);
        for (let i = 0; i < r.length; i += 2) {
          const j = (i + 2) % r.length;
          const [a, b, c, d] = [r[i] / 10, -r[i + 1] / 10, r[j] / 10, -r[j + 1] / 10];
          flat.push(a, b);
          faces.push(a, floor, b, c, floor, d, c, top, d, c, top, d, a, top, b, a, floor, b);
          edges.push(a, top, b, c, top, d);
          if (!floor) edges.push(a, 0.9, b, c, 0.9, d);
          if (corner(r, i)) edges.push(a, floor, b, a, top, b);
        }
      }
      for (const i of earcut(flat, holes)) faces.push(flat[i * 2], top, flat[i * 2 + 1]);
    }
    const solid = new T.BufferGeometry(), lines = new T.BufferGeometry();
    solid.setAttribute("position", new T.Float32BufferAttribute(faces, 3));
    solid.computeVertexNormals();
    lines.setAttribute("position", new T.Float32BufferAttribute(edges, 3));
    const color = COLORS[conditional];
    group.add(
      new T.Mesh(solid, new T.MeshLambertMaterial({ color, side: T.DoubleSide, transparent: seeThrough,
        opacity: seeThrough ? 0.3 : 1, depthWrite: !seeThrough, polygonOffset: true, polygonOffsetFactor: 1 })),
      new T.LineSegments(lines, new T.LineBasicMaterial({ color: seeThrough ? color : 0xffffff })),
    );
  }
  return group;
}

const limit = ([stories, feet]) => stories + " stories, " + feet + " ft";
const joined = (list) => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list.at(-1);

// Plain sentences for the card. Peak is the mapped height of the building there now, in feet.
export function envelopeNotes({ rules, lots }, loc, peak) {
  const found = lots[loc];
  if (!found?.[0].length) return { drawn: false, lines: ["Zoning was not worked out here. The City maps this as a way, rail or water."] };
  const [parts, frontage, overlays] = found, lines = [], drawn = volumes(parts).length > 0;
  for (const [district, base, more, stack] of parts) {
    const [condition, front, mainFront, side, mainDepth, open, , , , missing, stories, feet, openAt] = rules[district];
    if (missing) {
      lines.push(district + " is not drawn. " + missing);
      continue;
    }
    if (!stack.length) {
      lines.push(district + " has no mapped shape after setbacks and the viewer’s 10 ft width filter.");
      continue;
    }
    const max = more || base;
    const gated = stories && (max[0] > stories || max[1] > feet);
    let text = district + " housing estimate: ";
    if (gated && base[1] > feet) {
      text += limit([stories, feet]) + ", or " + limit(base) + " with inclusionary housing";
    } else text += limit(base);
    if (more) text += ", or " + limit(more) + " " + condition;
    text += ".";
    if (gated) text += " Inclusionary housing is required above " + stories + " stories or " + feet + " ft.";
    const yards = [];
    const fronts = [...new Set([front, mainFront].filter(Boolean))];
    if (fronts.length) yards.push(fronts.join(" or ") + " ft along streets");
    if (side) yards.push(side + " ft on other lot lines" + (mainDepth ? " away from the main street" : ""));
    lines.push(text + (yards.length ? " Usual yards: " + joined(yards) + "." : ""));
    if (stories && max[0] >= 9) {
      lines.push("At " + openAt + "+ stories, 15% of the lot must be open space. At 9+ stories, this includes 10% of the lot for public or publicly beneficial use. Each contiguous floor extending above 100 ft is limited to 15,000 ft². These limits are not drawn.");
    }
    if (open) lines.push(open + "% of the lot must stay open, so one building may not fill this shape.");
  }
  if (drawn && parts.length > 1) lines.unshift("Split parcel. Each district is drawn separately. Check whether §3.32 allows a different boundary for housing.");
  if (drawn && peak) {
    // On a split lot the building may stand in either district, so leave the comparison to the drawing.
    const top = parts.length === 1 && Math.min(parts[0][1][1], rules[parts[0][0]][11] || Infinity), over = Math.round(peak) - top;
    lines.push("The building here now peaks near " + Math.round(peak) + " ft" + (top ? ", " +
      (over > 0 ? over + " ft above" : over < 0 ? -over + " ft below" : "at") + " the " + top + " ft reference height." : "."));
  }
  if (frontage < 20) lines.unshift("The map shows " + frontage + " ft of street frontage. Check the usual 20 ft requirement and exceptions (§5.21.2).");
  if (overlays.length) lines.push("Also in " + joined(overlays) + ". Special permits and other rules there are not drawn.");
  return { drawn, conditional: volumes(parts).some((v) => v.conditional), lines };
}

// The sections and ordinances behind a lot's districts.
export function envelopeSources({ rules, lots }, loc) {
  const parts = lots[loc]?.[0] || [];
  const links = new Map(parts.flatMap(([district]) => rules[district][8]));
  const sections = [...new Set(parts.map(([district]) => rules[district][6]))];
  return { sections, links: [...links] };
}

// AHO replaces district dimensions. Compare heights without recycling the
// ordinary housing footprint or assuming a corridor or square designation.
export function scenarios(data, loc, area) {
  const parts = data.lots[loc]?.[0] || [];
  const levels = volumes(parts);
  const base = Math.max(0, ...levels.filter(v => !v.conditional).map(v => v.top));
  const top = Math.max(0, ...levels.map(v => v.top));
  if (!top) return null;
  const single = parts.length === 1;
  const [district, low, high] = parts[0];
  const rule = data.rules[district];
  // If conditional rights straddle the threshold, the applicable district
  // standard must be confirmed before choosing an AHO reference.
  const stable = single && (low[1] >= 75 || (high || low)[1] < 75);
  const aho = stable ? (low[1] >= 75 ? [13, 150] : [9, 100]) : null;
  const percent = single ? rule[5] : 0;
  const required = percent && area > 0 ? Math.ceil(area * percent / 100) : null;
  const tall = single && rule[12] && (high || low)[0] >= rule[12];
  return { base, top, aho, required, tall: tall && area > 0 ?
    [Math.ceil(area * 0.15), Math.ceil(area * 0.10)] : null };
}

export function projectChecks(rule, { stories, height, units, residential }) {
  const reasons = [];
  if (rule[10] && (stories > rule[10] || height > rule[11])) reasons.push("corridor height");
  if (units >= 10) reasons.push("10+ new units");
  if (residential > 10000) reasons.push("over 10,000 ft² of new residential space");
  return reasons;
}
