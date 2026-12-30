#!/usr/bin/env node
/* Saved places persistence and typed spend (30 Dec 2026).
   Saved places were tab-only, so a refresh lost guide, My places and
   Shared recommendation saves. A typed over-cap spend must also stay
   exactly as typed: 6000 must not become a converted 5992. */
import { readFileSync } from "node:fs";
import vm from "node:vm";

const index = readFileSync("index.html", "utf8");
const legal = readFileSync("legal.html", "utf8");
const sw = readFileSync("sw.js", "utf8");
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

const savedBlock = index.match(/\/\* saved-places:start \*\/([\s\S]*?)\/\* saved-places:end \*\//);
check("saved-places block present", !!savedBlock);
const priceBlock = index.match(/\/\* typed-price:start \*\/([\s\S]*?)\/\* typed-price:end \*\//);
check("typed-price block present", !!priceBlock);

const sandbox = {
  console, URL,
  cleanText: (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || 200),
  cleanComment: (v) => String(v == null ? "" : v).trim().slice(0, 500),
  safeUrl: (v) => { try { const u = new URL(String(v || "")); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch { return ""; } },
  validCoord: (lat, lng) => typeof lat === "number" && typeof lng === "number" &&
    isFinite(lat) && isFinite(lng) && !(lat === 0 && lng === 0),
};
vm.createContext(sandbox);
vm.runInContext(savedBlock[1], sandbox);
vm.runInContext(priceBlock[1], sandbox);
for (const name of ["normalizeRec", "recKey", "mergeRecFields"]) {
  vm.runInContext(extractFunction(name), sandbox);
}

/* Guide slug, My place row id and Shared row id all persist as ids. */
const ids = sandbox.cleanSavedPlaceIds([
  "jay-fai", "user-my1", "user-shared1", "jay-fai", " bad id ", "", null, 42,
]);
check("guide, my and shared ids kept, duplicates and junk dropped",
  JSON.stringify(ids) === JSON.stringify(["jay-fai", "user-my1", "user-shared1", "42"]));
check("saved object round-trips ids",
  sandbox.savedPlacesObject(ids)["user-shared1"] === true);

/* Old tab snapshot object migrates by merging, not replacing. */
const migrated = sandbox.mergeSavedPlaceIds(
  ["jay-fai", "user-my1"],
  { "user-shared1": true, "jay-fai": true, "removed-place": false });
check("tab snapshot ids merge into stored ids",
  JSON.stringify(migrated) ===
    JSON.stringify(["jay-fai", "user-my1", "user-shared1"]));

/* Typed spend parsing: formatting only, no conversion or rounding. */
check("typed 6000 stays 6000", sandbox.parsePriceInput("6000") === 6000);
check("typed 6,000 stays 6000", sandbox.parsePriceInput("6,000") === 6000);
check("typed baht 6000 stays 6000", sandbox.parsePriceInput("฿ 6,000") === 6000);
check("blank spend stays blank", sandbox.parsePriceInput("") === 0);

const typed = sandbox.normalizeRec({
  name: "Pricey Place", city: "Bangkok", price: "6,000",
  priceTyped: true, priceEstimated: true,
}, "mine");
check("over-cap typed spend stored exactly",
  typed.price === 6000 && typed.priceTyped === true && typed.priceEstimated === false);
const merged = sandbox.mergeRecFields(typed, {
  price: 5992, priceEstimated: true, cuisine: "Steakhouse",
});
check("enrichment cannot convert typed 6000 to 5992",
  merged.price === 6000 && merged.priceTyped === true && !merged.priceEstimated);
const replaced = sandbox.mergeRecFields(typed, {
  price: 6500, priceTyped: true, priceEstimated: false,
});
check("explicit typed replacement wins", replaced.price === 6500 && replaced.priceTyped);

/* Wiring and privacy copy. */
for (const needle of [
  'SAVED_PLACES_KEY="thailandEating.savedPlaces.v1"',
  "var shortlist = loadSavedPlaces();",
  "saveSavedPlaces(); render(); return;",
  "mergeSavedPlaceIds(Object.keys(shortlist),state.shortlist||{})",
  "pruneSavedPlaces();",
  "placePriceTouched=true",
  "priceTyped:priceIsTyped",
  "priceTyped:!!rec.priceTyped",
  "saved-places-typed-price-18",
]) {
  check(`wiring present: ${needle}`, index.includes(needle));
}
check("index no longer says saved places are tab-only",
  !/Saved places[^<]{0,120}tab only/i.test(index) &&
  !index.includes("still live in this tab only"));
check("legal no longer says saved places clear on tab close",
  !legal.includes("live in the open tab only") &&
  legal.includes("Saved places stores only the card ids"));
check("page and worker versions match",
  index.includes('APP_VERSION="2026-12-30-saved-places-typed-price-18"') &&
  sw.includes('VERSION = "2026-12-30-saved-places-typed-price-18"'));

if (failures) {
  console.error(`saved places tests: ${failures} failure(s)`);
  process.exit(1);
}
console.log("saved places tests: all pass");
