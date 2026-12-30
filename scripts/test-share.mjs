#!/usr/bin/env node
/* Share on every card (30 Dec 2026). Extracts the marked share-card
   block from index.html so the shipped logic itself is tested:
   guide cards share a #place= deep link, My places and Shared
   recommendations keep the RTE1 recommendation link and code, and
   over-cap My places produce no payload at all. */
import { readFileSync } from "node:fs";
import vm from "node:vm";

const index = readFileSync("index.html", "utf8");
const sw = readFileSync("sw.js", "utf8");
let failures = 0;
const check = (label, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
  if (!ok) failures += 1;
};

const block = index.match(/\/\* share-card:start \*\/([\s\S]*?)\/\* share-card:end \*\//);
check("share-card block present", !!block);

const sandbox = {
  isOverCap: (rec) => !!(rec && rec.price > 5000),
  encodeShare: (rec) => "PAYLOAD-" + rec.name.replace(/[^A-Za-z0-9]+/g, "-"),
};
vm.createContext(sandbox);
vm.runInContext(block[1], sandbox);
const payload = sandbox.cardSharePayload;
const parsePlaceHash = sandbox.parsePlaceHash;
const BASE = "https://cooksley1.github.io/bangkok-eating-under-3500/";

function guideRow(name, city, priceLabel) {
  const row = [name, "michelin", "Guide", "both", 1000, priceLabel, false,
    "", "Daily", [], "", "https://example.com/source", city];
  row.id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  row.city = city;
  return row;
}
function userRow(rec) {
  const row = [rec.name, rec.source, "User", rec.meal || "", rec.price || 0,
    "", false, "", "", [], "", "", rec.city];
  row.id = "user-" + rec.id;
  row.city = rec.city;
  row.userRec = rec;
  return row;
}

/* Guide card: short deep link, no code, no personal data. */
let p = payload(guideRow("Jay Fai", "Bangkok", "฿1,000 to ฿1,500"), BASE);
check("guide share is a #place= deep link",
  p && p.kind === "guide" && p.url === BASE + "#place=jay-fai");
check("guide share has no recommendation code", p && p.code === "");
check("guide share text names place, city and price",
  p && p.text.includes("Jay Fai") && p.text.includes("Bangkok") &&
  p.text.includes("฿1,000 to ฿1,500"));
check("guide share title is plain", p && !p.title.includes("\u2014"));

/* Accented and punctuated names keep their existing card id. */
p = payload(guideRow("Côte by Mauro Colagreco", "Bangkok", "฿2,000"), BASE);
check("accented guide name deep link uses card id",
  p && p.url === BASE + "#place=c-te-by-mauro-colagreco");
p = payload(guideRow("80/20", "Bangkok", "฿1,800"), BASE);
check("punctuated guide name deep link uses card id",
  p && p.url === BASE + "#place=80-20");

/* My place: existing recommendation link and code, comment carried. */
p = payload(userRow({ id: "m1", source: "mine", name: "My Noodle Place",
  city: "Bangkok", price: 300, comment: "Order the boat noodles." }), BASE);
check("my place share keeps #rte1= link",
  p && p.kind === "recommendation" && p.url.startsWith(BASE + "#rte1="));
check("my place share keeps RTE1 code", p && p.code.startsWith("RTE1."));
check("my place share text carries the why-go comment",
  p && p.text.includes("Order the boat noodles."));

/* Shared recommendation: can be shared onward the same way. */
p = payload(userRow({ id: "s1", source: "shared", name: "Shared Seafood",
  city: "Phuket", price: 900, comment: "" }), BASE);
check("shared recommendation can be shared onward",
  p && p.kind === "recommendation" && p.code.startsWith("RTE1."));

/* Over-cap My place: private only, no payload. At cap: allowed. */
check("over-cap my place produces no share payload",
  payload(userRow({ id: "m2", source: "mine", name: "Pricey Place",
    city: "Bangkok", price: 5001, comment: "" }), BASE) === null);
check("at-cap my place can be shared",
  payload(userRow({ id: "m3", source: "mine", name: "Cap Place",
    city: "Bangkok", price: 5000, comment: "" }), BASE) !== null);
check("no row produces no payload", payload(null, BASE) === null);

/* Deep link parsing. */
check("place hash parses", parsePlaceHash("#place=jay-fai") === "jay-fai");
check("encoded place hash parses",
  parsePlaceHash("#place=dan-khao-man-gai-san-sai-") ===
    "dan-khao-man-gai-san-sai-");
check("recommendation hash is not a place hash",
  parsePlaceHash("#rte1=abc123") === null);
check("empty hash is not a place hash", parsePlaceHash("") === null);
check("junk place hash is rejected",
  parsePlaceHash("#place=<script>") === null);

/* Every checked-list slug is unique, so a deep link names one card. */
const dataBlock = index.slice(index.indexOf("var DATA = ["));
const names = [...dataBlock.slice(0, dataBlock.indexOf("\n];"))
  .matchAll(/^\s*\["([^"]+)",/gm)].map((m) => m[1]);
const slugs = names.map((n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
check("checked list has 159 places", names.length === 159);
check("checked-list card ids are unique",
  new Set(slugs).size === slugs.length);

/* Wiring: Share on every card, deep link resets and expands,
   native share with copy fallback, focus returns to the button. */
for (const needle of [
  'data-share-card="\'', 'aria-label="Share \'',
  'share-icon share-blocked', 'title="Share blocked:', 'class="share-icon" data-share-card=', "openShareRow(row,shareBtn)",
  "openGuideCardById(placeId)", "activeFilters=[]",
  'document.getElementById("search").value=""',
  "expanded={}", "jumpToCard(row)",
  "navigator.share", "shareCopyLinkBtn", "shareCopyCodeBtn",
  "closeShareModal", "shareReturnFocus",
  'window.addEventListener("hashchange"',
  ".actions{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:38px",
  "No menu link found for", "No Instagram link found for", "act-spacer",
  ".field[hidden]",
  "universal-share-icon-20",
]) {
  check(`wiring present: ${needle}`, index.includes(needle));
}
check("old user-only share button is gone",
  !index.includes("data-share-place"));
/* Glen's universal share icon: three hollow circles joined by two
   diagonal connectors, not the box-and-arrow upload glyph. */
for (const needle of [
  '<circle cx="6" cy="12" r="3"/>',
  '<circle cx="18" cy="5" r="3"/>',
  '<circle cx="18" cy="19" r="3"/>',
  '<path d="m8.6 10.5 6.8-4"/>',
  '<path d="m8.6 13.5 6.8 4"/>',
]) {
  check(`universal share icon geometry: ${needle}`, index.includes(needle));
}
check("box-and-arrow share glyph is gone",
  !index.includes('<path d="M12 3v12"/>') &&
  !index.includes('<path d="m7 8 5-5 5 5"/>') &&
  !index.includes('<path d="M5 13v7'));
check("page and worker versions match",
  index.includes('APP_VERSION="2026-12-30-universal-share-icon-20"') &&
  sw.includes('VERSION = "2026-12-30-universal-share-icon-20"'));

/* Fixed card action grid: no count-based reflow rules remain. */
check("no auto-fit card action reflow", !/\.actions[^{]*\{[^}]*auto-fit/.test(index));
check("no :has card action reflow", !index.includes(".actions:has("));

if (failures) {
  console.error(`share tests: ${failures} failure(s)`);
  process.exit(1);
}
console.log("share tests: all pass");
