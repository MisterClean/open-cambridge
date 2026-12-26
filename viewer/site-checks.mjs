// A missing map bundle cannot be treated as an empty intersection.
export function siteMessages(data, loc) {
  if (!data) return ["Site maps unavailable. Check the City records directly."];
  const site = data.sites[loc] || {};
  const items = [];
  if (site.floodway) items.push("FEMA floodway intersects this parcel.");
  if (site.flood100) items.push("FEMA 1% annual flood area overlaps this parcel.");
  if (site.flood500) items.push("FEMA 0.2% annual flood area overlaps this parcel.");
  if (site.wetland) items.push("Mapped wetland overlap. Confirm boundaries with the Conservation Commission.");
  else if (site.nearWetland) items.push("Within 100 ft of a mapped wetland. Check jurisdiction before siting work.");
  if (site.historic) items.push(site.historic + " historic district.");
  if (site.conservation) items.push(site.conservation + " neighborhood conservation district.");
  if (site.landmark) items.push("Mapped landmark or preservation easement. Check demolition and alteration review.");
  if (site.cases) items.push("Special permit records: " + site.cases.map(([id, status]) =>
    [id, status].filter(Boolean).join(" · ")).join(", ") + ". Check decisions and conditions.");
  return items;
}

const references = [
  ["FloodViewer and Green Factor", "cdd/zoninganddevelopment/sustainabledevelopment/climateresiliencezoning"],
  ["Wetlands and floodplains", "services/conservationcommission"],
  ["Tree removal", "en/iwantto/applyforatreeremovalpermit"],
  ["Demolition review", "historic/districtshistoricproperties/demolitionreview"],
  ["Stormwater", "departments/publicworks/initiatives/stormwatermanagement/wastewaterandstormwatermanagementguidance"],
];

export function showChecks(el, data, loc) {
  const messages = siteMessages(data, loc);
  el.querySelector("summary").textContent = !data ? "Site maps unavailable" :
    messages.length ? "Site checks · " + messages.length + " flagged" : "Site checks · no mapped flags";
  const body = el.querySelector("div");
  body.replaceChildren();
  for (const line of [...messages,
    "City map overlaps are screening clues. Confirm the legal lot, easements and current permits.",
    "Not checked: 2070 flood elevations, riverfront limits, drainage, protected trees, contamination, demolition eligibility and building code."]) {
    const p = document.createElement("p");
    p.textContent = line;
    body.append(p);
  }
  for (const [title, path] of references) {
    const a = document.createElement("a");
    a.href = "https://www.cambridgema.gov/" + path;
    a.rel = "noopener";
    a.target = "_blank";
    a.textContent = title + " ↗";
    body.append(a);
  }
}
