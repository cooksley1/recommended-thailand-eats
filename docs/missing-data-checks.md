# Missing-data source-link check

Permanent rule, Glen, 1 Jan 2027: when data such as a rating is not
found, go to the card source link and look. The source usually gives
the address, and the address makes other data such as ratings findable.

## Rule for every current and future checked place

1. Audit every card for missing rating or review count, meal, opening
   days, opening hours and coordinates before any data push and in
   every weekly update.
2. For each missing field, open the card source link first. Extract
   the exact address, branch, phone and coordinates where the source
   gives them. Match later sources by address, phone or coordinates,
   never by name alone. Branch and same-name listings are the main
   trap.
3. Use lawful public sources only: the venue or guide page, official
   socials, OpenStreetMap and other open data, and individual public
   listing pages or search snippets that label a Google score as
   Google. No bulk scraping of Google, Wongnai or any other listing
   service, and no copying a full ranked list.
4. Fill verified values only. A score from a secondary page that
   labels it Google, matched by address, may be shown with the
   unverified star and note. A hotel score is not its restaurant
   score. A Wongnai, TripAdvisor or aggregator score is not a Google
   score. Thin evidence, such as one review, stays unpublished.
5. Conflicts stay labelled on the card: days, hours, closing time,
   Saturday opening, monthly closures and branch differences go in
   the caveat or hours note, and Open now uses the narrower hours.
6. If a field is still missing after the source-link check, record it
   in the register below with the checked date, source link, address
   found and result. The gate fails a missing rating, meal, days,
   hours or coordinates field with no current register entry, so a
   future place cannot be added with silent gaps.
7. Weekly update: re-attempt register entries and unverified scores in
   rotation, oldest first, and update or remove the entry when the
   field is filled. New places get the same check before they are
   added, not after.
8. User-added places: enrichment follows the same order, source and
   address first, then lawful open sources, blanks only, estimates
   labelled, and the exact missing fields listed on the card. Nothing
   is invented to fill a slot.

## Register of checked gaps

Format: place | field | checked | source link | address found | result

- Palette at 137 Pillars House | Google rating and review count | 2027-01-01 | https://siampicks.com/cities/chiang-mai-fine-dining | 2 Soi 1, Nawatgate Road, Tambon Watgate, Muang Chiang Mai 50000 | No usable Google score for Palette itself. One place snippet gives 2.0 from 1 review without labelling it Google, too thin to publish. Hotel scores rejected. Rating stays not found.
- Baan Suan Lung Khai | coordinates | 2027-01-01 | https://thailandaddict.com/en/michelin-baan-suan-lung-khai | Koh Samui, exact pin not stated by a lawful source read | Coordinates stay not found, place stays out of Near me.
- KOH Thai Kitchen | coordinates | 2027-01-01 | https://www.fourseasons.com/kohsamui/dining/menus/koh-dinner/ | Four Seasons Resort Koh Samui, Ang Thong | Resort pin only, no exact restaurant pin from a lawful source read. Coordinates stay not found.
- Khao Lam Mae Khai Toon Klao | coordinates | 2027-01-01 | https://thailandaddict.com/en/michelin-khao-lam-mae-khai-toon-klao | 357 Sukhumvit Road, Saen Suk, Mueang Chon Buri, near Sukhumvit Soi 7, Nong Mon | Address found, exact lat/lng not stated by a lawful source read. Coordinates stay not found.

## 1 Jan 2027 audit result

159 cards audited. Before: rating missing 3, days missing 25, meal
missing 17, hours missing 0, coordinates missing 4, unverified
scores 76. After the source-link check: rating missing 1 (Palette,
registered above), days missing 0, meal missing 0, hours missing 0,
coordinates missing 3 (registered above). Dan Khao Man Gai filled at
4.6 from 1,504 and Pad Thai Bua Dang at 4.6 from 278, both
address-matched and labelled unverified. Laab Somphit corrected to
4.5 from 701, labelled unverified. Pad Thai Bua Dang coordinates
filled from the address and phone matched place record.
