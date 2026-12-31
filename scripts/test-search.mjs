#!/usr/bin/env node
/* Add-search recall tests. Regression, 30 Dec 2026: Toritaro Bangkok
   returned only Tori Tori and Tonkotsu Kazan returned one branch.
   Earlier same day, Ginza Sushi Ichi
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
  document: { baseURI: "https://cooksley1.github.io/bangkok-eating-under-3500/" },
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
for (const name of ["parsePriceInput", "normalizeRec", "recKey", "missingRecFields", "mergeRecFields",
  "osmOpeningHoursToSpec", "mealFromHoursSpec", "instagramFromValue",
  "osmTagsToRec", "searchInitialismAliases", "guideMatchForRec", "mergeGuideMatch", "nearestListedCity"]) {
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
  ranked.length === 1 && ranked[0].name === "Ginza Sushi Ichi");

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
const shortLink=sandbox.parseGoogleMapsLink("https://maps.app.goo.gl/unknown123", "Bangkok");
check("unknown short maps link flagged and kept", shortLink.short === true && shortLink.sourceUrl.includes("unknown123"));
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


/* Toritaro: absent from OSM, checked seed exact, Tori Tori close only. */
const toritaroVariants=sandbox.placeSearchVariants("Toritaro Bangkok","Bangkok");
check("Toritaro split variant present",toritaroVariants.some(v=>/Tori Taro/i.test(v)));
const toritaroSeed=sandbox.seedSearchResults("Toritaro Bangkok","Bangkok");
check("Toritaro checked seed exact",toritaroSeed.length===1&&/953 Community Mall/.test(toritaroSeed[0].address)&&toritaroSeed[0]._searchSource==="Checked branch list");
check("Tori Tori is close, not exact",sandbox.searchNameScore("Toritaro Bangkok","Tori Tori")<1.28&&sandbox.searchNameScore("Toritaro Bangkok","Tori Tori")>=0.72);
const toritaroRanked=sandbox.rankPlaceResults(toritaroSeed.concat([
  sandbox.normalizeRec({name:"Tori Tori",city:"Bangkok",lat:13.728,lng:100.575,address:"Soi Thong Lo 2"},"mine")
]),"Toritaro Bangkok","Bangkok");
check("Toritaro ranks before close Tori Tori",toritaroRanked[0].name==="Toritaro Bangkok"&&toritaroRanked[0]._matchLabel==="Exact match"&&toritaroRanked[1]._matchLabel.startsWith("Close match"));

/* Tonkotsu Kazan: official three branches plus OSM Surawong, grouped. */
const kazanSeeds=sandbox.seedSearchResults("Tonkotsu Kazan","Bangkok");
check("Kazan checked branches present",kazanSeeds.length===3);
const kazanOsm=sandbox.overpassElementToRec({type:"node",id:6512253789,lat:13.728,lon:100.53,
  tags:{amenity:"restaurant",name:"Tonkatsu Kazan Ramen","addr:housenumber":"18-19","addr:street":"Surawong Road","addr:city":"Bangkok"}});
const kazanRanked=sandbox.rankPlaceResults(kazanSeeds.concat([kazanOsm]),"Tonkotsu Kazan","Bangkok");
check("Kazan all branches grouped",kazanRanked.length===4&&kazanRanked.every(r=>r._branchCount===4&&r._nameScore>=1.28));
check("Kazan spelling variant present",sandbox.placeSearchVariants("Tonkotsu Kazan","Bangkok").some(v=>/Tonkatsu Kazan/i.test(v)));
const kazanDup=sandbox.rankPlaceResults(kazanSeeds.concat([
  sandbox.normalizeRec({name:"Tonkotsu Kazan Ramen",city:"Bangkok",lat:13.7465,lng:100.5326,address:"Siam Center"},"mine")
]),"Tonkotsu Kazan","Bangkok");
check("Kazan same branch dedupes",kazanDup.length===3);

