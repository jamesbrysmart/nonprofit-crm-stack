# Rollup consolidation design

Status: agreed 2026-11-25 (decisions in §8), amended 2026-12-02 after the testing review and the v1 integrity work (W1–W4); implemented 2026-12-02 (all steps; outcome and limitations in §10). Covers the nonprofit-fundraising giving rollups on Person, Company, Appeal and Appeal source. The backend, field model and reporting-currency rules are unchanged; this is a structural refactor that also fixes the inconsistencies found below.

## 1. Recommendation

Replace the four rollup modules (about 2,500 lines) and their 16 event triggers with:

- **one rollup engine**, with a small definition for each rollup (target object, gift relation, fields and summary);
- **one gift loader** shared by all four rollups, so a gift change loads gifts once instead of four times;
- **four gift triggers** (created, updated, deleted, restored) that refresh all affected rollups, plus the existing four opportunity triggers for Company;
- **one nightly reconciliation** covering all four rollups.

The refactor fixes five inconsistencies in passing (§3). Expected size after: roughly 800 to 1,000 lines including definitions. Implementation is staged so each step can be verified on 2021 against a snapshot of current totals (§7).

## 2. Behaviour before the consolidation

| Rollup | Target | Gift relation | Other source | Fields written |
|---|---|---|---|---|
| Donor | Person | `donorId` | none | `lifetimeGiftAmount`, `largestGiftAmount` (reporting currency), `giftCount`, `firstGiftDate`, `lastGiftDate`, `lastGiftAmount` (gift's own currency) |
| Company | Company | `companyId` | Opportunities (`companyId`) | `lifetimeGiftAmount`, `lastGiftDate` (date only), `awardedOpportunityAmount` (reporting currency only), `awardedOpportunityCount`, `nextApplicationDeadline`, `nextFundingPeriodEnd` (nearest date on or after today) |
| Appeal | Appeal | `appealId` | none | `raisedAmount`, `giftCount`, `donorCount` (distinct people and companies), `lastGiftAt` |
| Appeal source | Appeal source | `appealSourceId` | none | Same as Appeal. The module is a copy of Appeal with renamed identifiers |

Each module has the same pipeline: collect target IDs, load targets, load gifts for those targets (25 IDs per query, 200 gifts per page), compute a summary, skip unchanged targets, and upsert changes through the REST batch endpoint (60 per request). Each also has a "recompute all" path that loads every gift plus every target with existing rollup values, so targets that lost all their gifts are reset.

Shared rules, implemented four times:

- Gifts count unless `giftType` is `GIFT_IN_KIND`.
- Money totals use only reporting values in the reporting currency (`sumReportingValues`). Without `REPORTING_CURRENCY`, money fields are left untouched.
- Equality checks compare amounts by rounded micros and currency code.

What triggers a recompute:

- **Gift updated, deleted or restored:** 12 batch-mode triggers, three per rollup.
- **Opportunity created, updated, deleted or restored:** four triggers, Company only.
- **Gift created:** no trigger. The app's own creation paths call the recompute functions directly:
  - batch processing (all four rollups);
  - New gift (all four);
  - post-install (Company);
  - Stripe recurring (Donor only).
- **Nightly:** Donor only (`reconcile-donor-rollups-nightly`, spread across an hour).
- **Manual:** four `recompute-*-rollups` functions, used for upgrades and backfills.

Unit tests: 39 across the four modules and reporting-currency rollups, all on the compute functions.

## 3. Inconsistencies found

| # | Finding | Effect | Fixed by the refactor |
|---|---|---|---|
| F1 | Stripe recurring gifts recompute only the Donor rollup | Company, Appeal and Appeal source totals miss recurring gifts until something else recomputes them; nothing does nightly | Yes, together with W1: the created trigger refreshes every affected rollup. A rollup can only count a gift that carries its link: renewals now inherit the agreement's fund, appeal and source through the shared gift coding policy (W1, `4e5dd148`, `d2921156`), which the testing review found missing |
| F2 | Appeal and Appeal source update triggers don't watch `giftType` | Changing a gift to or from gift-in-kind leaves appeal totals wrong | Yes: one watch list |
| F3 | Only Donor has a nightly reconciliation | Company `nextApplicationDeadline` and `nextFundingPeriodEnd` stay on past dates until an unrelated event; other drift is never repaired | Yes: one nightly job for all |
| F4 | "Recompute all" loads every gift, then loads them all again per target chunk | Doubles API calls on backfills and the nightly run | Yes: reuse the loaded gifts |
| F5 | Currency normalisation differs: Donor treats a missing currency as empty; the others substitute the default currency. Company normalises `lastGiftDate` to a date; Appeal keeps the full value | Small, but the same gift can be compared differently per rollup | Yes: one helper each; output formats stay per field |
| F6 | No gift `created` trigger (known: backlog §2.8) | Gifts created by API, workflow or import never update rollups except Donor overnight | Optional (decision D2) |
| F7 | Refunds are recorded on the gift (`refundedAmount`) but ignored by every rollup and not watched | Totals are gross of refunds | Yes, as its own step after the refactor (D1, step 3a) |

## 4. Proposed design

### Module layout (`src/rollups/`)

As built (2026-12-02):

- `rollup-gifts.ts`: the gift source. One selection serves every rollup (`id`, `giftDate`, `giftType`, `amount`, `reportingAmount`, `refundedAmount` and the four relations). It loads the gifts of a set of targets with `in` filters, or every linked gift for a full recompute, grouped by relation.
- `rollup-engine.ts`: the definition type and the shared pipeline: load targets, compute, skip unchanged targets, and upsert the rest through REST batch with returned-ID checks. A cleared amount is written as an empty amount, because Twenty ignores `null` for a currency field. Amounts with no stored currency are compared in the default currency (F5).
- `definitions/`: Appeal and Appeal source from one factory, Donor, and Company. Company is the only rollup that reads other records: its `loadExtra` hook loads opportunities, and the engine passes "today" to every compute. Company also provides `companyIdsOfOpportunityEvents` for its Opportunity triggers.
- `recompute-rollups.ts`: the orchestrator. `recomputeRollups(client, targets)` loads gifts once for every affected target. `recomputeAllRollups(client, rollups?)` loads every gift once and reuses them across rollups. A failing rollup doesn't stop the others; the run then fails, naming each one that failed.
- `gift-events.ts`: which targets a gift event affects (before and after values), and, for updates, which rollups read the changed fields.
- `gift-lifecycle/giving-totals.ts` (outside `rollups/`, also used by the fund summary): which gifts count toward totals, and at what value net of refunds (D1).

Functions: `refresh-rollups-on-gift-{created,updated,deleted,restored}`, the four `refresh-company-rollups-on-opportunity-*`, `reconcile-rollups-nightly` with `run-rollup-reconciliation`, and `recompute-rollups`.

Compute functions keep today's exact outputs (Appeal's `lastGiftAt` stays a full value, Company's `lastGiftDate` stays a date), except where §3 fixes are intended.

### Triggers

- Gift `updated`, `deleted`, `restored`, plus optionally `created` (D2): one function each, batch mode. The update trigger watches the union of fields: amount, reporting amount, date, type, and the four relations. It uses `updatedFields` to skip rollups the change can't affect; for example, a change only to `appealId` doesn't recompute Person.
- Opportunity triggers stay as they are, calling the orchestrator for Company.
- Result: 7 or 8 trigger functions instead of 16. Removing the old functions appears as deletions in `twenty app plan`; this is expected.

### Direct callers

Removed (D3). With the gift `created` trigger, every creation path, including Stripe recurring (F1), reaches the rollups the same way. Post-install seeding relies on the same triggers, and on the manual recompute if needed.

### Reconciliation

- **Nightly:** one job, `reconcile-rollups-nightly` with its runner `run-rollup-reconciliation`, recomputes all four rollups from a single all-gifts load (fixes F3 and F4). Company's opportunities are loaded too, so its next deadline and funding period end move on as dates pass. It keeps the existing spread scheduling (03:00, spread across an hour) and the identifiers of the donor job it replaces.
- **Manual:** one `recompute-rollups` function (`POST /rollups/recompute`) replaces the four manual functions (D4). With no body it recomputes every rollup across the workspace. `rollups` limits it to some of `donor`, `company`, `appeal` and `appealSource`, and `donorIds`, `companyIds`, `appealIds` or `appealSourceIds` limit it to those records. No tracked upgrade notes named the old functions. From a terminal: `twenty app exec -r <remote> --name recompute-rollups --payload '{"body":{}}'`.

## 5. API cost

Per gift change today: four gift loads (one per rollup), each chunked and paged, plus four target loads.

After: one gift load for the union of targets plus four target loads. In batch processing with 100 gifts across, say, 80 donors, 10 companies, 5 appeals and 5 sources, gift queries drop from at least 8 (with paging) to about 4.

The full nightly recompute drops from two passes over all gifts to one, and covers all four rollups instead of one.

## 6. Invariants the tests must hold

These are the assertions for the testing session's rollup integration test and the refactor's unit tests:

1. All gifts linked to a target count, except `GIFT_IN_KIND`.
2. Money totals include only reporting values in `REPORTING_CURRENCY`. Gifts without one are excluded from totals but still count in `giftCount` and dates. Without `REPORTING_CURRENCY`, money fields are not written.
3. **Donor:**
   - `giftCount`;
   - `firstGiftDate` and `lastGiftDate` from the earliest and latest gift;
   - `lastGiftAmount` in the last gift's own currency;
   - `largestGiftAmount` by reporting value.
4. **Company:**
   - lifetime total and date-only `lastGiftDate`;
   - awarded opportunities (non-zero `awardedAmount`) counted and, in the reporting currency only, summed;
   - next application deadline and funding end are the nearest dates on or after today.
5. **Appeal and Appeal source:**
   - `raisedAmount`, `giftCount`, `lastGiftAt`;
   - `donorCount` = distinct people plus distinct companies across counted gifts.
6. Unchanged targets are not written. A full recompute resets targets that have rollup values but no remaining gifts.
7. A gift moved between targets updates both the old and the new target.
8. Deleting a gift removes it from every rollup it counted in; restoring it adds it back.
9. After step 3a only: totals are net of refunds (§8 D1).

Post-refactor integration checks (from the testing session's pre-refactor baseline on app-dev v0.1.14, which reproduced F2 and F6): with the direct recompute calls removed, a batch-processed gift still updates every rollup through the created trigger alone; a reporting-value correction and a donor reassignment still propagate; changing a gift to gift in kind removes it from Appeal and Appeal source; a gift created directly through the API updates Company, Appeal and Appeal source without a later edit; deleting and restoring a gift updates every rollup.

## 7. Implementation plan

Each step is one commit, verified with unit tests, typecheck and build.

1. **Characterisation tests** for the current compute functions, filling gaps against §6. No behaviour change.
2. **Shared helpers, gift source and engine**, and port Appeal and Appeal source onto them.
3. **Port Donor and Company.**
3a. **Net of refunds (D1).** A separate commit that changes the meaning of the totals, verified with its own snapshot diff, in which every difference must trace to a refunded gift. The gift update trigger also watches `refundedAmount`.
4. **Orchestrator and direct callers** (fixes F1).
5. **Trigger consolidation,** with the `updatedFields` short-circuit (fixes F2), and the created trigger if D2 is agreed.
6. **Single nightly reconciliation and manual recompute** (fixes F3 and F4), and update the upgrade documentation.
7. **Remove the old modules and functions.**

Verification on 2021 after steps 3 and 6:
- snapshot every rollup field;
- run the new full recompute;
- diff the results.

Differences must be explained by F1 to F3 and nothing else. The snapshot and diff are a scratch script, not app code.

Step 3 result (2026-12-02, 2021 on Twenty v2.65.1, data `fundraising-local`):
- The old code's full recomputes, run first, left nothing to update.
- After deploying the new engine, its full recomputes scanned the same targets: 87 donors, 10 companies, 5 appeals and 0 appeal sources. They updated none, because every recomputed value equalled the stored one.
- The snapshot of every rollup field on 141 people, 26 companies and 5 appeals showed 0 differences.
- Appeal source has no data on 2021, so it is covered only by the unit tests. Its installed validation is recorded for the wider integration testing (APP_HARDENING_BACKLOG.md §6.1).

Step 3a result (2026-12-02, same environment). 2021 has 5 partially refunded gifts (reporting currency EUR). Comparing snapshots before and after deploying the change, the full recompute changed 5 records, and every one is linked to a refunded gift:
- 1 appeal: raised amount reduced by the €2,000 refund;
- 1 donor: lifetime total and last gift reduced by that refund;
- 3 donors: last gift amount net of a GBP refund. GBP gifts have no reporting value, so no totals changed.

No other field changed. Recording a further refund through `record-gift-refund` updated the donor's last gift amount through the gift update trigger alone within seconds. The trigger now watches `refundedAmount`.

Steps 4 and 5 result (2026-12-02, same environment). The two steps were deployed together, because step 4 alone would leave gift creation waiting for the nightly run. The user chose to run the wider integration testing afterwards rather than wait for the testing session.
- Plan: 4 gift triggers added, 12 deleted, the rest code updates; nothing destructive.
- A full recompute after deploying updated nothing, and the snapshot showed 0 differences.
- Live checks through the REST API, using one disposable gift and a new appeal source (2021's first), each confirmed by the expected change to the rollup fields:
  - gift created: donor, company, appeal and appeal source updated through the created trigger alone (F1, F6);
  - changed to gift in kind and back: appeal and appeal source updated too (F2);
  - moved between appeals with the source cleared, donor reassigned, partial refund, delete and restore: the old and new records updated each time;
  - an Opportunity award change updated its company through the orchestrator.
- A full recompute after the checks matched the trigger results exactly (0 differences).
- That run also found that writing `null` to a currency field leaves the old value in place. A donor left with no counted gifts kept their last and largest gift amounts. This predates the refactor, but step 3a makes it more likely: it applies whenever a donor's only gift is fully refunded. Fixed separately: the engine writes an empty amount to clear it. On 2021 that cleared the two test donors, and repeated full recomputes then updated nothing.

Not exercised live: the New gift, batch, Stripe and import routes. They now reach the rollups through the same created trigger, and are left to the wider integration testing.

Steps 6 and 7 result (2026-12-02, same environment), deployed together:
- Plan: `recompute-rollups` added and the four manual functions deleted. The nightly pair was updated in place, keeping its identifiers and 03:00 schedule.
- The nightly runner reconciled all four rollups (87 donors, 10 companies, 5 appeals, 0 sources) in about 1.1 seconds of function time, with one gift load. Nothing needed updating.
- `recompute-rollups` was run full, company only and targeted, and refused an unknown rollup by name.
- The snapshot showed 0 differences.
- Not exercised: the 03:00 cron enqueue itself. Its code is unchanged apart from the job name.

Step 7 removed the four old modules and their wrapper tests. The characterisation suite now runs against the engine directly. The currency tests and the Opportunity reassignment case moved to the definitions and event helpers.

## 8. Decisions (agreed 2026-11-25)

- **D1. Refunds:** decided 2026-11-30: totals are donations after refunds, before processing fees. Steps 2 and 3 kept the gross totals; step 3a applied the change. A gift stores one cumulative `refundedAmount` in its own currency and the latest `refundDate`, with no refunded value in the reporting currency. Rules confirmed 2026-12-02, in one shared module (`gift-lifecycle/giving-totals.ts`) used by the rollups and the fund summary:
  - net reporting value = reporting value × (1 − refunded ÷ amount), at the gift's own rate;
  - a refund reduces its original gift; rollups have no periods;
  - a fully refunded gift stays in the transaction history but is not counted (gift count, first and last dates, donor count, largest and last gift); a partially refunded gift counts at its net value;
  - proportional values are computed exactly (BigInt) and rounded once to whole micros, half away from zero;
  - `lastGiftAmount` is shown net of refunds;
  - Company `awardedOpportunityAmount` is unaffected.
- **D2. Gift created trigger:** add it. Gifts count the same way whether created by the app, native Twenty, the API, workflows or imports.
- **D3. One mechanism:** drop every direct recompute call, New gift included.
  - New gift shows no totals after saving.
  - Batch-mode triggers run straight away on the worker queue, one job per write, with no batching window.
  - Twenty throttles app trigger jobs (`APPLICATION_JOB_ENQUEUE_RATE_LIMITING_LIMIT`, 500 per minute per app per workspace) and drops jobs over the limit, so the nightly reconciliation is the repair path. Consolidation cuts rollup trigger jobs per gift update from up to four to one.
- **D4. Manual recompute:** one function with an optional `rollups` list.
- **Scope guard:** the engine stays a small, specific helper for these four rollups, not a general calculation framework. Changes to the meaning of any figure are listed explicitly (F1 to F3, F6), and everything else must match the snapshot.

## 9. Risks

- **Twenty batch trigger behaviour.** The union watch list fires the gift update trigger more often. The `updatedFields` short-circuit and the unchanged-target skip keep writes the same as today.
- **A bug in the shared engine affects all four rollups at once.** Mitigated by the characterisation tests, the snapshot diff and staged commits.
- **Time-dependent Company fields** change at midnight, not on events. Covered by the nightly job (F3); tests must fix "today".

## 10. Outcome and limitations (2026-12-02)

**Outcome.** One engine maintains the Person, Company, Appeal and Appeal source giving rollups:
- Every gift reaches them the same way, whichever route created or changed it. Before, only some routes recomputed them, and the routes didn't all recompute the same rollups.
- Fixes F1 to F7. The deliberate changes to figures: renewals and gifts created outside the app now count straight away; gift-in-kind changes now reach appeals and sources; totals are net of refunds; and Company deadlines move on nightly.
- 8 gift and Opportunity triggers instead of 16, one manual function instead of four, and one nightly job covering all four rollups instead of Donor only. A gift change loads gifts once instead of up to four times.
- About 1,550 lines including functions and the refund rule, against 3,640 before.
- Verification: the characterisation suite, mutation-checked at each step, and snapshot diffs on 2021 after steps 3, 3a, 4–5 and 6–7. Every difference traced to an intended change.

**Limitations.**
- **Timing:** New gift no longer shows updated totals immediately after saving; the trigger runs moments later (D3). Twenty can drop trigger jobs over its rate limit (500 per minute per app per workspace); the nightly run repairs them by the next morning.
- **Volume:** every rollup is recomputed from all of its gifts. Very large donors, appeals or workspaces mean more reads per change and a longer nightly run, within the 900-second function limit. 2021 is small, so the limit hasn't been tested at volume.
- **Not yet validated through their own routes:** New gift, batch, Stripe (one-off and recurring) and import gifts (backlog §6.1). Appeal source has one live check.
- **Currency:** totals count only gifts with a value in the reporting currency. Gifts in another currency without a reporting amount count toward gift counts and dates but not money totals, as before.
- **Refunds:** a refund is applied to its original gift; rollups have no periods. A full refund doesn't reopen a recurring instalment (separate decision).
- **Opportunity payments in other currencies** remain a separate decision; Company's awarded amount is unaffected by refunds.
- **Cross-app:** extension apps (for example Gift Aid) see core rollup fields but cannot add their own rollups to this engine.

## 11. Formula review (2026-12-17)

Checked on Twenty 2.72.0 with a plan of trial formulas and the same logic run over 2021's gifts. Decision: keep the engine for now and review before Marketplace release.

- **Formulas could replace:** Person lifetime, largest, count, first and last gift date; Company lifetime, last gift date and awarded count; Appeal and Appeal source totals. These need helper formulas on Gift for the refund and gift-in-kind rules.
- **They can't replace:**
  - last gift amount: `last()` uses creation time, not gift date, and would differ for 23 people on 2021, where the rollup is correct;
  - Company's next deadline and funding period end: stored formulas can't read `now`;
  - awarded amount: formulas can't read `REPORTING_CURRENCY`, which also means a converted total could mix currencies if that setting changed.
- **Why not now:** the engine would still be needed for the second group, so the same rules would exist twice.
- **Look again if** formulas gain ordering by a chosen field or access to app settings, or volume becomes a problem.

Two fixes came from the review: rollup fields are now read-only on screen, which also removes them from Twenty's creation forms, and `destroyed` triggers on Gift and Opportunity update totals after a permanent deletion.
