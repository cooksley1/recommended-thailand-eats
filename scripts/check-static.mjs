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
if (failures.length) {
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log("static page checks: index.html and legal.html parse, operator detail, legal link, focus ring, gold token and control labels present");
