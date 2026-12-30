#!/usr/bin/env node
/* Duplicate prevention, theme and photo contrast tests.
   Extracts the marked duplicate-check block from index.html so the
   shipped logic itself is tested, not a copy. */
import { readFileSync } from "node:fs";
import vm from "node:vm";

const index = readFileSync("index.html", "utf8");
const sw = readFileSync("sw.js", "utf8");
let failures = 0;
const check = (label, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
  if (!ok) failures += 1;
};

const block = index.match(/\/\* duplicate-check:start \*\/([\s\S]*?)\/\* duplicate-check:end \*\//);
check("duplicate-check block present", !!block);

function guideRow(name, city, lat, lng, extra = {}) {
  const row = [name, "michelin", "Guide", "both", 1000, "฿1,000", false,
    extra.detail || "", "Daily", [], "", extra.url || "https://example.com/source", city];
  row.id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  row.city = city; row.lat = lat; row.lng = lng;
  row.mapsQ = extra.mapsQ || `${name} ${city}`;
  row.ig = extra.ig || ""; row.menuUrl = extra.menuUrl || "";
  return row;
}
function userRow(rec) {
  const row = [rec.name, rec.source, "User", rec.meal || "", rec.price || 0, "", false,
    rec.address || "", "", [], "", rec.sourceUrl || "", rec.city];
  row.id = "user-" + rec.id; row.city = rec.city;
  row.lat = rec.lat; row.lng = rec.lng; row.userRec = rec;
  return row;
}

const DATA = [
  guideRow("Jay Fai", "Bangkok", 13.7525, 100.5048, { ig: "jayfai" }),
  guideRow("Thong Smith", "Bangkok", 13.7305, 100.5697,
    { mapsQ: "Thong Smith EmQuartier Bangkok", ig: "thongsmith" }),
  guideRow("Suan Thip", "Bangkok", 13.9100, 100.5200),
  userRow({ id: "mine1", source: "mine", name: "My Noodle Place", city: "Bangkok",
    address: "12 Sukhumvit Road", lat: 13.7400, lng: 100.5600,
    osmType: "node", osmId: "12345", instagram: "mynoodle", phone: "+66 81 234 5678" }),
  userRow({ id: "shared1", source: "shared", name: "Shared Seafood", city: "Phuket",
    address: "5 Beach Road", lat: 7.8800, lng: 98.3900, instagram: "" }),
];

const sandbox = {
  DATA,
  cleanText: (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || 200),
  validCoord: (lat, lng) => typeof lat === "number" && typeof lng === "number" &&
    isFinite(lat) && isFinite(lng) && !(lat === 0 && lng === 0),
  haversine: (lat1, lng1, lat2, lng2) => {
    const r = 6371000, rad = (d) => d * Math.PI / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
    return 2 * r * Math.asin(Math.sqrt(a));
  },
};
vm.createContext(sandbox);
vm.runInContext(block[1], sandbox);
const find = sandbox.findDuplicate;
const rec = (o) => Object.assign({ name: "", city: "Bangkok", address: "", lat: null, lng: null }, o);

let m = find(rec({ name: "Jay Fai", lat: 13.7526, lng: 100.5049 }));
check("exact guide name near coords is definite", m && m.level === "definite" && m.row[0] === "Jay Fai");

m = find(rec({ name: "Raan Jay Fai", lat: 13.7525, lng: 100.5048 }));
check("alias Raan Jay Fai at same spot is definite", m && m.level === "definite");

m = find(rec({ name: "Raan Jay Fai" }));
check("alias Raan Jay Fai without coords is definite", m && m.level === "definite");

m = find(rec({ name: "Jay Fai Crab Omelette" }));
check("contained name without coords asks same or different", m && m.level === "uncertain");

m = find(rec({ name: "Thong Smith", lat: 13.6900, lng: 100.7500 }));
check("same name far away (another branch) asks", m && m.level === "uncertain");

m = find(rec({ name: "Thong Smith", lat: 13.7306, lng: 100.5698 }));
check("same name at listed branch is definite", m && m.level === "definite");

m = find(rec({ name: "Totally Different Eatery", city: "Chiang Mai", lat: 18.79, lng: 98.98 }));
check("unrelated place is allowed", m === null);

m = find(rec({ name: "My Noodle Place", osmType: "node", osmId: "12345" }));
check("same OSM id in My places is definite", m && m.level === "definite" && m.section === "My places");

m = find(rec({ name: "Shared Seafood", city: "Phuket", lat: 7.8801, lng: 98.3901 }));
check("duplicate of Shared recommendation is definite", m && m.level === "definite" && m.section === "Shared recommendations");

m = find(rec({ name: "Suan Thipp" }));
check("near-spelling same city asks", m && m.level === "uncertain");

m = find(rec({ name: "My Noodle", address: "12 Sukhumvit Road, Bangkok" }));
check("same house address plus similar name is definite", m && m.level === "definite");

m = find(rec({ name: "My Noodle Place" }), { excludeId: "mine1" });
check("editing own place does not match itself", m === null);

m = find(rec({ name: "Thong Smith", lat: 13.6900, lng: 100.7500 }),
  { excludeRowIds: ["thong-smith"] });
check("declared different branch is allowed", m === null);

m = find(rec({ name: "Jay Fai", instagram: "jayfai", lat: 13.6900, lng: 100.7500 }));
check("same Instagram far away asks (branch ambiguity)", m && m.level === "uncertain");

/* Theme toggle and persistence guards. */
for (const needle of ['id="themeBtn"', "thailandEating.theme.v1", "storedTheme",
  'data-theme="dark"', 'data-theme="light"', "◐ System", "☀ Light", "☾ Dark"]) {
  check(`theme feature present: ${needle}`, index.includes(needle));
}
check("system is the default theme", index.includes('storageGet(THEME_KEY,"system")'));

/* Photo contrast: worst-case black or white photo behind the overlay. */
function lum([r, g, b]) {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const [hi, lo] = [Math.max(lum(a), lum(b)), Math.min(lum(a), lum(b))];
  return (hi + 0.05) / (lo + 0.05);
}
function composite(surface, photo, opacity, overlay) {
  return surface.map((s, i) => {
    const withPhoto = opacity * photo[i] + (1 - opacity) * s;
    return overlay * s + (1 - overlay) * withPhoto;
  });
}
const lightSurface = [255, 253, 248], lightInk = [27, 35, 51], lightMuted = [57, 65, 90];
for (const photo of [[0, 0, 0], [255, 255, 255]]) {
  const top = composite(lightSurface, photo, 0.8, 0.48);
  const bottom = composite(lightSurface, photo, 0.8, 0.84);
  check(`light ink contrast over ${photo[0] ? "white" : "black"} photo top >= 4.5`,
    contrast(lightInk, top) >= 4.5);
  check(`light muted contrast over ${photo[0] ? "white" : "black"} photo bottom >= 4.5`,
    contrast(lightMuted, bottom) >= 4.5);
}
const darkSurface = [26, 32, 48], darkInk = [241, 236, 223], darkMuted = [195, 202, 217];
for (const photo of [[0, 0, 0], [255, 255, 255]]) {
  const top = composite(darkSurface, photo, 0.58, 0.52);
  const bottom = composite(darkSurface, photo, 0.58, 0.82);
  check(`dark ink contrast over ${photo[0] ? "white" : "black"} photo top >= 4.5`,
    contrast(darkInk, top) >= 4.5);
  check(`dark muted contrast over ${photo[0] ? "white" : "black"} photo bottom >= 4.5`,
    contrast(darkMuted, bottom) >= 4.5);
}
check("light photo opacity strengthened to .8", index.includes(".card-bg{position:absolute") && index.includes("opacity:.8"));
check("dark photo opacity .58 both theme routes",
  (index.match(/opacity:\.58/g) || []).length >= 2);

/* Service worker update guards. */
const appVersion = (index.match(/APP_VERSION="([^"]+)"/) || [])[1];
const swVersion = (sw.match(/const VERSION = "([^"]+)"/) || [])[1];
check("page and worker versions match", !!appVersion && appVersion === swVersion);
for (const needle of ["version-check=", "preserveUiStateForUpdate", "restoreUiStateAfterUpdate",
  "Reload now", "updateReloadIsSafe", "autoReloadAt"]) {
  check(`update flow present: ${needle}`, index.includes(needle));
}
check("worker activates immediately", sw.includes("self.skipWaiting()"));
check("worker navigation bypasses HTTP cache", sw.includes('cache: "reload"'));
check("worker shell html network-first", sw.includes("networkFirst"));

if (failures) { console.error(`${failures} duplicate/theme test(s) failed`); process.exit(1); }
console.log("duplicate, theme, contrast and update tests passed");
