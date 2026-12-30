# UI/UX checklist evidence

Update in every UI-changing commit. The pre-push gate fails UI
commits without it.

## This change

- Date: 2026-12-30 OXBO Bangkok and cid-only Google links
- Commit scope: OXBO Bangkok, missed by open-data search as a random test on 30 Dec 2026, is a labelled checked seed at Millennium Hilton Bangkok with official Hilton address, hours and phone and estimated ฿2,500 spend from the ฿2,000+ Google price band Glen showed. His maps.google.com cid link now resolves to that card. Unknown cid-only links no longer fail as unreadable: the link is kept on the card, the user is told it contains only a place ID with no readable name or address, and search or manual entry continues with the cid preserved through create-from-search. No Google scraping or API key. Page and worker version oxbo-cid-12.
- Evidence: scripts/test-search.mjs OXBO seed, known cid, unknown cid and wiring guards, run inside the gate. Live 412px light and dark step-through owed by parent: search OXBO Bangkok, paste the cid link, paste an unknown cid link.
- Date: 2026-12-30 general restaurant search recall rebuild
- Commit scope: Add search now checks the checked list and checked branch seeds, then Photon, Nominatim and an Overpass branch sweep across name, brand and alternate-name tags. It tries split, joined and transliteration spellings, groups branches under a heading, separates exact and strong matches from close matches, merges duplicate branch records, shows staged search progress with elapsed seconds and Cancel, renders results as sources answer, and offers create-from-search when no exact open-data match exists. Toritaro Bangkok, absent from OpenStreetMap, is a labelled checked seed at 953 Community Mall and Tori Tori is close only. Tonkotsu Kazan shows Asoke, Siam Center and Chamchuri Square from the official shop list plus any mapped branch such as Surawong, without claiming the list is complete. Search runs only on Search or Enter, not per keystroke, because Nominatim forbids autocomplete and Overpass sweeps are one explicit search at a time. Bakery, pastry, coffee, cheese and confectionery shops are included because dessert and cafe branches are mapped that way. Google Maps and gasearch links keep name and coordinate parsing and centre the open-data search. No Google scraping or key. Privacy copy names Photon, Nominatim and Overpass. Page and worker version search-recall-11.
- Evidence: scripts/test-search.mjs covers Toritaro seed and close-match separation, Kazan branch grouping and dedupe, a broad Thai, Japanese and English chain, independent and mall sample, Overpass query shape, Ginza variants and gasearch parsing, run inside the gate. Live 412px light and dark step-through recorded by parent after push: search Toritaro Bangkok, Tonkotsu Kazan and a no-match name, check progress, Cancel, branch grouping and create-from-search.

- Date: 2026-12-30 spend step, progress actions, view persistence
- Commit scope: typical spend input step changed from 10 to 1 so any baht amount is valid, for example 412, with the hint saying any amount; enrichment progress now scrolls into view when it starts, explains slower stages and the roughly one minute total, and keeps short Save now and Cancel buttons sticky and visible above the stage list at 412px instead of long labels below it; current view (filters including My places, city, sort and max price) persists in localStorage and is restored after refresh, with update-reload UI state still taking precedence and hash links still able to open My places or import a share.
- Evidence: static guards in scripts/check-static.mjs for step 1, Save now/Cancel order and sticky actions, scroll into view, slower-stages wording and view save/restore, plus enrichment tests updated for the short labels, run inside the gate on exact changed files; live 412px light and dark step-through recorded by parent after push.

