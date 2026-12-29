# UI/UX checklist evidence

Update in every UI-changing commit. The pre-push gate fails UI
commits without it.

## This change

- Date: 2026-12-30 legal and accessibility fixes
- Commit scope: gold contrast token, focus-visible outline, footer operator, contact, storage and legal link, new legal.html privacy and terms page, minimal gate and ui-ux checker installed (scripts/pre-push-gate.mjs, scripts/ui-ux-check.mjs, scripts/check-static.mjs, baseline, census), checklist, AGENTS.md, README legal note
- Census regenerated: yes, index.html exclusive-group, button, input/slider, select
- Checker counts before/after: none installed before, counts {} after
- Evidence: local 412px step-through of footer and legal page links, light and dark legal page by colour scheme, no sideways scroll. Live browser step-through at 412px owed by parent: this list has no login, so the signed-out live check is the remaining proof.

## Step-through, about 412px, light and dark

Every control group in the census, not only touched files.
Mark each pass, fail fixed, or unable to verify with interaction needed.

- [ ] Tabs and segmented controls: exactly one selected, check/bold/underline, aria-pressed/selected
- [ ] Presets, chips, toggles, checkboxes, switches
- [ ] Sliders and inputs: one editable home per setting, Edit jumps elsewhere
- [ ] Buttons: text never wraps, touch feedback under 100ms, focus ring visible
- [ ] Nothing scrolls sideways, tables stack
- [ ] Disclosures, sheets, menus: enter 200 to 300ms, exit faster, reduced motion fade
- [ ] Disabled controls state the reason, errors state the fix
- [ ] Empty states plain, destructive actions separated
- [ ] Copy: plain Australian English, zero em dashes, labels above fields

## Defects found and fixed this round

Light gold pill text was 3.81:1 on the background and 3.52:1 on gold-soft. Token darkened to #856211, now 4.96:1 and 4.58:1. No focus-visible rule existed. Added a 3px outline. No operator, contact or correction route was shown. Added footer lines and legal page. No gate script existed. Installed the minimal gate above, with static checks for inline script parsing, operator detail, legal link, focus ring, gold token and control labels.