/* Broad sample: Thai, Japanese, English, chains, independents, malls. */
const sample=[
 ["Som Tam Jay So","Som Tam Jay So"],["Somtam Nua","Som Tam Nua"],
 ["Pad Thai Thip Samai","Phad Thai Thip Samai"],["Khao Soi Khun Yai","Kaw Soi Khun Yai"],
 ["Rung Rueang Pork Noodle","Rung Rueng Pork Noodle"],["Baan Tepa","Ban Tepa"],
 ["Tonkatsu Wako","Tonkatsu Wako"],["Sushi Masato","Sushi Masato"],
 ["Yayoi","Yayoi"],["Fuji Restaurant","Fuji Japanese Restaurant"],
 ["MK Restaurant","MK Restaurant"],["Sizzler","Sizzler"],
 ["After You Dessert Cafe","After You Dessert Café"],["Greyhound Cafe","Greyhound Café"],
 ["Din Tai Fung","Din Tai Fung"],["Tim Ho Wan","Tim Ho Wan"],
 ["Burger King","Burger King"],["McDonald's","McDonalds"],
 ["Thonglor","Thong Lo"],["Sukhumvit","Sukumvit"]
];
sample.forEach(([query,name])=>{
  check(`broad sample strong: ${query}`,sandbox.searchNameScore(query,name)>=1.28);
});
const overpassQuery=sandbox.overpassSearchQuery("Tonkotsu Kazan","Bangkok",[13.7563,100.5018]);
check("Overpass branch sweep covers brand and aliases",
  overpassQuery.includes('"brand"')&&overpassQuery.includes('"alt_name"')&&overpassQuery.includes("out center tags 120"));
check("Overpass pattern catches Kazan token",/kazan/i.test(overpassQuery));

/* Search wiring guards: retries, fallback, no empty-result caching. */
for (const needle of ["placeSearchVariants(query,selectedCity)", "nominatim.openstreetmap.org/search",
  "Retrying...", "placeSearchCache[cacheKey]={at:Date.now(),recs:recs", "placeSearchProgress", "Cancel search", "Create card for", "overpass-api.de/api/interpreter", "await delay(1100)", "branches found. Pick the branch", "Explicit Search or Enter only", "SEARCH_SHOP_TYPES",
  "Search could not reach", "gasearch|search"]) {
  check(`search wiring present: ${needle}`, index.includes(needle));
}

/* OXBO regression, 30 Dec 2026: random Google place absent from open
   search, and Glen's link was cid-only with no readable name/coords. */
const oxboSeed=sandbox.seedSearchResults("OXBO Bangkok","Bangkok");
check("OXBO checked seed exact",oxboSeed.length===1&&/Millennium Hilton/.test(oxboSeed[0].address)&&oxboSeed[0].price===2500&&oxboSeed[0].priceEstimated===true);
const oxboCid=sandbox.parseGoogleMapsLink("https://maps.google.com/?cid=13906489018607414634&hl=en&gl=au&entry=ac","Bangkok");
check("known cid resolves to OXBO card",oxboCid&&oxboCid.name==="OXBO Bangkok"&&/Charoen Nakhon/.test(oxboCid.address)&&oxboCid.hoursSpec==="daily 17:00-23:00");
const unknownCid=sandbox.parseGoogleMapsLink("https://maps.google.com/?cid=123456789&hl=en","Bangkok");
check("unknown cid kept for name entry",unknownCid&&unknownCid.cidOnly===true&&unknownCid.cid==="123456789"&&/cid=123456789/.test(unknownCid.sourceUrl));
for (const needle of ["google.cidOnly","pendingCidUrl","place ID, with no name or address"]) {
  check(`cid fallback wiring: ${needle}`, index.includes(needle));
}

/* Foursquare index, 30 Dec 2026: OXBO random test missed by OSM.
   Real shard rows from places/, Apache 2.0 release 2025-02-06. */
