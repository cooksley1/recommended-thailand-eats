# recommended-thailand-eats

## Mandatory pre-push gate (30 Dec 2026)

No push or publish without `node scripts/pre-push-gate.mjs` passing
on the exact changed-file list, from a full checkout at current
head. Supply the list as `GATE_CHANGED_FILES="index.html,legal.html,..."`.
Order: gate, push, confirm CI green on that commit where a workflow
exists, publish, confirm live matches the pushed commit, 412px
step-through for UI changes. If the gate cannot run, stop and
report the blocker. Never skip it quietly.

Operator: The Slow Travel Planner, ABN 83 769 682 696.
Contact and corrections: admin@theslowtravelplanner.com.
`legal.html` is the privacy and terms page. The gate guards the
operator lines, legal link, focus ring and gold contrast token.

## Missing-data source-link check (Glen, 1 Jan 2027)

Permanent rule for every current and future checked place, and every
daily update: when data such as a rating is not found, go to the card
source link and look. Extract the exact address, branch, phone and
coordinates, match later sources by address, phone or coordinates,
never name alone, then fill rating, meal, days, hours and coordinates
from lawful public sources. Verified values only, conflicts and
unverified scores labelled on the card, no bulk scraping, no hotel
score for its restaurant, no other-platform score passed off as
Google. Still missing after that check: record it in
`docs/missing-data-checks.md` with checked date, source link, address
found and result. The gate fails missing rating, meal, days, hours
or coordinates with no register entry. Daily runs re-attempt register
entries and unverified scores in rotation, oldest first. New places
get the check before adding. User-added places follow the same order
in enrichment, blanks only, estimates labelled, missing fields
listed, nothing invented.
