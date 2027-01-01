# Weekly thorough update and Formerly listed archive

Glen, 1 Jan 2027: change the update to weekly, make it thorough.
Rather than remove a restaurant that no longer appears on a current
list, keep it in a new list of places that are no longer on a list
but once were, unless it is closed or has changed significantly.

## Cadence

- One thorough run a week: Monday about 11:00am Bangkok time.
- No daily update. A closure or safety issue Glen reports between
  runs is handled when he reports it, not by a daily sweep.
- Every weekly run reports to Glen, even when nothing material
  changed: coverage checked, places added, places moved to Formerly
  listed, places removed as closed or significantly changed, price
  and hours changes, gaps still open, and any check or push failure.
  A run that could not finish says so plainly and names what was not
  checked. Partial coverage is never reported as thorough.

## Thorough weekly procedure

Work from current GitHub head. Keep a dated research note and a
rotation log for the run. Batch approvals: prepare locally first,
one push per round, state the expected approval count before writes.

1. Current lists, all 12 cities: check the current edition or
   current page of every source family the list uses. Michelin Guide
   Thailand starred, Bib Gourmand and Selected, Asia's 50 Best, BK
   Magazine, Tatler, Koktail, La Liste, OAD, LINE MAN Wongnai Users'
   Choice, GrabThumbsUp, Time Out, and the local city guides and
   Wongnai city lists for Bangkok, Chiang Mai, Phuket, Koh Samui,
   Krabi, Ayutthaya, Pattaya, Hua Hin, Khao Lak, Khon Kaen, Udon
   Thani and Korat. Lawful sources only: no bulk scraping, no copying
   a full ranked list, one sourced place at a time.
2. New places: add a new qualifying place only with lunch or dinner
   at or under 5,000 baht per person, food only, cheapest route as
   the card price, guide labelled exactly, and the missing-data
   source-link check in `docs/missing-data-checks.md` done before
   adding, not after.
3. Every current place: recheck price route against the cap, opening
   days and hours, closure or relocation news, and Google score and
   review count where a lawful labelled source gives them. Oldest
   checked first. Temporary closure gets a dated caveat and Open now
   exclusion while closed, not removal.
4. Every formerly listed place: recheck that it is still open,
   materially the same, and still at or under the cap. If it returns
   to a current list, remove its former entry and it rejoins All
   places and the city counts. If it closes or changes significantly,
   remove it under the closed rule below.
5. Missing data: audit every current and formerly listed card for
   missing rating, meal, days, hours, coordinates, cuisine, Maps,
   Instagram and priced menu. Open the card source link first for the
   exact address, then fill from lawful address-matched sources.
   Re-attempt every register entry and unverified score, oldest
   first. Update `docs/missing-data-checks.md`.
6. Counts and stamps: city totals count current places only. Update
   the Updated stamp, footer notes and README counts when they
   change. Formerly listed places never inflate All places, a city
   total, or the headline place count.
7. Gate, push, verify: run the mandatory pre-push gate on the exact
   changed-file list, one batched push, confirm the commit, confirm
   Pages serves the new version, then a 412px light and dark
   step-through of the changed surfaces, including the Formerly
   listed filter, before calling the run done.

## Formerly listed rule

Status lives in `LIST_STATUS` in `index.html`. No entry means
current. A former entry has this shape:

    "Name": {status:"former", formerGuide:"Michelin Bib Gourmand 2026",
      since:"2027 guide", checked:"2027-01-04",
      reason:"Not on the 2027 list. Still open at the same address,
        same concept and price route at the weekly check.",
      source:"https://example.com/current-list"}

Move a place to Formerly listed when all of these hold:

- It was on a current list this app uses, and the current edition or
  current page no longer lists it. Evidence is the current list
  itself, linked in the entry source field, not absence from a
  search result.
- It is still open, at the same address or a minor move within the
  same area, with the same name, owner or team, concept and cuisine.
- Its cheapest lunch or dinner route is still at or under 5,000 baht
  per person.
- No other current list in the source mix still lists it. A place
  that drops off Michelin but stays on Wongnai Users' Choice, OAD or
  a local list stays current, with the former guide noted on the
  card. Here Hai, Raya and VT Nam Nueng are current for this reason.

A formerly listed card keeps its price, hours, rating, photo, Maps,
menu, Instagram, Details and Save. It is labelled Formerly listed,
names the former guide and since when in Details and the extra
information pop, shows only under the Formerly listed filter across
all cities, and leaves All places, current guide filters and city
counts. A saved formerly listed place still shows in Saved places.
Its share link still opens the exact card, in the Formerly listed
view. Adding it again as a user place is blocked as a duplicate and
opens the existing card.

At 1 Jan 2027 no place qualifies as purely formerly listed, so the
filter correctly shows Formerly listed (0) with an empty-state
explanation. That is the archive ready for the first drop-off, not a
missing list.

## Closed or significantly changed rule

Remove a place from the public list, current and formerly listed
both, when evidence shows any of these:

- Permanently closed, or closed with no reopening date from a
  credible source.
- Changed significantly: new name, new owner or concept, a move to a
  different area or city, or a menu and price route that no longer
  resembles the listed place.
- Cheapest proper lunch or dinner route now over 5,000 baht per
  person with no qualifying route left. Over-cap exclusions stay
  named in the footer where they already are.

Removal means: delete the row from `DATA`, add an entry to
`CLOSED_ARCHIVE` in `index.html` and to the register below with
name, city, checked date, reason and source link, and update counts.
The closed archive is a record for the weekly check, so a closed
place is not re-added from a stale list. It is never shown as a card.
If the same place genuinely reopens or returns to a current list, it
is checked as a new place and the archive entry is annotated, not
silently revived.

## Closed archive register

Format: place | city | checked | reason | source link

- None recorded yet at 1 Jan 2027. Terroir is named as closed in the
  page footer over-cap note and was never a card on this list.
