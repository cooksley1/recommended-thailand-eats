# Recommended Thailand Eats

Thailand Eating Under ฿5,000.

159 restaurants across Thailand with lunch or dinner under 5,000 baht per person, food only, with a city selector, a stepped maximum price slider (฿500, ฿1,000, ฿2,000, ฿4,000, ฿4,000+) and an expandable Filters menu in the same row. Bangkok checked 28 December 2026, other cities 29 December 2026, daily check 30 December 2026.

- Bangkok 69, Chiang Mai 15, Phuket 14, Koh Samui 14, Pattaya 7, Krabi 6, Ayutthaya 6, Hua Hin 6, Khon Kaen 6, Korat 6, Udon Thani 5, Khao Lak 5
- Michelin starred, other guides and everyday places in every city, guide named on each card: Michelin Guide Thailand 2027, Asia's 50 Best, BK Magazine, Tatler, Koktail, La Liste, OAD, LINE MAN Wongnai Users' Choice, GrabThumbsUp, Time Out and local city guides
- Chiang Mai's only Michelin star and other over-cap places are left off and named in the page footer

Tapping a map pin opens that restaurant card with Details expanded. Each card has a faded background photo of the place where a plausible source was found (156 of 159, checked 30 Dec 2026), credit and removal route in Details, plain card where none was found or the photo fails to load. Each card shows cuisine, indicative price, Google score where found, opening hours where found, and links to Google Maps, Instagram and a menu with prices where found. Missing Instagram, menu, score or hours are marked not found, never invented. Filters are multi-select: guide types combine, Lunch and Dinner combine, and Open weekends, Open daily, Top picks and Saved places each narrow further. All places clears. Sort by price, name, guide type or Google score. Near me picks the nearest listed city and shows places within 500m, 1km, 2km or 5km. Open now uses Thailand time.

Prices are indicative, before drinks. ++ adds about 17.7% for service and VAT. Confirm prices, hours and booking before going, as menus and hours change.

Single static page: `index.html`, plus `manifest.webmanifest`, `sw.js` and Logo 3 noodle bowl icons for Save to home screen and offline use. No build step. The repo and URL keep the old Bangkok name so existing links keep working.

Users can add their own recommendation by searching OpenStreetMap through Photon, pasting a full Google Maps link, or adding manually. Picking a search match creates the full card straight away, fills every field OpenStreetMap has, and lists the exact optional fields still missing with an update prompt. Duplicate prevention checks the checked list, My places and Shared recommendations by normalised name and aliases, coordinates and distance, address, OpenStreetMap and Google Maps IDs, Instagram, phone and website. A definite match is not added again and the existing card is opened expanded. A possible match asks whether it is the same place or a different place such as another branch, and a different place can be entered. The header theme button cycles System, Light and Dark, defaults to the system setting, and persists on the device. Updates are version-checked against the live service worker, auto-reload when no dialog is open with UI state preserved, or show a persistent Reload banner. My places, Shared recommendations and theme are kept across updates. My places and Shared recommendations are stored only in that browser on that device. Sharing encodes one place and its optional comment in an #rte1= link or RTE1 code for someone else to import; old #rec= links and TE1 codes still import, and the prefix case does not matter. A typical spend over ฿5,000 can be kept privately in My places, but sharing is blocked and shared imports over the cap are not shown until the spend is edited to ฿5,000 or less. There is no account, backend, public feed or moderation queue. Google Places is not used because it needs a billed API key and its terms restrict storing most place content.

Operator: The Slow Travel Planner, ABN 83 769 682 696. Corrections and removal requests: admin@theslowtravelplanner.com. `legal.html` is the privacy and terms page, linked from the footer.

Before any push, run the mandatory gate on the exact changed list: `GATE_CHANGED_FILES="index.html,..." node scripts/pre-push-gate.mjs`. See AGENTS.md.