check("fsq shard keys first and longest", JSON.stringify(sandbox.fsqShardKeysForQuery("OXBO Bangkok","Bangkok"))===JSON.stringify(["o","b"])||JSON.stringify(sandbox.fsqShardKeysForQuery("OXBO Bangkok","Bangkok"))===JSON.stringify(["o"]));
check("fsq shard keys Ginza", sandbox.fsqShardKeysForQuery("Ginza Sushi Ichi BKK","Bangkok")[0]==="g");
const fsqRows=(key)=>JSON.parse(readFileSync(`places/${key}.json`,"utf8"));
const oxboFsq=sandbox.fsqSearchResults(fsqRows("o"),"OXBO Bangkok","Bangkok");
check("fsq OXBO found exact", oxboFsq.length>=1&&/^Oxbo$/i.test(oxboFsq[0].name)&&/Charoen Nakhon/.test(oxboFsq[0].address)&&/Foursquare/.test(oxboFsq[0]._searchSource));
const ginzaFsq=sandbox.fsqSearchResults(fsqRows("g"),"Ginza Sushi Ichi BKK","Bangkok");
check("fsq Ginza Gaysorn found", ginzaFsq.length>=1&&/Ginza Sushi Ichi/.test(ginzaFsq[0].name)&&/Gaysorn/.test(ginzaFsq[0].address)&&/250 0014/.test(ginzaFsq[0].phone));
const kazanFsq=sandbox.fsqSearchResults(fsqRows("t").concat(fsqRows("k")),"Tonkotsu Kazan","Bangkok");
check("fsq Kazan branches at least five", kazanFsq.filter(r=>/Kazan/.test(r.name)).length>=5);
check("fsq Kazan Siam and Chamchuri", kazanFsq.some(r=>/Siam Center/.test(r.address))&&kazanFsq.some(r=>/Chamchuri/.test(r.address)));
const toritaroFsq=sandbox.fsqSearchResults(fsqRows("t"),"Toritaro Bangkok","Bangkok");
check("fsq Toritaro absent, seed still needed", !toritaroFsq.some(r=>/Toritaro/i.test(r.name)&&r._fsqScore>=1.28));
check("fsq notice present", readFileSync("places/NOTICE.txt","utf8").includes("Apache License, Version 2.0"));
for (const needle of ["loadFsqShard","fsqSearchResults(fsqRows,query,selectedCity)","Foursquare Thailand place index","places/NOTICE.txt"]) {
  check(`fsq wiring present: ${needle}`, index.includes(needle));
}

/* Provisional label and branch counts, 30 Dec 2026: live Sushiro, MK
   and After You searches showed no clear provisional Foursquare label,
   and MK heading said 61 branches while only 24 rows were shown. */
for (const [query,key] of [["Sushiro Bangkok","s"],["MK Restaurant Bangkok","m"],["After You Bangkok","a"]]) {
  const fsq=sandbox.fsqSearchResults(fsqRows(key),query,"Bangkok");
  const rankedFsq=sandbox.rankPlaceResults(fsq,query,"Bangkok");
  check(`fsq provisional label visible: ${query}`,
    rankedFsq.length>0 && rankedFsq.every(r=>!/Foursquare/.test(r._searchSource||"") ||
      /^(Provisional Foursquare result|Foursquare open places), refreshed \d{4}-\d{2}/.test(sandbox.searchSourceLabel(r,true))) &&
    rankedFsq.some(r=>/Provisional Foursquare result, refreshed \d{4}-\d{2}/.test(sandbox.searchSourceLabel(r,true))));
  check(`fsq source label collapsed: ${query}`,
    rankedFsq.every(r=>(sandbox.searchSourceLabel(r,false).match(/Foursquare/g)||[]).length<=1));
  check(`branch counts shown and total: ${query}`,
    rankedFsq.length<=24 && rankedFsq[0]._shownStrong<=24 &&
    rankedFsq[0]._totalStrong>=rankedFsq[0]._shownStrong &&
    rankedFsq.every(r=>r._branchShownCount<=r._branchCount));
}
const mkRanked=sandbox.rankPlaceResults(
  sandbox.fsqSearchResults(fsqRows("m"),"MK Restaurant Bangkok","Bangkok"),
  "MK Restaurant Bangkok","Bangkok");
check("MK total exceeds shown rows honestly", mkRanked[0]._totalStrong>mkRanked[0]._shownStrong);
/* Regression, 30 Dec 2026 live pre-fix: MK heading said 39 branches,
   only 2 rows under it were shown, summary said 24. Name variants
   split one branch family into several groups and sorting interleaved
   them. Shown rows, heading shown-of-total and summary must agree. */
check("MK variants one branch group, counts agree",
  mkRanked.length===24 && mkRanked.every(r=>r._branchGroup==="mk") &&
  mkRanked[0]._branchShownCount===24 &&
  mkRanked[0]._branchCount<mkRanked[0]._totalStrong &&
  mkRanked[0]._branchCount+ (mkRanked[0]._totalStrong-mkRanked[0]._branchCount)===mkRanked[0]._totalStrong &&
  mkRanked[0]._shownStrong===24);
const sushiroRanked=sandbox.rankPlaceResults(
  sandbox.fsqSearchResults(fsqRows("s"),"Sushiro Bangkok","Bangkok"),
  "Sushiro Bangkok","Bangkok");
