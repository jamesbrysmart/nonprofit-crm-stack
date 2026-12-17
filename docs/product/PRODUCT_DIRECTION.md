# Fundraising for Twenty: product direction

Updated: 2026-12-10
Status: canonical product source. It separates **agreed decisions**, **current priorities** and **areas under discussion**. Detailed reasoning lives in the linked documents; this file records what has been decided.

## Product

Fundraising for Twenty is an open-source fundraising app for [Twenty](https://twenty.com), to be published on the Twenty Marketplace for small and mid-sized charities. It is internationally relevant, with UK requirements (such as Gift Aid) provided as extensions.

The product records fundraising income reliably: gifts, imports, online and recurring giving, attribution and totals. The next stage is helping organisations manage supporters and act on that income. Parity with Salesforce NPSP or other enterprise CRMs is not a goal.

## Principles (agreed)

1. **Product quality first.** The objective is a high-quality, compelling fundraising product. We favour native Twenty functionality, maintainability and avoiding unnecessary complexity, but simplicity must not come at the expense of product quality or meaningful functionality.
2. **Native where suitable.** Prefer Twenty, Stripe and browser capabilities when they are good enough, taking account of licensing (features limited to particular Twenty plans), availability (Cloud and self-hosted) and suitability for charities. Justify custom code by a real product, accessibility, security or maintainability benefit.
3. **One rule per fundraising decision.** When several intake routes (New gift, staging and batch processing, Stripe and donation forms, imports) make the same decision, they share one named rule. No generic processing framework: share the specific decision.
4. **Modular product.** Core holds common fundraising foundations; specialist capabilities are optional extensions; organisation-specific needs are custom apps and configuration (see Architecture).
5. **Evidence in proportion to risk.** Test where an outcome is uncertain or the risk is real; [TESTING.md](../TESTING.md) sets the guarantees.
6. **A competitor feature is not, by itself, a reason to build.** Weigh prevalence, integrated value, consistency of requirements, native alternatives, complexity, extensibility and release relevance.

## Architecture (agreed)

| Layer | Where | Role |
| --- | --- | --- |
| Twenty | Platform | People, Companies, Opportunities, tasks, email, workflows, dashboards, permissions. |
| Core | `apps/fundraising/nonprofit-fundraising` | Gifts, staging and imports, coding, currencies and refunds, appeals, sources and funds, recurring agreements, grants, donation forms, giving totals. |
| Extensions | `apps/fundraising/<name>`, starting with `gift-aid` | Optional specialist capabilities. They depend only on core, own their own records and relationships to core objects, and never depend on each other. |
| Organisation-specific | `apps/custom/<org>`; demos in `apps/demos/` | Client fields, layouts, workflows and integrations; demos prototype ideas for the product without becoming part of it. |

Platform limits that shape this (an extension can't add tabs to core's record pages or figures to core's rollups, and installing one without core fails) are recorded in [TWENTY_APP_DEV_WORKFLOW.md §9](../apps-migration/TWENTY_APP_DEV_WORKFLOW.md#9-cross-app-lessons-from-gift-aid).

## Agreed decisions

| Date | Decision | Detail |
| --- | --- | --- |
| 2026-11-19 | **Currency model.** A gift's amount stays in the donor's currency; a separate reporting amount with a status (same currency, from payment provider, entered manually, needs reporting value) feeds every total. One required `REPORTING_CURRENCY` setting is both the reporting and default currency. Gifts without a reporting value are recorded and counted, but excluded from money totals and listed in a worklist. No exchange-rate provider in v1. Commitments (agreements, grant awards) keep their own currency, and amounts in different currencies are never added together. | [Rollup design](../apps-migration/ROLLUP_CONSOLIDATION_DESIGN.md), [backlog §2.9](../apps-migration/APP_HARDENING_BACKLOG.md) |
| 2026-11-20 | **Gift Aid is an optional extension.** Core keeps declaration capture (off by default, `GIFT_AID_ENABLED`) and the refund guard; the extension owns declarations, eligibility and claims. Completed 2026-11-28. | [Gift Aid setup](../../apps/fundraising/gift-aid/SETUP.md) |
| 2026-11-28 | **Donation forms workstream closed.** Forms work from an app custom domain on Twenty 2.65.1 or later; Cloud validation is part of Marketplace readiness. | [Donation forms runtime §8c](../apps-migration/DONATION_FORMS_EMBEDDED_RUNTIME.md) |
| 2026-11-30 | **Gift Aid is off the core v1 critical path.** Completion (HMRC-compatible export, claim rules, live submission) waits for demand. | [Gift Aid setup](../../apps/fundraising/gift-aid/SETUP.md) |
| 2026-11-30 | **App SDK pins stay at 2.59.0** unless a specific compatibility need or meaningful benefit appears. Server and Cloud compatibility are validated separately. | [App workflow](../apps-migration/TWENTY_APP_DEV_WORKFLOW.md) |
| 2026-11-30 | **Imara doesn't constrain product work.** It isn't actively using the app; compatibility and migration will be handled if needed. | |
| 2026-12-01 | **Gift coding policy.** The gift's own coding, then its recurring agreement, then batch defaults; later sources fill blanks only when they agree with the chosen appeal. Fundraiser credit is derived on every route and never replaces credit entered by hand. | [Working guide](FUNDRAISING_WORKING_GUIDE.md#gift-coding-policy) |
| 2026-12-01 | **Processing safeguards and recurring payments.** Every processing route loads the same row fields and checks payment, agreement ownership and record combinations before writing. Each recurring Stripe payment is recorded as its own gift or staging row. | [Backlog §6.1](../apps-migration/APP_HARDENING_BACKLOG.md#61-v1-triage-agreed-2026-11-30) |
| 2026-12-02 | **Totals are net of refunds, before processing fees.** A fully refunded gift stays in history but leaves totals; a partial refund counts the gift at its net value. | [Rollup design §8](../apps-migration/ROLLUP_CONSOLIDATION_DESIGN.md) |
| 2026-12-02 | **One rollup engine** keeps Person, Company, Appeal and Appeal source totals current from every route, repaired by a nightly run. New gift doesn't show updated totals immediately. | [Rollup design §10](../apps-migration/ROLLUP_CONSOLIDATION_DESIGN.md) |
| 2026-12-17 | **Relationships in core.** One Relationship record links a person to another person or an organisation and shows natively on both pages: eight fields including Notes, starter options workspaces can extend, employment left to the Company field. A function names records ("Anna Smith – Parent of – Ben Smith"), so Name is read-only on screen, and a native unique rule blocks exact duplicates between people. Twenty can't make Person or Relationship mandatory natively, so they stay optional; no custom validation. Twenty's generated creation form is used as it is. Implemented, reviewed on an installed app and accepted as the baseline 2026-12-17. | [Product review](https://claude.ai/artifact/HVW6eTzP9wmbqJLyZGcwXP), Supporter management tab |
| 2026-12-17 | **Households in core.** Optional grouping; a person belongs to one at a time. Number of members, lifetime giving, gift count and last gift date are native formulas over current members' totals. Gifts keep an individual donor, and household membership is independent of relationships. Shared address, joint names, salutations and primary contact wait for acknowledgements. Implemented, reviewed on an installed app and accepted as the baseline 2026-12-17. | [Product review](https://claude.ai/artifact/HVW6eTzP9wmbqJLyZGcwXP), Supporter management tab |
| 2026-12-17 | **The app requires Twenty 2.72 or later**, for stored formula fields. SDK, client and UI packages are pinned to `2.72.0`, which is now the baseline. | [App workflow §3](../apps-migration/TWENTY_APP_DEV_WORKFLOW.md#3-upgrade-posture) |
| 2026-12-17 | **Refine relationships and households from practical use.** Before adding custom code, consider whether the behaviour would constrain organisations that want to work differently. | |
| 2026-12-17 | **Supporter profiles use facts, not labels.** Person gains supporter roles, deceased, and two formulas: regular donor (has an agreement with the status Active) and months since last gift. Organisation gains a type. No automatic lapsed or major donor label: organisations set their own thresholds in filters. Reviewed on an installed app and accepted 2026-12-17. | |
| 2026-12-17 | **Derived fields: native first.** Use a view or filter if enough, then a Twenty formula if it expresses the rule exactly, then the rollup engine or a function. Calculated fields are read-only on screen. Keeping the rollup engine is provisional, reviewed before Marketplace release; custom functionality is retired where native Twenty supersedes it. | [Formula review](../apps-migration/ROLLUP_CONSOLIDATION_DESIGN.md#11-formula-review-2026-12-17) |
| 2026-12-17 | **Marketing preferences are recorded, not enforced.** Person has Email, Phone, Post and SMS marketing: Allowed, Not allowed or blank (no preference recorded). Email marketing replaces the supporter email opt-out. A ticked opt-out on a donation form sets it to Not allowed when the gift is processed; an unticked one changes nothing. No shared confirmation date or source: Twenty's timeline is the history, within its limits. Policies and automation are left to workspace configuration. Reviewed on an installed app and accepted 2026-12-17. **Recording a preference does not update Twenty's campaign unsubscribe list.** | [Campaigns and preferences](#campaigns-and-marketing-preferences-roadmap) |

## Current priorities (agreed 2026-11-30)

| # | Priority | Status (2026-12-10) |
| --- | --- | --- |
| 1 | Financial-integrity findings | Done 2026-12-01 |
| 2 | Rollup consolidation | Done 2026-12-02 |
| 3 | Installation experience and optional sample data, with installed validation of the integrity and rollup work (including a real Stripe renewal) | Next |
| 4 | Fundraising home and native UI: dashboard, task views, sidebar folders | Not started |
| 5 | Marketplace technical readiness and release preparation | [Requirements and gates](../apps-migration/MARKETPLACE_READINESS.md) |

## Under discussion (not agreed)

The [product review](https://claude.ai/artifact/HVW6eTzP9wmbqJLyZGcwXP) (Claude Doc, December 2026) holds the capability inventory, the external comparison and proposed release priorities. Its proposals are not agreed scope.

- **A. Supporter management:** relationships, households, supporter profiles and marketing preferences are decided (above). Remaining: connecting preferences with Twenty Campaigns ([below](#campaigns-and-marketing-preferences-roadmap)).
- **B. Acknowledgements and stewardship:** acknowledgement status and rules; payment confirmation and thanking online donors without waiting for processing; automatic processing of confidently matched online gifts; receipts; period segments and financial-year figures (Twenty has no financial-year setting).
- **C. Recurring donor lifecycle:** Stripe status changes, failed payments, cancellations, refunds and disputes; Stripe's customer portal; agreements for organisations.
- **Open product decisions:** Opportunity payments in other currencies; whether refunds reopen recurring instalments ([backlog §6.1](../apps-migration/APP_HARDENING_BACKLOG.md#61-v1-triage-agreed-2026-11-30)).
- **Later candidates:** pledges and payment schedules, tribute gifts, multiple soft credits, campaign hierarchy, memberships and events as extensions.

Design inputs written before the current app, for these discussions: [households](../features/households.md), [gift receipts](../features/gift-receipts.md), [campaigns and appeals](../features/campaigns-appeals.md), [recurring donations](../features/recurring-donations.md), [donation reconciliation](../features/donation-reconciliation.md), [default views](../apps-migration/WORKSPACE_OBJECT_DEFAULT_VIEWS.md).

## Campaigns and marketing preferences (roadmap)

Direction: greater use of Twenty's native Campaigns, with our preferences complementing its unsubscribe list rather than competing with it. Review this alongside the wider communications functionality; no separate communications engine will be built. No integration is agreed. Findings from Twenty 2.72 source and documentation, 2026-12-17; no campaign was sent and no integration was tested.

| | Fundraising preference | Twenty's unsubscribe list |
| --- | --- | --- |
| Belongs to | A person | An email address |
| Holds | Allowed, Not allowed or blank, for four channels | Opt-outs only, for email: all campaigns or one topic, plus bounces and complaints |
| Effect | None by itself | Campaigns skip the address |

- **Today:** someone marked Not allowed still receives a campaign if they are on its list. Workspaces can filter on Email marketing when choosing list members, but a list isn't rechecked against the preference when it sends.
- **Form opt-outs arrive late.** A donation form opt-out reaches the person only when the gift is processed; until then it is only on the gift staging record. A campaign sent in between could still reach them. Decide in the Campaigns review whether an opt-out should be applied before processing.
- **Natural division:** the preference says what the supporter told the organisation; Twenty's list is the final check on sending.
- **Preference to Twenty is the simpler direction.** An app can add an opt-out, but needs the broad Workspace settings permission. A single Email marketing value maps to "all campaigns", not to a topic.
- **Twenty to preference is harder.** Opt-outs aren't readable as ordinary records and don't raise record events, so an app would have to check the list periodically.
- **Decide before building:**
  - Changing a preference to Allowed shouldn't silently remove an unsubscribe the supporter made themselves.
  - Bounces aren't a preference, and leaving one topic isn't a refusal of all email.
  - What happens when a person changes address, has several, or shares one with someone else.
- **Availability:** self-hosted workspaces need an Enterprise plan or the Resend email driver. Which Cloud plans include Campaigns is not confirmed. Preferences must keep working without Campaigns.
