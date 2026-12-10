# Gift Aid for Fundraising for Twenty

An optional extension that adds UK Gift Aid to Fundraising for Twenty (`../nonprofit-fundraising`). Install Fundraising first; this app depends on its Gift and Person records.

## Status

Gift Aid is off the core v1 critical path ([PRODUCT_DIRECTION.md](../../../docs/product/PRODUCT_DIRECTION.md)); work resumes when there is demand.

| Works today | Not yet |
| --- | --- |
| Declarations per donor, with revoked, insufficient and superseded states, and a Gift Aid tab on Person | HMRC submission: present but disabled and set to a mock response |
| Eligibility on each gift, re-checked when gifts change, with a reason and a review view | An HMRC-compatible spreadsheet export |
| Draft and finalised claim batches; refunds blocked on finalised claims | Four-year claim window, small donations scheme, aggregation, donor-benefit rules |
| Declaration capture in core's New gift, staging and donation forms when `GIFT_AID_ENABLED` is on | A recovery path for refunds after a claim and overlapping finalisation |

## Documentation

- [SETUP.md](SETUP.md): installation, validation and deferred hardening.
- [docs/gift-aid-service-behaviour.md](docs/gift-aid-service-behaviour.md): eligibility, claim and freeze rules.
- [docs/hmrc-integration-shape.md](docs/hmrc-integration-shape.md), [docs/hmrc-charities-online-phase-1.md](docs/hmrc-charities-online-phase-1.md) and [docs/hmrc-charities-online-runbook.md](docs/hmrc-charities-online-runbook.md): HMRC Charities Online research and spike evidence for live submission.
- [CHANGELOG.md](CHANGELOG.md).

## Platform notes

The extension owns its own relationships to core's Gift and Person, places its fields in core's Gift details view and reacts to gift changes. It can't add a tab to core's Gift page. See the cross-app lessons in [TWENTY_APP_DEV_WORKFLOW.md §9](../../../docs/apps-migration/TWENTY_APP_DEV_WORKFLOW.md#9-cross-app-lessons-from-gift-aid).