- Date: 2026-12-30 Ginza card correction and visibility
- Commit scope: known-place details now replace a generic estimated spend and stale address (live Ginza Sushi Ichi card showed est. ฿700 at the old Erawan pin instead of about ฿4,120 lunch at Gaysorn Centre), and saved known places are corrected on open without overwriting a typed price or comment. Creating a card clears the main search box and Open now/Near me toggles before jumping to My places, so a main search for BKK no longer hides the new Ginza Sushi Ichi card. A Google gasearch or Maps link pasted into the restaurant search box is read as a link through the same import path as the link field. Page and worker version ginza-card-9.
- Evidence: scripts/test-search.mjs stale-card correction, typed-price protection and wiring guards, run inside the gate. Live 412px light and dark step-through recorded by parent after push: add Ginza Sushi Ichi BKK, confirm Gaysorn card visible expanded, paste the gasearch link in the search box and in the link field.
- Date: 2026-12-30 search recall, Ginza Sushi Ichi BKK
- Commit scope: Add search no longer tries one spelling once. BKK is read as Bangkok, name variants are tried in order with a retry when Photon drops the connection, then Nominatim is the fallback, results are deduped by OpenStreetMap ID and ranked by name match and distance, empty results are not cached, and a connection failure says so instead of looking like a missing restaurant. Cause: Ginza Sushi Ichi exists as OSM node 4503888089 with only amenity and name:en at a stale Erawan-side pin, and Photon repeatedly closed exact searches with no response on 30 Dec 2026. Google gasearch and search place links now parse like Maps links, fill the form with known details and run the OpenStreetMap search. Known-place enrichment for Ginza Sushi Ichi Bangkok fills Edomae sushi omakase, lunch Botan ฿3,500++ at about ฿4,120 all in with dinner over the cap stated, official site, Instagram, phone, current Gaysorn Centre address and pin, Tue to Sun hours, official photo and reservations features, leaving only comment, menu link, Google score and review count optional. Privacy copy names Nominatim. Page and worker version search-recall-8.
- Evidence: scripts/test-search.mjs covers variants, Photon and Nominatim fixtures for node 4503888089, dedupe and ranking, full-card enrichment with exact missing fields, gasearch and Maps link parsing and short-link handling, run inside the gate static checks. Live 412px light and dark step-through recorded by parent after push: search Ginza Sushi Ichi BKK, pick the match, paste the gasearch link.

- Date: 2026-12-30 enrichment fallbacks and staged progress
- Commit scope: sparse OpenStreetMap nodes no longer produce near-empty cards. Tonkatsu Wako node 3860265986 has only amenity, a wrong Jeffer Steak brand tag, level and names, so Photon plus Overpass had almost nothing to copy. Enrichment now checks a 30 day device cache, same-name branches and the enclosing mall in OpenStreetMap (brand-level fields only, mall hours labelled and never used for Open now, mall website never passed off as the restaurant site), Wikidata official site/socials/phone/image with a distance guard, Wikimedia Commons nearby photo only when the file title matches, then labelled name-based cuisine, description, meal and typical spend estimates, with provenance on the card and exact missing optional fields still listed. Known-chain hint for Tonkatsu Wako uses its official Thailand Facebook page and ฿400 estimated spend. Sparse My places saved earlier refresh blanks-only on open, preserving user edits. Picking a match shows a visual staged progress panel explaining it may take up to about a minute, with progress bar, stage list, elapsed seconds, Save what we have now partial save, Cancel search saving nothing, and a 60 second timeout that saves the partial card. Reduced motion stops the spinner.
- Evidence: scripts/test-enrichment.mjs uses the real sparse Tonkatsu Wako tags and asserts cuisine, estimated spend, meal, website, description, venue, mall hours, no borrowed branch phone, exact missing fields, stage order, cache reuse and timeout partial result, run inside the gate static checks. Live 412px light and dark step-through recorded by parent after push.

- Date: 2026-12-30 card bottom row fix
- Commit scope: Save button markup fixed so its aria-label closes before the visible Save label; before this the browser swallowed the details section into the button, the Save button vanished and each card bottom showed one giant truncated description pill in light and dark, collapsed and expanded, guide and user cards. Card actions are now an even auto-fit grid, minimum 64px cells, centred labels, so Maps, Menu, Instagram, Details, Save and user Share, Edit, Remove or Share blocked align in full-width rows at 412px with no orphan wrap, overlap or sideways scroll.
- Evidence: static guards in scripts/check-static.mjs for the closed aria-label and action grid, gate on exact changed files, then live 412px light and dark step-through recorded by parent after push.

- Date: 2026-12-30 duplicate prevention, theme toggle, forced update, light photo contrast
- Commit scope: adding a place checks checked list, My places and Shared recommendations by normalised name and aliases, coordinates and distance, address, OpenStreetMap and Google Maps IDs, Instagram, phone and website; definite matches are blocked with an already-in message and the existing card opened expanded, possible matches ask same place or different place with different branches allowed, across search pick, Google Maps link, manual save and share import; visible header theme button cycles System, Light, Dark, defaults to system and persists; light card photo strengthened to 0.8 opacity with a 48 to 84 percent surface overlay and darker card muted text, dark photo 0.58 with 52 to 82 percent overlay, guide and user cards share the same layer; stale service worker first load fixed with live version check, immediate worker activation, network-first shell, safe auto-reload with UI state preserved or a persistent Reload banner, no localStorage data loss.
- Evidence: scripts/test-duplicates.mjs covers definite, uncertain, branch, alias, OSM, Shared, edit-self and declared-different cases plus worst-case photo contrast in both themes and page/worker version match, run inside the gate static checks; live 412px light and dark step-through recorded by parent after push.

