# Business services integration — owner review

## Scope and source ownership

This is a scoped review branch, not a production publication. Current publisher: `pirotess8330/public-heartbreaker-site`, main at `393bfffcf8c795bed81757b6cba8c5426fa752d0`, repository root. The CNAME and `.nojekyll` bytes are unchanged. The separate `heartbreaker-site` source distribution was older (`2477e81`) and was not copied over this site. Do not replace this complete distribution with that older checkout.

Public Business Manager producer: owner-supplied release `v0.1.1`, source `3fc982b78f534e1e6f8fba30186069816a3c72fa`, catalog release `56081a46c7330bce`. The fifteen generated public files under `business-services/` are byte-identical to the clean producer build. The catalog SHA-256 is `6e666652141a4265b85626e468b38e0fa81bbffea11c3689a4e0e0693281d826`. `docs/business-services-release.json` records each file hash. No private producer source, dependencies, tests, credentials or administrative material is staged for publication.

Business Manager owns catalog/package functionality and authoritative prices. This website retains branding, recruitment, portfolios, events, inquiry/tour flows and customer acquisition. Future member login, accounts, orders, applicant storage, subscriptions, private documents and HQ integration are outside this release. No empty Member Login link is added.

## Changes prepared

- Complete generated catalog and package-builder subtree at `/business-services/` and `/business-services/build/`, including the public JSON snapshot, local assets and NOTICE.
- Business services entry in existing desktop/mobile Services navigation, with the existing navigation otherwise preserved.
- Homepage recruitment, hiring rate summary and both base-rent calculators link to catalog/builder. Existing application/private-tour actions remain primary and functional.
- Rate-bearing metadata, summaries, FAQs, form options, equipment/cap descriptions and static calculator examples are generated from the same staged catalog. Ordinary independent-business commission is explicitly distinguished from separately agreed produced-event terms. The policy reference no longer maintains a second price table.
- The calculator preserves inputs, labels, revenue/commission defaults and positive/negative/break-even states. Its builder link contains only catalog release and selected workspace ID; never revenue, commission inputs, personal data or trusted totals.
- Sitemap includes the two public HTML pages. No campaign dates/count/expiry behavior, inquiry script, venue booking, portfolios, contact details, branding assets or application URL is changed. No inquiry/email was sent by validation.

## Updating and retaining releases

Use the separate trusted producer checkout for Node24 `npm ci`, check, tests, build and e2e. Inspect its generated public subtree. Never hand-edit generated Business Manager files or import its private/admin source.

From this publisher checkout, stage a complete verified release with explicit source provenance:

```sh
node scripts/sync-business-services.mjs --from /trusted/release/dist/business-services --source-version 0.1.1 --source-revision 3fc982b78f534e1e6f8fba30186069816a3c72fa
node scripts/sync-business-services.mjs --check
node scripts/test-business-services.mjs
```

The renderer updates only marked rate-bearing regions; unrelated later campaign/page edits are preserved. Unknown schema, missing required rows, null required prices and unavailable workspace choices fail validation before replacing the staged release/pages. Invalid incoming data leaves the last verified subtree and recruitment content intact. Current generation without a complete update rejects unexpected artifact/release changes. Every future site publisher must retain this subtree and run the check against its final output; do not sync an old complete distribution over it. There is no new CI workflow, cron, polling, authenticated fetch or backend dependency.

First paint and no-JS prices come from the included snapshot. No optional live fetch is needed. If no valid snapshot exists, `--contact-only` generates contact-only summaries, omits numeric calculator results and keeps inquiry/private-tour links. It is an explicit fallback for a separate staging/recovery decision, not a reason to discard a valid last-known release.

## Review and publication gate

Review the scoped diff and actual mobile/desktop captures before production publication. Pushing the review branch does not publish the Pages main branch. The private review is development hosting only; its noindex/banner/media URL adjustments are never copied into this production artifact.

After owner approval, recheck main for concurrent changes and integrate only the scoped changes. Verify anonymous HTTPS200 at `/business-services/`, `/business-services/build/`, and `/business-services/data/catalog.json`, matching release/hash and proportional local artwork/fonts/scripts. Verify hiring, open-house campaign expiry, calculator cases, direct application/private-tour, no-JS catalog, shared estimates, print, homepage, portfolios, sitemap and custom domain. Preserve `.nojekyll`, CNAME and unrelated file bytes. Website deployment is not proof that future member/admin services are available.

Rollback the scoped integration commit and its matching generated recruitment content together. Retain the prior known-good release until verified. The source website project must deliberately retain the new subtree in subsequent exports; no changes were made to its older distribution or to Heartbreaker HQ.

## Actual local validation

Producer: check zero errors/warnings/hints; eight unit tests and twelve browser tests pass; clean two-page release build. Consumer: schema/null/unavailable-row, changed-price propagation, cents, escaping, last-verified retention, contact-only fallback and full15-file byte checks pass. Chromium at360/390/768/1440 verifies layouts, calculator states/selected IDs, tour preselection and prepared email draft with the mail action intercepted, navigation, expired campaign behavior, no-JS prices/contact/catalog and contact-only fallback. Screenshots/evidence are under `/workspace/artifacts/heartbreaker-integration/`. Publication and anonymous live target checks remain pending owner approval; current production is unchanged.
