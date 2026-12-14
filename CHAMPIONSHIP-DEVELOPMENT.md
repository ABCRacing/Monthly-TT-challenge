# ABC-047 / ABC-048 — annual championship development preview

The preview does not publish official standings, amend the homepage, or change the existing collector. Open championship.html from this branch in a local static web server. The fictional January example and lead-change control work without a backend.

## Proposed integration contract

Publish one coherent JSON snapshot at data/championship-2027.json after a successful verified leaderboard publication or official month-end finalisation. The browser refreshes this file every 60 seconds without changing the collection schedule. Example (fictional):

```json
{"season":2027,"checkedAt":"2027-01-10T20:00:00Z","rounds":[{"month":1,"status":"provisional","results":[{"driverId":"opaque-public-id-a","name":"Demo Driver A","position":1}]}]}
```

- Use stable, non-secret public driver identifiers derived from the verified registration mapping, never display-name matching. Do not publish private registration data, credentials or contact details.
- Use ABC finishing position, not Steam world position. Apply approved eligibility and tied-lap policy before assigning ranks.
- Emit zero or one provisional round, and one final record per completed month. No closed-alpha or future rounds. A missed round has no result for that driver.
- Build the live round and retained final rounds from authoritative evidence in the same publisher transaction. A failed or empty/unverified collection must not erase valid prior observations or turn an outage into a final result. A verified legitimate correction requires an auditable amendment.
- Promote a round to final only when the existing month-end authority has successfully locked the official result. Keep final results separate from provisional observations; preserve them across Steam resets and new challenge selection.
- Keep stable IDs in the official archive or in an authoritative private mapping. Existing legacy archive files do not reliably include stable IDs. Do not retroactively infer them by name.
- Start with no points before the official 2027 opening; do not consume 2026 results.
- The browser preview keeps the last valid snapshot during temporary failures in the same open page. Durable publisher-side preservation is still required.

## Release gates

Owner approved the F1 Grand Prix finishing-position points on 14 December 2026: 25, 18, 15, 12, 10, 8, 6, 4, 2, 1 for ABC P1–P10; zero thereafter. No bonus points. Maximum counting score: 250; maximum raw score: 300. Owner approval is still required for pre-existing PB eligibility, annual tie-breaks, minimum competitor requirements, disqualifications and cancelled-round handling. Shared ranks remain a preview convention pending tie-break approval.

Before going live: connect and test the publisher, persist verified stable driver identities at finalisation, test January start/rollover and Steam reset/outage, test on actual desktop/mobile browsers, review approved scoring and tie logic, add navigation outside generated blocks and verify deployment. No production deployment has been made by this branch.

## Model checks performed during development

Empty season; January confirmed/projected separation; changing lead; stable identity following rename and equal-total shared rank; best-ten provisional replacement; closed-alpha rejection; duplicate-round rejection; duplicate-driver rejection; multiple-open-round rejection.
