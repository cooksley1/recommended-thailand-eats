#!/usr/bin/env node
/*
Static page checks for Thailand Eating (30 Dec 2026).
The whole app is index.html plus legal.html, with no build step and
no shipped JS files, so the gate syntax-checks the inline scripts
here instead. Also guards the legal footer lines and the
accessibility fixes from the 30 Dec 2026 audit, so a later edit
cannot quietly drop them.
*/
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import vm from "node:vm";

const failures = [];
const fail = (msg) => failures.push(msg);

for (const file of ["index.html", "legal.html"]) {
  if (!existsSync(file)) { fail(`${file} missing`); continue; }
  const html = readFileSync(file, "utf8");
  if (html.includes("\u2014")) fail(`${file} contains an em dash`);
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { new vm.Script(m[1], { filename: file }); }
    catch (e) { fail(`${file} inline script does not parse: ${e.message}`); }
  }
  for (const needle of ["The Slow Travel Planner", "ABN 83 769 682 696", "admin@theslowtravelplanner.com"]) {
    if (!html.includes(needle)) fail(`${file} is missing operator detail: ${needle}`);
  }
}

const index = existsSync("index.html") ? readFileSync("index.html", "utf8") : "";
if (!index.includes('href="legal.html"')) fail("index.html footer does not link legal.html");
if (!/:focus-visible\{outline:3px/.test(index)) fail("index.html focus-visible outline missing");
if (!index.includes("--gold:#856211")) fail("index.html contrast-fixed gold token #856211 missing");
// Every input or select needs an aria-label, or an id a label points at.
for (const m of index.matchAll(/<(input|select)\b[^>]*>/gi)) {
  const tag = m[0];
  if (/aria-label=/.test(tag)) continue;
  const id = (tag.match(/\bid="([^"]+)"/) || [])[1];
  if (id && index.includes(`for="${id}"`)) continue;
  fail(`unlabelled control: ${tag.slice(0, 90)}`);
}

// 30 Dec 2026 step-through: 1 place grammar, count wraps not ellipsis,
// price tick labels short enough for the shared slider/Filters row.
if (!index.includes('rows.length===1?"":"s"')) fail("count line does not singularise 1 place");
if (/\.count(-line)?\{[^}]*text-overflow:ellipsis/.test(index)) fail("count line truncates with ellipsis");
if (!index.includes("<span>฿1k</span>")) fail("price tick labels not shortened");
// 30 Dec 2026: user recommendations, sharing, PWA and Logo 3.
for (const needle of [
  "Recommended Thailand Eats", "icon.svg", "manifest.webmanifest",
  "Add your place", "My places", "Shared recommendations",
  "Tell people why they should go here", "Save to home screen",
  "photon.komoot.io", "RTE1.", "#rte1=", "serviceWorker", "overpass-api.de", "Optional details not added", "Share blocked"
]) {
  if (!index.includes(needle)) fail(`index.html missing user/PWA feature: ${needle}`);
}
for (const file of ["manifest.webmanifest", "sw.js", "icon.svg", "icon-maskable.svg"]) {
  if (!existsSync(file)) fail(`${file} missing`);
}
if (existsSync("manifest.webmanifest")) {
  try {
    const manifest = JSON.parse(readFileSync("manifest.webmanifest", "utf8"));
    if (manifest.display !== "standalone") fail("manifest display is not standalone");
    if (!manifest.icons?.some((icon) => icon.purpose === "any")) fail("manifest has no any-purpose icon");
    if (!manifest.icons?.some((icon) => icon.purpose === "maskable")) fail("manifest has no maskable icon");
  } catch (e) { fail(`manifest does not parse: ${e.message}`); }
}
if (existsSync("sw.js")) {
  const sw = readFileSync("sw.js", "utf8");
  try { new vm.Script(sw, { filename: "sw.js" }); }
  catch (e) { fail(`sw.js does not parse: ${e.message}`); }
  if (!sw.includes("SKIP_WAITING")) fail("sw.js has no update flow");
}
if (existsSync("icon.svg") && !readFileSync("icon.svg", "utf8").includes("data:image/webp;base64,")) {
  fail("icon.svg does not contain the chosen Logo 3 image");
}

// 30 Dec 2026 regressions: share prefix, native confirm, label, photos, SW lag, over-cap.
if (index.includes("window.confirm")) fail("native confirm still used for remove");
if (index.includes("to shortlist")) fail("Save accessible label still says shortlist");
if (!index.includes("from Saved places") || !index.includes("to Saved places")) fail("Saved places accessible label missing");
if (!/rte1\|rec/.test(index) || !/rte1\|te1/.test(index)) fail("legacy share prefixes not accepted");
if (!index.includes('updateViaCache:"none"')) fail("service worker update can lag behind HTTP cache");
if (!index.includes(".card-bg{position:absolute") || !index.includes("opacity:.8")) fail("faded card photo layer weakened");
if (!index.includes('loading="lazy"') || !index.includes('onerror="this.remove()"')) fail("card photo lazy/fallback missing");
// 30 Dec 2026: no background photo credit/removal comment on each
// card. Attribution and the removal route stay in the footer/legal.
if (index.includes("<strong>Background photo:</strong>") ||
    index.includes("Faded for readability. Removal requests")) {
  fail("per-card background photo credit/removal comment still present");
}
if (!index.includes("Background photos belong to their owners") ||
    !index.includes("Photo corrections and removal requests: admin@theslowtravelplanner.com")) {
  fail("footer photo attribution/removal route missing");
}
const legal = existsSync("legal.html") ? readFileSync("legal.html", "utf8") : "";
if (!legal.includes("Photo corrections and removal requests go to the same email") ||
    legal.includes("photo source named in each card Details")) {
  fail("legal photo attribution/removal route missing or stale");
}
const imgCount=(index.match(/"https:\/\//g)||[]).length;
if (imgCount<150) fail("card photo/source URL count dropped");
if (!index.includes("isOverCap") || !index.includes("private only")) fail("over-cap private-only rule missing");
// 30 Dec 2026: card bottom row. The Save button aria-label must close
// before its visible label, or the browser swallows the details section
// into the button and the card bottom renders as one truncated pill.
if (!index.includes('to Saved places")+\'">\'+(inShort?')) fail("Save button aria-label not closed before visible label");
// 30 Dec 2026: card action buttons identical on every card. Fixed
// 5-column single line, fixed 38px rows, missing Menu/Instagram disabled in
// slot. Count-based reflow (auto-fit, :has nth-child) made 5-button
// cards one row and 6-button cards 3+3, so buttons moved between cards.
if (!index.includes(".actions{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:38px")) fail("card actions are not a fixed 5-column single-line grid");
if (/\.actions[^{]*\{[^}]*auto-fit/.test(index)) fail("card actions reflow by button count (auto-fit)");
if (index.includes(".actions:has(")) fail("card actions reflow by button count (:has)");
if (!index.includes("No menu link found for")) fail("missing Menu slot is not a disabled placeholder");
if (!index.includes("No Instagram link found for")) fail("missing Instagram slot is not a disabled placeholder");
if (!index.includes("act-spacer")) fail("user action row has no fixed third slot");
if (!index.includes(".act:disabled{")) fail("disabled card action slot styling missing");
if (!index.includes('class="share-icon" data-share-card=')) fail("share icon top right of card missing");
if (!index.includes('title="Share \'+esc(r[0])+\'"')) fail("share icon tooltip missing");
if (!index.includes("share-icon share-blocked")) fail("over-cap share blocked icon state missing");
if (index.includes('class="act" data-share-card')) fail("old Share text button still in card actions");
// Glen's exact universal share icon: three hollow circles joined by
// two diagonal connectors. The box-and-arrow glyph is not a substitute.
for (const needle of ['<circle cx="6" cy="12" r="3"/>',
  '<circle cx="18" cy="5" r="3"/>', '<circle cx="18" cy="19" r="3"/>',
  '<path d="m8.6 10.5 6.8-4"/>', '<path d="m8.6 13.5 6.8 4"/>']) {
  if (!index.includes(needle)) fail(`universal share icon geometry missing: ${needle}`);
}
if (index.includes('<path d="M12 3v12"/>') ||
    index.includes('<path d="m7 8 5-5 5 5"/>') ||
    index.includes('<path d="M5 13v7')) {
  fail("box-and-arrow share glyph still present");
}
if (!index.includes(".act{display:inline-flex;align-items:center;justify-content:center;min-width:0")) fail("card action buttons not centred in grid cells");

// 30 Dec 2026 duplicate prevention, theme toggle, forced update.
for (const needle of ["findDuplicate", "guardDuplicate", "duplicateModal",
  "Same place, show it", "Different place, add it", "is already in",
  'id="themeBtn"', "thailandEating.theme.v1", "preserveUiStateForUpdate",
  "version-check=", "Reload now"]) {
  if (!index.includes(needle)) fail(`index.html missing duplicate/theme/update feature: ${needle}`);
}
// 30 Dec 2026: compact header. No subtitle under the title, and the
// install control is an icon immediately beside the theme toggle with
// its full name in the accessible label and tooltip.
if (index.includes("Thailand Eating Under ฿5,000, plus your own recommendations")) {
  fail("header subtitle still present");
}
const headerHtml = index.slice(index.indexOf('<header class="app-head">'), index.indexOf("</header>"));
if (!headerHtml.includes('class="app-head-actions"') ||
    headerHtml.indexOf('id="installBtn"') < 0 ||
    headerHtml.indexOf('id="installBtn"') > headerHtml.indexOf('id="themeBtn"')) {
  fail("install icon is not beside the theme toggle in the header");
}
if (!headerHtml.includes('aria-label="Save to home screen" title="Save to home screen"') ||
    !index.includes('installBtn.setAttribute("aria-label",label)') ||
    !index.includes("installBtn.title=label")) {
  fail("install icon accessible label/tooltip missing or not updated");
}
if ((index.match(/id="installBtn"/g) || []).length !== 1) fail("install button duplicated or missing");
if (!headerHtml.includes('id="helpBtn"') ||
    headerHtml.indexOf('id="helpBtn"') < headerHtml.indexOf('id="installBtn"') ||
    headerHtml.indexOf('id="helpBtn"') > headerHtml.indexOf('id="themeBtn"')) {
  fail("help button is not in the header install/theme row");
}
if ((index.match(/id="helpBtn"/g) || []).length !== 1) fail("help button duplicated or missing");
if (!existsSync("scripts/test-duplicates.mjs")) fail("scripts/test-duplicates.mjs missing");
else {
  const t = spawnSync("node", ["scripts/test-duplicates.mjs"], { encoding: "utf8" });
  process.stdout.write(t.stdout || "");
  if (t.status !== 0) fail(`duplicate/theme tests failed: ${(t.stderr || "").trim()}`);
}
// 30 Dec 2026: spend accepts any baht (412 was invalid at step 10),
// progress Save now/Cancel visible, view persists across refresh.
if (!index.includes('id="placePrice" type="number" min="0" max="100000" step="1"')) fail("spend input does not accept any baht amount");
if (index.includes('id="placePrice"') && /placePrice[^>]*step="(?!1")/.test(index)) fail("spend input step is not 1");
for (const needle of ['id="enrichPartialBtn">Save now<', 'id="enrichCancelBtn">Cancel<',
  "position:sticky;bottom:-14px", "panel.scrollIntoView", "Slower stages",
  "thailandEating.view.v1", "saveViewState()", "restoreViewState();"]) {
  if (!index.includes(needle)) fail(`index.html missing spend/progress/view fix: ${needle}`);
}
if (index.indexOf('id="enrichPartialBtn"') > index.indexOf('id="enrichStages"')) fail("progress Save now/Cancel are below the stage list");
// 30 Dec 2026: Ginza Sushi Ichi BKK search recall. Photon dropped exact
// searches for a real OSM node, and Google gasearch links were unreadable.
for (const needle of ["placeSearchVariants", "nominatim.openstreetmap.org/search",
  "overpass-api.de/api/interpreter", "Toritaro Bangkok", "953 Community Mall",
  "Tonkotsu Kazan Ramen", "Chamchuri Square", "placeSearchProgress",
  "Cancel search", "Create card for", "branches found. Pick the branch",
  "Close matches, check carefully", "await delay(1100)",
  "Ginza Sushi Ichi", "4503888089", "gasearch|search",
  "Search could not reach"]) {
  if (!index.includes(needle)) fail(`index.html missing search recall fix: ${needle}`);
}
if (!existsSync("scripts/test-search.mjs")) fail("scripts/test-search.mjs missing");
else {
  const t = spawnSync("node", ["scripts/test-search.mjs"], { encoding: "utf8" });
  process.stdout.write(t.stdout || "");
  if (t.status !== 0) fail(`search tests failed: ${(t.stderr || "").trim()}`);
}
for (const needle of ['mainSearch.value=""', "usePlaceImport(query)",
  "knownChainFor(row.userRec)", "generic name inference"]) {
  if (!index.includes(needle)) fail(`index.html missing Ginza card fix: ${needle}`);
}
if (!existsSync("scripts/test-enrichment.mjs")) fail("scripts/test-enrichment.mjs missing");
else {
  const t = spawnSync("node", ["scripts/test-enrichment.mjs"], { encoding: "utf8" });
  process.stdout.write(t.stdout || "");
  if (t.status !== 0) fail(`enrichment tests failed: ${(t.stderr || "").trim()}`);
}
// 30 Dec 2026: Foursquare Open Source Places Thailand index.
for (const needle of ["loadFsqShard", "fsqSearchResults", "Foursquare Thailand place index",
  "places/NOTICE.txt", "2027-01-01-human-48"]) {
  if (!index.includes(needle)) fail(`index.html missing Foursquare index feature: ${needle}`);
}
for (const file of ["places/NOTICE.txt", "places/o.json", "places/t.json", "places/s.json",
  "scripts/build-fsq-index.py"]) {
  if (!existsSync(file)) fail(`${file} missing`);
}
if (existsSync("places/NOTICE.txt") &&
    !readFileSync("places/NOTICE.txt", "utf8").includes("Apache License, Version 2.0")) {
  fail("places/NOTICE.txt missing Apache licence notice");
}
if (existsSync("sw.js")) {
  const sw = readFileSync("sw.js", "utf8");
  if (!sw.includes("places")) fail("sw.js does not cache place index shards");
  if (!sw.includes("ignoreSearch: placeShard"))
    fail("sw.js shard cache does not ignore the release query");
}
// 30 Dec 2026: Share on every card. Guide cards share a #place=
// deep link that opens the exact card expanded with filters reset;
// My places and Shared recommendations keep the RTE1 link and code;
// over-cap My places stay private with Share blocked.
if (!existsSync("scripts/test-share.mjs")) fail("scripts/test-share.mjs missing");
else {
  const t = spawnSync("node", ["scripts/test-share.mjs"], { encoding: "utf8" });
  process.stdout.write(t.stdout || "");
  if (t.status !== 0) fail(`share tests failed: ${(t.stderr || "").trim()}`);
}
// 30 Dec 2026: Saved places persist in localStorage for guide, My
// and Shared cards, old tab snapshot migrates, typed spend exact.
if (!existsSync("scripts/test-saved-places.mjs")) fail("scripts/test-saved-places.mjs missing");
else {
  const t = spawnSync("node", ["scripts/test-saved-places.mjs"], { encoding: "utf8" });
  process.stdout.write(t.stdout || "");
  if (t.status !== 0) fail(`saved places tests failed: ${(t.stderr || "").trim()}`);
}
// 30 Dec 2026: controls grid clean-up at 412px. Search/sort, city/Near/
// Open, price/Filters and Map/Add share fixed grid columns and 44px
// heights, labels are short, and the stamp reads Updated with the date.
for (const needle of [
  ".toolbar{display:grid;grid-template-columns:minmax(0,1fr) 132px",
  ".city-row{display:grid;grid-template-columns:minmax(0,1.45fr) repeat(2,minmax(0,1fr))",
  ".price-row{display:grid;grid-template-columns:minmax(0,1fr) 112px",
  ".actions-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))",
  'placeholder="Sorn, boat noodles"', ">Cheapest</option>",
  'class="updated-stamp">Updated 1 Jan 2027</p>',
  'filterBtn.setAttribute("aria-label"'
]) {
  if (!index.includes(needle)) fail(`controls grid clean-up missing: ${needle}`);
}
// 31 Dec 2026: short usability feedback by prefilled email.
for (const needle of [
  'id="feedbackBtn">Feedback</button>', 'id="feedbackModal"',
  "How easy was it?", "What were you trying to do?", "What got in the way and/or what needs improving?",
  "Reply email", 'id="feedbackName"', "Your name and reply email are included only if you type them", "Open email to send", "Copy feedback instead",
  "mailto:admin@theslowtravelplanner.com?subject=",
  "nothing is sent until you press send",
  ".actions-row{grid-template-columns:minmax(0,.95fr) minmax(0,1.2fr) minmax(0,.85fr)}",
  ".app-head h1{font-family:Fraunces,Georgia,serif;font-size:23px;line-height:1.05;margin:0;overflow-wrap:normal;word-break:normal;hyphens:none}",
  'document.getElementById("feedbackForm").addEventListener("input",clearFeedbackError)',
  'document.getElementById("feedbackForm").addEventListener("change",clearFeedbackError)',
  "2027-01-01-human-48"
]) {
  if (!index.includes(needle)) fail(`feedback form missing: ${needle}`);
}
if (index.includes("Daily check") || index.includes("daily-stamp")) {
  fail("old Daily check stamp still present");
}

// 1 Jan 2027: compact search panel shrinks on scroll, Edit expands.
for (const needle of [
  'id="compactBar"', 'id="compactSummary"', 'id="compactEdit"',
  ">Edit search</button>", ".controls.compact>*:not(.compact-bar){display:none!important}",
  "Compact search panel on scroll", "expandedAtY+80", "y>100", "y<60", "scheduleRecheck", "scrollend", "blurControls", "countShort", "overflow-anchor:none", "lockUntil", "dismissKeyboard", ':root[data-theme="light"] body',
  'edit.setAttribute("aria-expanded"'
]) {
  if (!index.includes(needle)) fail(`compact search panel missing: ${needle}`);
}

// 1 Jan 2027: human guide design layer, one accent, fewer pills.
for (const needle of ["Human guide layer","--accent:#4c7320","--accent:#b5dc86","--accent-ink:#243014","color:var(--accent-ink)","Good places, honest prices",".chip{border-radius:6px",".card h3{font-family:Fraunces","background-size:22px 22px"]) {
  if (!index.includes(needle)) fail(`human guide layer missing: ${needle}`);
}

// 1 Jan 2027: browser fail fixes, search from shrunk, chips peek,
// placeholder, tagline width, dark photo dim, summary truncation.
for (const needle of ["Browser fail fixes","expandedFromCompact","scrollToResults",".chips{margin-right:-10px","mask-image:none",".app-tagline{grid-column:2/-1","max-width:none",".search::placeholder{font-size:14px","brightness(.7)",".compact-summary{white-space:normal","q.length>28"]) {
  if (!index.includes(needle)) fail(`browser fail fix missing: ${needle}`);
}

// 1 Jan 2027: map pin return keeps same zoom and location.
for (const needle of ['id="mapReturnBtn"', ">Back to map</button>",
  "mapReturnSignature", "mapStateSignature", "same live map instance",
  "Back to map returns here at the same zoom",
  'document.getElementById("mapReturnBtn").addEventListener("click",openMap)']) {
  if (!index.includes(needle)) fail(`map pin return missing: ${needle}`);
}
// 1 Jan 2027: alert symbol pop and compact price headline.
for (const needle of ['id="alertModal"', 'class="alert-btn"', "data-alert", "openAlert", "closeAlert", "shortPrice", "price-btn", "priceLine", "Extra information for", "Alert pop and compact price"]) {
  if (!index.includes(needle)) fail(`alert pop / compact price missing: ${needle}`);
}
if (index.includes('pill warn">Note')) fail("old Note label still present");
// 1 Jan 2027: warning icon has no box, red exclamation mark.
for (const needle of [".alert-btn{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;min-height:44px;margin:-6px;padding:0;border:0;border-radius:50%;background:transparent", ".alert-btn .alert-mark{stroke:#d92d20}", ".alert-btn .alert-dot{fill:#d92d20}", 'class="alert-mark"', 'class="alert-dot"']) {
  if (!index.includes(needle)) fail(`warning icon missing: ${needle}`);
}
if (index.includes(".alert-btn{display:inline-flex;align-items:center;justify-content:center;width:32px")) fail("old boxed warning icon still present");
if (/function closeMap\(jumpId\)\{[^}]*mapHandle\.destroy/.test(index)) {
  fail("closeMap destroys the map before a pin jump can return to it");
}
// 1 Jan 2027: standard card meta rows on every restaurant.
for (const needle of ["Standard card meta", 'class="meta-tags"', 'class="meta-facts"', 'class="meta-rating"', 'class="meta-meal"', 'class="meta-hours"', 'class="meta-alert-slot"', "Rating not found", "Meal not found", "Days not found", "Hours unknown", ".meta-facts{display:grid;grid-template-columns:minmax(0,1fr) auto 32px"]) {
  if (!index.includes(needle)) fail(`standard card meta missing: ${needle}`);
}
// 1 Jan 2027: card meta text uses one weight on every restaurant.
for (const needle of ["Card meta weight", ".card .cuisine,.card .dist,.card .meta-line,.card .meta-line .pill,.card .meta-line .gscore,.card .meta-line .gscore .star,.card .meta-line .gscore-reviews,.card .meta-meal,.card .meta-missing,.card .meta-hours{font-weight:600}", 'class="gscore-reviews"']) {
  if (!index.includes(needle)) fail(`card meta weight missing: ${needle}`);
}
if (index.includes('style="font-weight:400;color:var(--muted)"')) fail("rating review count still uses lighter inline weight");
// 1 Jan 2027: card meta colour and price typography, one style.
// Lunch was ink beside muted rating and days, tags mixed colours,
// and the tappable price button reset to light sans via font:inherit
// while plain prices stayed bold serif.
for (const needle of ["Card meta and price style", ".card .meta-line,.card .meta-line .pill,.card .meta-line .gscore,.card .meta-line .gscore .star,.card .meta-line .gscore span,.card .meta-line .gscore-reviews,.card .meta-meal,.card .meta-missing,.card .meta-hours{color:var(--muted)!important;font-size:12.5px;font-weight:600;line-height:1.35}", ".card .price,.card button.price.price-btn{font-family:Fraunces,Georgia,serif;font-size:18px;font-weight:700;color:var(--ink);line-height:1.15;letter-spacing:0}", ".card .price-btn .price-more{font-family:Fraunces,Georgia,serif;font-size:18px;font-weight:700;color:var(--ink)}"]) {
  if (!index.includes(needle)) fail(`card meta and price style missing: ${needle}`);
}
// 1 Jan 2027: missing-data source-link check, permanent rule.
// A missing rating, meal, days, hours or coordinates field must have
// a checked entry in docs/missing-data-checks.md, or the gate fails.
// Future places cannot be added with silent gaps.
{
  const register = existsSync("docs/missing-data-checks.md")
    ? readFileSync("docs/missing-data-checks.md", "utf8") : "";
  if (!register.includes("go to the card source link")) {
    fail("missing-data source-link rule missing from docs/missing-data-checks.md");
  }
  const agents = existsSync("AGENTS.md") ? readFileSync("AGENTS.md", "utf8") : "";
  if (!agents.includes("Missing-data source-link check")) {
    fail("missing-data source-link rule missing from AGENTS.md");
  }
  const readme = existsSync("README.md") ? readFileSync("README.md", "utf8") : "";
  if (!readme.includes("Missing data rule:")) {
    fail("missing-data source-link rule missing from README.md");
  }
  const grab = (start, end) => {
    const a = index.indexOf(start), b = index.indexOf(end, a);
    return a > -1 && b > a ? index.slice(a, b + end.length) : "";
  };
  try {
    const code = grab("var DATA = [", "\n];") + "\n" +
      grab("var EXTRA = {", "\n};") + "\n" +
      grab("var GEO = {", "\n};") + "\n;({DATA,EXTRA,GEO})";
    const { DATA, EXTRA, GEO } = vm.runInNewContext(code);
    for (const r of DATA) {
      const name = r[0], ex = EXTRA[name] || [], g = GEO[name] || [];
      const missing = [];
      if (!ex[1]) missing.push("rating");
      if (!r[3]) missing.push("meal");
      if (!String(r[8] || "").trim() || String(r[8]).toLowerCase() === "not found") missing.push("days");
      if (!g[2]) missing.push("hours");
      if (!g[0] || !g[1]) missing.push("coordinates");
      for (const field of missing) {
        const line = register.split("\n").find((l) =>
          l.startsWith("- " + name + " |") && l.includes(field));
        if (!line || !/20\d\d-\d\d-\d\d/.test(line) || !line.includes("http")) {
          fail(`missing ${field} for ${name} has no checked register entry in docs/missing-data-checks.md`);
        }
      }
    }
  } catch (e) {
    fail(`missing-data audit could not parse DATA/EXTRA/GEO: ${e.message}`);
  }
}


// 1 Jan 2027: weekly thorough update and Formerly listed archive.
// A place that drops off its current list but stays open and
// materially the same moves to Formerly listed, out of All places
// and city counts. Closed or significantly changed places are
// removed from DATA and kept only in CLOSED_ARCHIVE. The gate
// fails a malformed status entry, a closed card still in DATA, or
// a closed archive entry still shown as a card.
{
  const weekly = existsSync("docs/weekly-update-and-formerly-listed.md")
    ? readFileSync("docs/weekly-update-and-formerly-listed.md", "utf8") : "";
  for (const needle of ["Monday about 11:00am Bangkok", "all 12 cities",
    "Every current place", "Every formerly listed place",
    "Formerly listed rule", "Closed or significantly changed rule",
    "Partial coverage is never reported as"]) {
    if (!weekly.includes(needle)) fail(`weekly update procedure missing: ${needle}`);
  }
  const agentsW = existsSync("AGENTS.md") ? readFileSync("AGENTS.md", "utf8") : "";
  if (!agentsW.includes("Weekly thorough update and Formerly listed")) {
    fail("weekly/Formerly listed rule missing from AGENTS.md");
  }
  const readmeW = existsSync("README.md") ? readFileSync("README.md", "utf8") : "";
  if (!readmeW.includes("checked thoroughly once a week") ||
      !readmeW.includes("Formerly listed filter")) {
    fail("weekly/Formerly listed rule missing from README.md");
  }
  for (const needle of ["Formerly listed", '["former","Formerly listed"]',
    "var LIST_STATUS", "var CLOSED_ARCHIVE", "r.listStatus",
    'formerOnly && (r.userRec || r.listStatus!=="former")',
    'r.listStatus!=="former" && (selectedCity==="all"',
    "No formerly listed places yet", "pill former",
    "checked thoroughly once a week"]) {
    if (!index.includes(needle)) fail(`Formerly listed feature missing: ${needle}`);
  }
  const grabW = (start, end) => {
    const a = index.indexOf(start), b = index.indexOf(end, a);
    return a > -1 && b > a ? index.slice(a, b + end.length) : "";
  };
  try {
    const code = grabW("var DATA = [", "\n];") + "\n" +
      grabW("var LIST_STATUS = {", "\n};") + "\n" +
      grabW("var CLOSED_ARCHIVE = [", "\n];") +
      "\n;({DATA,LIST_STATUS,CLOSED_ARCHIVE})";
    const { DATA, LIST_STATUS, CLOSED_ARCHIVE } = vm.runInNewContext(code);
    const names = new Set(DATA.map((r) => r[0]));
    for (const [name, info] of Object.entries(LIST_STATUS)) {
      if (!names.has(name)) fail(`LIST_STATUS entry not in DATA: ${name}`);
      if (info.status === "closed") {
        fail(`closed place still in DATA, remove and archive it: ${name}`);
      } else if (info.status !== "former") {
        fail(`LIST_STATUS status must be former, got ${info.status} for ${name}`);
      } else {
        for (const field of ["formerGuide", "since", "checked", "reason", "source"]) {
          if (!String(info[field] || "").trim()) {
            fail(`former entry ${name} missing ${field}`);
          }
        }
        if (!/20\d\d-\d\d-\d\d/.test(info.checked || "")) {
          fail(`former entry ${name} checked is not a date`);
        }
        if (!String(info.source || "").startsWith("http")) {
          fail(`former entry ${name} source is not a link`);
        }
      }
    }
    for (const entry of CLOSED_ARCHIVE) {
      if (names.has(entry.name)) {
        fail(`closed archive place still shown as a card: ${entry.name}`);
      }
      for (const field of ["name", "city", "checked", "reason", "source"]) {
        if (!String(entry[field] || "").trim()) {
          fail(`closed archive entry missing ${field}: ${JSON.stringify(entry)}`);
        }
      }
      if (!/20\d\d-\d\d-\d\d/.test(entry.checked || "")) {
        fail(`closed archive entry checked is not a date: ${entry.name}`);
      }
    }
  } catch (e) {
    fail(`former/closed audit could not parse DATA/LIST_STATUS/CLOSED_ARCHIVE: ${e.message}`);
  }
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log("static page checks: index.html and legal.html parse, operator detail, legal link, focus ring, gold token and control labels present");