check("Sushiro Thai-suffix variants one branch group",
  sushiroRanked.length===24 && sushiroRanked.every(r=>r._branchGroup==="susiro") &&
  sushiroRanked[0]._branchShownCount===24 &&
  sushiroRanked[0]._branchCount===sushiroRanked[0]._totalStrong);
check("branch group key strips generic and venue tails",
  sandbox.branchGroupKey({name:"MK Restaurants @Lotus"})==="mk" &&
  sandbox.branchGroupKey({name:"After You Dessert Cafe"})==="after yo" &&
  sandbox.branchGroupKey({name:"MK Gold"})==="mk gold");
for (const needle of ["Provisional Foursquare results", "showing \"+shownInGroup+\" of",
  "strong matches found, showing", "searchHelpModal", "searchHelpBtn",
  "handleShortGoogleLink", "Open it", "No exact match. Create the card",
  "fsqShardUrl(key,step>0)", "clearPlaceSearchResults()",
  "linkRunId!==placeSearchRunId", "other strong match", "cache:step>0?\"reload\":\"no-cache\"",
  "if(!failures.length){"]) {
  check(`label/count/help wiring: ${needle}`, index.includes(needle));
}
check("long search hint moved to help popup",
  index.includes("Tap ? for sources and short-link help") &&
  index.includes("How place search works") &&
  index.includes('<span class="hint" id="placeSearchHint">Name and area, or paste a Google link.'));

/* TMD regression, 30 Dec 2026: short link resolves to
   "TMD: Todd Meat D", 80 Phra Athit Road. Foursquare has the place
   as "Todd Meat D" (Butcher, refreshed 2023-10) without the acronym;
   no OpenStreetMap match was indexed. Colon initialisms are general:
   acronym, expanded name and acronym-plus-name must all match. */
for (const query of ["TMD: Todd Meat D", "TMD Todd Meat D", "Todd Meat D", "TMD"]) {
  const seed=sandbox.seedSearchResults(query,"Bangkok");
  check(`TMD seed found: ${query}`, seed.length>=1 && seed[0].name==="TMD: Todd Meat D" &&
    /80 Phra Athit/.test(seed[0].address) && seed[0].price===900 && seed[0].priceEstimated===true);
  const fsq=sandbox.fsqSearchResults(fsqRows("t"),query,"Bangkok");
  check(`fsq Todd Meat D found: ${query}`, fsq.some(r=>r.name==="Todd Meat D" && r._fsqScore>=1.28));
}
check("initialism aliases general", sandbox.searchInitialismAliases("ABC: Alpha Beta Cafe").includes("alpha beta cafe") &&
  sandbox.searchNameScore("ABC Alpha Beta Cafe","Alpha Beta Cafe")>=1.9 &&
  sandbox.searchNameScore("Alpha Beta Cafe","ABC: Alpha Beta Cafe")>=1.9);
check("TMD variants include expanded name",
  sandbox.placeSearchVariants("TMD: Todd Meat D","Bangkok").some(v=>/^Todd Meat D/i.test(v)));
const tmdFsq=sandbox.fsqSearchResults(fsqRows("t"),"TMD: Todd Meat D","Bangkok")
  .find(r=>r.name==="Todd Meat D");
const tmdEnriched=sandbox.inferRecDetails(tmdFsq);
check("TMD enrichment replaces Butcher and fills card",
  tmdEnriched.cuisine==="Steakhouse" && tmdEnriched.price===900 &&
  tmdEnriched.meal==="dinner" && /959 1591/.test(tmdEnriched.phone) &&
  /Fri-Sun 18:00-23:00/.test(tmdEnriched.hoursSpec));
const tmdShort=sandbox.parseGoogleMapsLink("https://maps.app.goo.gl/8AN68MAAdDAgT4Tz9","Bangkok");
check("known TMD short link resolves to seed", tmdShort && tmdShort.name==="TMD: Todd Meat D" && !tmdShort.short);
const tmdFull=sandbox.parseGoogleMapsLink(
  "https://www.google.com/maps/place/TMD%3A+Todd+Meat+D/@13.76225,100.49395,17z/data=!3d13.76225!4d100.49395",
  "Bangkok");
check("full Maps place link reads colon name and coords",
  tmdFull && tmdFull.name==="TMD: Todd Meat D" && Math.abs(tmdFull.lat-13.76225)<1e-9);
