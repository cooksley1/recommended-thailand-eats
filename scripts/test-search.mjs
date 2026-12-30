#!/usr/bin/env node
/* Add-search recall tests. Regression, 30 Dec 2026: Ginza Sushi Ichi
   BKK exists in OpenStreetMap as node 4503888089 (amenity=restaurant,
   name:en only, stale Erawan-side pin), but Photon repeatedly closed
   exact searches with no response and the app tried one spelling once,
   so a real place looked absent. Glen's Google gasearch link also
   could not be read. Extracts shipped functions from index.html. */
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
const searchBlock = index.match(/\/\* place-search:start \*\/([\s\S]*?)\/\* place-search:end \*\//);
const googleBlock = index.match(/\/\* google-link:start \*\/([\s\S]*?)\/\* google-link:end \*\//);
const enrichBlock = index.match(/\/\* enrichment-fallback:start \*\/([\s\S]*?)\/\* enrichment-fallback:end \*\//);
check("place-search block present", !!searchBlock);
check("google-link block present", !!googleBlock);
check("enrichment block present", !!enrichBlock);

const sandbox = {
  console, Promise, URL, URLSearchParams, AbortController, setTimeout, clearTimeout,
  fetch: () => Promise.reject(new Error("offline in test")),
  DATA: [], GEO: {},
  CITY_CENTRES: { Bangkok: [13.7563, 100.5018], "Chiang Mai": [18.7883, 98.9853] },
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
  parseHours: () => [[], [], [[690, 870], [1050, 1320]], [], [], [], []],
};
vm.createContext(sandbox);
for (const name of ["normalizeRec", "recKey", "missingRecFields", "mergeRecFields",
  "osmOpeningHoursToSpec", "mealFromHoursSpec", "instagramFromValue",
  "osmTagsToRec", "guideMatchForRec", "mergeGuideMatch", "nearestListedCity"]) {
  vm.runInContext(extractFunction(name), sandbox);
}
vm.runInContext(enrichBlock[1], sandbox);
vm.runInContext(searchBlock[1], sandbox);
vm.runInContext(googleBlock[1], sandbox);

/* Variants: BKK expands, city is not duplicated, shorter recalls exist. */
const variants = sandbox.placeSearchVariants("Ginza Sushi Ichi BKK", "Bangkok");
check("BKK variant expands to Bangkok first", variants[0] === "Ginza Sushi Ichi Bangkok");
check("bare name variant present", variants.includes("Ginza Sushi Ichi"));
check("shorter Sushi Ichi variant present", variants.includes("Sushi Ichi Bangkok"));
check("no duplicated Bangkok", !variants.some((v) => /Bangkok Bangkok/i.test(v)));
const gaysorn = sandbox.placeSearchVariants("Ginza Sushi Ichi Gaysorn", "Bangkok");
check("venue variant kept", gaysorn[0] === "Ginza Sushi Ichi Gaysorn Bangkok");

/* Photon and Nominatim fixtures for the real sparse OSM node. */
const photonRec = sandbox.photonToRec({
  properties: { name: "Ginza Sushi Ichi", osm_type: "N", osm_id: 4503888089,
    osm_value: "restaurant", street: "Ratchadamri Road", city: "Bangkok",
    countrycode: "TH" },
  geometry: { coordinates: [100.5407433, 13.7439949] },
});
check("photon node converts", photonRec && photonRec.osmId === "4503888089" && photonRec.city === "Bangkok");
const nominatimRec = sandbox.nominatimToRec({
  osm_type: "node", osm_id: 4503888089, lat: "13.7439949", lon: "100.5407433",
  category: "amenity", type: "restaurant", name: "Ginza Sushi Ichi",
  namedetails: { "name:en": "Ginza Sushi Ichi" },
  address: { house_number: "494", road: "Ratchadamri Road", city: "Bangkok", postcode: "10330" },
  extratags: {},
});
check("nominatim node converts", nominatimRec && nominatimRec.osmId === "4503888089");
check("nominatim non-food filtered", sandbox.nominatimToRec({
  osm_type: "node", osm_id: 1, lat: "13.74", lon: "100.54",
  category: "shop", type: "mall", name: "Gaysorn Centre", namedetails: {}, address: {}, extratags: {},
}) === null);
const ranked = sandbox.rankPlaceResults([photonRec, nominatimRec,
  sandbox.normalizeRec({ name: "Sushi Ichiban", city: "Chiang Mai", lat: 18.78, lng: 98.98 }, "mine")],
  "Ginza Sushi Ichi BKK", "Bangkok");
check("rank dedupes OSM id and puts Ginza first",
  ranked.length === 2 && ranked[0].name === "Ginza Sushi Ichi");

/* Enrichment: sparse node becomes a full, honest card. */
const enriched = sandbox.inferRecDetails(photonRec);
check("cuisine filled", enriched.cuisine === "Edomae sushi omakase");
check("lunch spend estimated under cap", enriched.price === 4120 && enriched.priceEstimated === true);
check("meal, website, instagram, phone filled",
  enriched.meal === "both" && /ginza-sushiichi\.jp/.test(enriched.website) &&
  enriched.instagram === "sushiichibkk" && enriched.phone.includes("250 0014"));
check("current Gaysorn address corrects stale pin address", /Gaysorn Centre/.test(enriched.address));
check("hours and photo filled", /Tue-Sun/.test(enriched.hoursSpec) && /photo_tenpo_bankok2/.test(enriched.photo));
check("dinner over-cap warning in description", /dinner courses from/.test(enriched.description));
const missing = sandbox.missingRecFields(enriched).map((f) => f.key);
check("only comment, menu, score, reviews remain optional",
  JSON.stringify(missing) === JSON.stringify(["comment", "menuUrl", "score", "reviews"]));

/* Google links: gasearch, Maps place, short link. */
const gasearch = sandbox.parseGoogleMapsLink(
  "https://www.google.com/gasearch?hl=en-AU&cs=1&q=ginza%20sushi%20ichi&source=px.sh%2Fx%2Fgs%2Fm8%2F4#sv=CAMSnAIa7wEKBwoDdWRtEgAQARoQcHYtL2cvMTFjbnFmZnNzayohCg0vZy8xMWNucWZmc3Nr",
  "Bangkok");
check("gasearch link reads name", gasearch && gasearch.name === "Ginza Sushi Ichi" && gasearch.city === "Bangkok");
check("gasearch rec enriches to full card",
  sandbox.inferRecDetails(gasearch).cuisine === "Edomae sushi omakase");
const maps = sandbox.parseGoogleMapsLink(
  "https://www.google.com/maps/place/Ginza+Sushi+Ichi+BKK/@13.744688,100.540576,17z/data=!3d13.744688!4d100.540576",
  "Bangkok");
check("maps place link reads name and coords",
  maps && maps.name === "Ginza Sushi Ichi BKK" && Math.abs(maps.lat - 13.744688) < 1e-9);
check("short maps link flagged", sandbox.parseGoogleMapsLink("https://maps.app.goo.gl/abc123", "Bangkok").short === true);
check("non-google link rejected", sandbox.parseGoogleMapsLink("https://example.com/gasearch?q=x", "Bangkok") === null);

/* Regression: live Ginza card kept generic est. 700 and stale Erawan
   address because known details only filled blanks, and the main
   search "BKK" hid the created card from My places. */
const stale = sandbox.normalizeRec({ name: "Ginza Sushi Ichi", city: "Bangkok",
  cuisine: "Japanese sushi", price: 700, priceEstimated: true,
  address: "494 Ratchadamri Road, Bangkok", lat: 13.7439949, lng: 100.5407433,
  description: "Japanese sushi and sashimi.", comment: "mine" }, "mine");
const corrected = sandbox.inferRecDetails(stale);
check("known details replace generic estimate", corrected.price === 4120 && corrected.cuisine === "Edomae sushi omakase");
check("known details replace stale Erawan address", /Gaysorn Centre/.test(corrected.address) && Math.abs(corrected.lat - 13.744688) < 1e-9);
check("user comment kept through correction", corrected.comment === "mine");
const typed = sandbox.inferRecDetails(sandbox.normalizeRec({ name: "Ginza Sushi Ichi BKK",
  city: "Bangkok", price: 3000, priceEstimated: false }, "mine"));
check("typed price not overwritten by known estimate", typed.price === 3000);
check("knownChainFor finds Ginza", !!sandbox.knownChainFor(stale));
for (const needle of ['mainSearch.value=""', "activeFilters=[source]",
  "usePlaceImport(query)", "knownChainFor(row.userRec)"]) {
  check(`created-card visibility wiring: ${needle}`, index.includes(needle));
}

/* Search wiring guards: retries, fallback, no empty-result caching. */
for (const needle of ["placeSearchVariants(query,selectedCity)", "nominatim.openstreetmap.org/search",
  "Retrying...", "if(recs.length) placeSearchCache[cacheKey]=recs",
  "connection problem, not a missing restaurant", "gasearch|search"]) {
  check(`search wiring present: ${needle}`, index.includes(needle));
}
if (failures) process.exit(1);
console.log("search tests: Ginza Sushi Ichi BKK variants, Photon/Nominatim dedupe, gasearch link and full-card enrichment pass");
