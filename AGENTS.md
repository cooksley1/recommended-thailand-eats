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
weekly update: when data such as a rating is not found, go to the card
source link and look. Extract the exact address, branch, phone and
coordinates, match later sources by address, phone or coordinates,
never name alone, then fill rating, meal, days, hours and coordinates
from lawful public sources. Verified values only, conflicts and
unverified scores labelled on the card, no bulk scraping, no hotel
score for its restaurant, no other-platform score passed off as
Google. Still missing after that check: record it in
`docs/missing-data-checks.md` with checked date, source link, address
found and result. The gate fails missing rating, meal, days, hours
or coordinates with no register entry. Weekly runs re-attempt register
entries and unverified scores in rotation, oldest first. New places
get the check before adding. User-added places follow the same order
in enrichment, blanks only, estimates labelled, missing fields
listed, nothing invented.

## Weekly thorough update and Formerly listed (Glen, 1 Jan 2027)

The update is weekly, not daily: one thorough run on Monday about
11:00am Bangkok time, reporting every run. Full procedure:
`docs/weekly-update-and-formerly-listed.md`. Each run checks the
current edition of every source family in all 12 cities, rechecks
every current and formerly listed place for price route, days,
hours, closure news and score, re-attempts every missing-data
register entry oldest first, and never reports partial coverage as
thorough.

A place that drops off its current guide list but stays open and
materially the same, still at or under the cap, and on no other
current list in the source mix, moves to the Formerly listed view:
a `LIST_STATUS` former entry with formerGuide, since, checked,
reason and source. It leaves All places and the city counts and is
labelled on the card. A place that closes permanently, changes
significantly in name, owner, concept, location or price route, or
rises over the cap with no qualifying route, is removed from `DATA`
and recorded in `CLOSED_ARCHIVE` and the closed register in the
weekly doc. Closed places are never shown as formerly listed. The
gate checks these shapes.