- Date: 2026-12-30 share import, auto-created cards, photo and update fixes
- Commit scope: generated share links and codes unified as #rte1= and RTE1., old #rec= and TE1 imports still accepted, prefix case-insensitive with payload case preserved; picking a search match auto-creates the full My places card, enriches every available field from Photon, Overpass/OpenStreetMap tags and any matching checked-list card, and lists exact missing optional fields in the banner and card Details with Update optional details prompt; over-฿5,000 places stay private in My places with Share blocked and shared imports hidden until edited to ฿5,000 or less; native remove confirm replaced with in-app alertdialog; Save accessible label now says Saved places; faded card photos restored stronger with explicit stacking, lazy load and error fallback; service worker registers immediately with updateViaCache none, update check on load and tab return, navigation revalidates.
- Evidence: gate on exact changed files, local logic retest for RTE1/TE1 case variants, over-cap share/import block and remove dialog, then live Pages retest recorded by parent.

- Date: 2026-12-30 user recommendations, PWA and Logo 3 header
- Commit scope: compact header with Recommended Thailand Eats, Thailand Eating Under ฿5,000 subtitle and chosen Logo 3 noodle bowl; Add your place search through Photon/OpenStreetMap, Google Maps link paste and manual add; optional why-go comment, price, cuisine, meal, website, Instagram, photo and hours; My places and Shared recommendations filters; local storage only; share link and TE1 code import; edit and remove; Save to home screen with Android install prompt, iOS Safari instructions, manifest, Logo 3 icons and favicon, service worker offline shell and update reload banner.
- Evidence: gate, local 412px checks where available, then live Pages 412px light and dark step-through recorded by parent after push. Browser-only install prompt and true device width remain parent checks.

- Date: 2026-12-30 count grammar, slider labels, count wrap
- Commit scope: count line reads 1 place not 1 places; price tick labels shortened to ฿500, ฿1k, ฿2k, ฿4k, ฿4k+ in equal cells with a shorter Max price head and narrower Filters button so labels are not cramped at 412px; count line wraps in full instead of truncating with an ellipsis, stamp and map button wrap below when needed.
- Evidence: gate, then live Pages 412px light and dark step-through recorded by parent after push.

- Date: 2026-12-30 multi-select filters
- Commit scope: Filters pills toggle multiple selections, menu stays open, All places clears. Logic: guide types OR, Lunch/Dinner OR, Open weekends/Open daily/Top picks/Saved places each must also hold. Count line and Filters button name the combination.
- Evidence: gate, then live 412px light and dark combination step-through recorded by parent.

- Date: 2026-12-30 price slider and plain filter names
- Commit scope: stepped Max price per person slider 500, 1,000, 2,000, 4,000, 4,000+ (top stop keeps the 5,000 cap logic); Filters pill in the same row expands the filter pills and collapses on choice; names now All places, Michelin starred, Other guides, Casual local, Lunch, Dinner, Open weekends, Open daily, Top picks, Saved places. Filter logic and counts unchanged apart from the 3,500 stop becoming 4,000 as requested.
- Evidence: gate, then live Pages 412px light and dark slider, Filters expand/collapse and card step-through recorded by parent after push.

- Date: 2026-12-30 map pin opens card, faded background photo
- Commit scope: pin tap closes map, expands and jumps to the restaurant card (fallback list same); card background photo faded under a surface gradient, lazy loaded, removed on error, credit and removal route in Details; footer and legal privacy updated for photo hosts. No new control groups.
- Evidence: gate, then live Pages 412px light and dark pin/card step-through recorded by parent after push.

- Date: 2026-12-30 daily data update
- Commit scope: price corrections (Blue by Alain Ducasse, Liana, AKKEE, Haoma), New Year caveats, Sushi Masato dated Open Now closure, Peng Duck and Mun scores, Dao Rung official menu link, Daily check 30 Dec 2026 stamps, README date, this checklist. Legal and accessibility footer, focus ring and gold token re-synced from the GitHub copy into the space export so both surfaces match.
- Census regenerated: no new control groups; same controls as the 2026-12-30 legal change
- Checker counts before/after: counts {} after
- Evidence: space audit at 390px, zero overflow, logic pop-up opens at title with 30 Dec stamp, city switch Bangkok to Chiang Mai and back, Open now filter, corrected price cards checked. Live GitHub Pages step-through at about 412px after push, recorded in the rotation log.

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