const tmdQuery=sandbox.parseGoogleMapsLink(
  "https://www.google.com/maps/search/?api=1&query=TMD%3A%20Todd%20Meat%20D%2C%2080%20Phra%20Athit%20Road%2C%20Bangkok",
  "Bangkok");
check("full Maps query link drops address tail",
  tmdQuery && tmdQuery.name==="TMD: Todd Meat D");
check("full Maps TMD enriches", sandbox.inferRecDetails(tmdFull).cuisine==="Steakhouse");


/* Shard loading: versioned URL first, plain URL retry with cache
   reload, and one search cancelling must not poison the shared shard
   download for the next search. Live pre-fix the Foursquare source
   did not answer while Pages was still deploying the shards. */
{
  const urls=[];
  sandbox.fetch=async(url,opts)=>{
    urls.push([url,opts.cache]);
    if(urls.length===1) return {ok:false,status:404,json:async()=>({})};
    return {ok:true,status:200,json:async()=>[["Retry Place",13.75,100.5]]};
  };
  const rows=await sandbox.loadFsqShard("q");
  check("shard plain-url retry after versioned 404",
    rows[0][0]==="Retry Place" &&
    urls[0][0]==="https://cooksley1.github.io/bangkok-eating-under-3500/places/q.json?v=2025-02-06" &&
    urls[0][1]==="no-cache" &&
    urls[1][0]==="https://cooksley1.github.io/bangkok-eating-under-3500/places/q.json" &&
    urls[1][1]==="reload");
}
{
  let release;
  sandbox.fetch=()=>new Promise(resolve=>{
    release=()=>resolve({ok:true,status:200,json:async()=>[["Shared Place",13.75,100.5]]});
  });
  const controller=new AbortController();
  const cancelled=sandbox.loadFsqShard("x",controller.signal)
    .then(()=>false,error=>error.name==="AbortError");
  const next=sandbox.loadFsqShard("x");
  controller.abort();
  check("cancelled search does not poison shared shard", await cancelled===true);
  release();
  check("next search reuses shared shard download", (await next)[0][0]==="Shared Place");
}
check("shard timeout wiring", index.includes("controller.abort(); },12000)"));
check("stale results cleared on link paste",
  (index.match(/clearPlaceSearchResults\(\)/g)||[]).length>=4 &&
  index.includes('document.getElementById("placeResults").innerHTML=""'));

/* Named recall set, 31 Dec 2026. Found or duplicate-blocked cases
   above plus absent-from-free-sources cases must not false-match:
   Sorn, Jeh O Chula and Woo Cafe were absent from the Foursquare
   index sample, and substring or generic-word hits (Samosorn,
   Aksorn, Wake Up Coffee) are not those restaurants. */
for (const [query, wrong] of [["Sorn","Samosorn"],["Sorn","Aksorn"],
  ["Sorn","Methavalai Sorndaeng"],["Jeh O Chula","JOMO Bakehouse"],
  ["Woo Cafe","Wake Up Coffee"],["Ginza Sushi Ichi BKK","Gen Sushi II"],
  ["MK Restaurant Bangkok","TMD: Todd Meat D"]]) {
  check(`recall absent not false strong: ${query} vs ${wrong}`,
    sandbox.searchNameScore(query,wrong)<1.28);
}
check("recall Sorn absent from fsq strong",
  !sandbox.fsqSearchResults(fsqRows("s"),"Sorn","Bangkok").some(r=>r._fsqScore>=1.28&&/^Sorn\b/i.test(r.name)));
check("recall Woo Cafe absent from fsq strong",
  !sandbox.fsqSearchResults(fsqRows("w"),"Woo Cafe","Chiang Mai").some(r=>r._fsqScore>=1.28&&/^Woo Cafe\b/i.test(r.name)));
check("acronym query strong not exact for expanded name",
  sandbox.searchNameScore("TMD","Todd Meat D")>=1.28 &&
  sandbox.searchNameScore("TMD","Tham Ma Da")<1.9);
check("guide cuisine is not a name alias",
  !index.includes("[row.mapsQ,row.cuisine]"));

if (failures) process.exit(1);
console.log("search tests: Toritaro seed and close-match separation, Kazan branches, broad Thai/Japanese/English sample, Ginza variants, dedupe, gasearch link, Foursquare index and enrichment pass");
