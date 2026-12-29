# bangkok-eating-under-3500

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
