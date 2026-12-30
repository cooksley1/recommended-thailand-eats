#!/usr/bin/env node
/* Enrichment fallback tests. Regression: Tonkatsu Wako OSM node
   3860265986 has only amenity=restaurant, brand=Jeffer Steak (wrong),
   level=6 and names, so Photon plus Overpass produced a near-empty
   card. Extracts shipped functions from index.html. */
import { readFileSync } from "node:fs";
import vm from "node:vm";

const index = readFileSync("index.html", "utf8");
let failures = 0;
const check = (label, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
  if (!ok) failures += 1;
};

function extractFunction(name) {
  const start = index.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`missing ${name}`);
  let depth = 0, i = index.indexOf("{", start);
  for (; i < index.length; i += 1) {
    if (index[i] === "{") depth += 1;
    if (index[i] === "}") { depth -= 1; if (!depth) return index.slice(start, i + 1); }
  }
  throw new Error(`unterminated ${name}`);
}
const block = index.match(/\/\* enrichment-fallback:start \*\/([\s\S]*?)\/\* enrichment-fallback:end \*\//);
check("enrichment-fallback block present", !!block);

const sandbox = {
  console, Promise, URL, URLSearchParams, AbortController, setTimeout, clearTimeout,
  fetch: () => Promise.reject(new Error("offline in test")),
  DATA: [], GEO: {},
  cleanText: (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || 200),
  cleanComment: (v) => String(v == null ? "" : v).trim().slice(0, 500),
  safeUrl: (v) => { try { const u = new URL(String(v || "")); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch { return ""; } },
  validCoord: (lat, lng) => typeof lat === "number" && typeof lng === "number" &&
    isFinite(lat) && isFinite(lng) && !(lat === 0 && lng === 0),
  haversine: (lat1, lng1, lat2, lng2) => {
    const r = 6371000, rad = (d) => d * Math.PI / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
    return 2 * r * Math.asin(Math.sqrt(a));
  },
  dupNorm: (v) => String(v || "").toLowerCase().replace(/[^a-z0-9\u0e00-\u0e7f]+/g, " ").trim(),
  dupTokens: (v) => sandbox.dupNorm(v).split(" ").filter(Boolean),
  findDuplicate: () => null,
  _store: {},
  storageGet: (k, f) => sandbox._store[k] ?? f,
  storageSet: (k, v) => { sandbox._store[k] = v; return true; },
  parseHours: () => { throw new Error("not needed"); },
};
vm.createContext(sandbox);
for (const name of ["parsePriceInput", "normalizeRec", "recKey", "missingRecFields", "mergeRecFields",
  "osmOpeningHoursToSpec", "mealFromHoursSpec", "instagramFromValue", "osmTagsToRec",
  "guideMatchForRec", "mergeGuideMatch"]) {
  vm.runInContext(extractFunction(name), sandbox);
}
vm.runInContext(block[1], sandbox);

/* Photon result Glen picked, then the real sparse node tags. */
let rec = sandbox.normalizeRec({
  name: "Tonkatsu Wako", city: "Bangkok",
  address: "88, Sukhumvit Road, Khlong Toei, Bangkok, กรุงเทพมหานคร, 10110",
  lat: 13.737928, lng: 100.560463, osmType: "node", osmId: "3860265986",
  sourceUrl: "https://www.openstreetmap.org/node/3860265986",
}, "mine");
const sparseTags = {
  amenity: "restaurant", brand: "Jeffer Steak", "check_date:opening_hours": "2022-08-15",
  level: "6", name: "ทงคัตสึ วาโก", "name:en": "Tonkatsu Wako",
  "opening_hours:signed": "no",
};
rec = sandbox.osmTagsToRec(rec, sparseTags);
check("sparse node alone fills almost nothing (the bug)", !rec.cuisine && !rec.price && !rec.website && !rec.hoursText);

const elements = [
  { type: "node", id: 3860265986, lat: 13.737928, lon: 100.560463, tags: sparseTags },
  { type: "way", id: 999, center: { lat: 13.7379, lon: 100.5604 },
    tags: { shop: "mall", name: "Terminal 21 Asok", opening_hours: "Mo-Su 10:00-22:00",
      website: "https://www.terminal21.co.th/" } },
  { type: "node", id: 888, lat: 13.7464, lon: 100.5321,
    tags: { amenity: "restaurant", name: "Tonkatsu Wako", cuisine: "japanese;tonkatsu",
      website: "https://www.facebook.com/tonkatsuwakoth/", phone: "+66 2 251 3995",
      opening_hours: "Mo-Su 11:00-22:00" } },
];
rec = sandbox.inferRecDetails(sandbox.mergeOsmContext(rec, elements));
check("cuisine filled", /tonkatsu/i.test(rec.cuisine));
check("price estimated and labelled", rec.price === 400 && rec.priceEstimated === true);
check("meal filled", rec.meal === "both");
check("official chain website filled", rec.website.includes("facebook.com/tonkatsuwakoth"));
check("description filled", /breaded pork/i.test(rec.description));
check("mall venue in features", /Terminal 21/.test(rec.features));
check("mall hours labelled, not restaurant hours", /Mall hours/.test(rec.hoursText) && !rec.hoursSpec);
check("branch phone and hours not borrowed", !rec.phone);
check("mall website not passed off as restaurant website", !/terminal21/.test(rec.website));
check("provenance note present", /official Tonkatsu Wako Thailand/.test(rec.enrichmentNote));
const missing = sandbox.missingRecFields(rec).map((f) => f.key);
check("exact missing fields remain optional",
  JSON.stringify(missing) === JSON.stringify(
    ["comment", "menuUrl", "instagram", "photo", "phone", "score", "reviews"]));

/* Generic inference and user values win. */
let ramen = sandbox.inferRecDetails(sandbox.normalizeRec(
  { name: "Hachiken Ramen", city: "Bangkok", price: 999 }, "mine"));
check("ramen cuisine inferred", ramen.cuisine === "Japanese ramen");
check("user price never overwritten by estimate", ramen.price === 999 && !ramen.priceEstimated);

const query = sandbox.overpassEnrichQuery(rec);
check("overpass query asks mall, venue and same-name branches",
  query.includes("shop=mall") && query.includes("building=retail") &&
  query.includes("Tonkatsu Wako") && query.includes("3860265986"));
for (const needle of ["wikidata.org/w/api.php", "commons.wikimedia.org/w/api.php",
  "Estimated spend", "How details were filled", "refreshSparseUserPlaces",
  "priceEstimated"]) {
  check(`fallback feature present: ${needle}`, index.includes(needle));
}
/* Staged progress, cache and timeout partial save. */
const stages = [];
const enriched = await sandbox.enrichRecFromOsm(
  sandbox.normalizeRec({ name: "Tonkatsu Wako", city: "Bangkok", lat: 13.737928,
    lng: 100.560463, osmType: "node", osmId: "3860265986" }, "mine"),
  [], { onProgress: (stage) => stages.push(stage) });
check("progress stages reported in order",
  JSON.stringify(stages) === JSON.stringify(["cache", "osm", "wikidata", "photo", "infer", "done"]));
check("offline enrichment still fills labelled estimates",
  enriched.rec.cuisine === "Japanese tonkatsu" && enriched.rec.price === 400 && enriched.rec.priceEstimated);
const cachedStages = [];
const cached = await sandbox.enrichRecFromOsm(enriched.rec, [],
  { onProgress: (stage) => cachedStages.push(stage) });
check("second enrichment uses device cache", cachedStages.join() === "cache,infer,done" && cached.rec.price === 400);
sandbox._store = {};
const timed = await sandbox.enrichRecFromOsm(
  sandbox.normalizeRec({ name: "Hachiken Ramen", city: "Bangkok", lat: 13.74, lng: 100.56,
    osmType: "node", osmId: "1" }, "mine"), [], { deadlineMs: 0 });
check("timeout returns partial labelled result", timed.timedOut === true && timed.partial === true &&
  timed.rec.cuisine === "Japanese ramen");
for (const needle of ["enrichProgress", "Save now", "Cancel",
  "Checking open sources. Save now keeps what we have.", "official links, menu and hours",
  "role=\"progressbar\"", "enrichCacheGet"]) {
  check(`progress feature present: ${needle}`, index.includes(needle));
}
if (failures) process.exit(1);
console.log("enrichment tests: sparse Tonkatsu Wako node now fills cuisine, estimated spend, meal, website, description, venue and mall hours");
