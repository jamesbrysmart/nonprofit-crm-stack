# Fundraising App Technical Docs

Technical guidance, designs and platform findings for the fundraising app. Product decisions and priorities are in [PRODUCT_DIRECTION.md](../product/PRODUCT_DIRECTION.md); this folder holds the detail behind them. (The folder name dates from the move to Twenty apps.)

## Working on the app

- [TWENTY_APP_DEV_WORKFLOW.md](TWENTY_APP_DEV_WORKFLOW.md): CLI workflow, remotes, build, plan and apply, and cross-app lessons from Gift Aid.
- [TWENTY_NATIVE_REFERENCE.md](TWENTY_NATIVE_REFERENCE.md): code-first reference to Twenty's native app surfaces and platform capabilities.
- [MIGRATION_WORKING_PATTERNS.md](MIGRATION_WORKING_PATTERNS.md): implementation patterns and pitfalls found while building the app.
- [API_PRESSURE.md](API_PRESSURE.md): API rate limits and fan-out constraints.
- [APP_HARDENING_BACKLOG.md](APP_HARDENING_BACKLOG.md): v1 priorities, technical hardening, triaged findings and open product decisions.

## Designs and rationale

- [ROLLUP_CONSOLIDATION_DESIGN.md](ROLLUP_CONSOLIDATION_DESIGN.md): the giving-totals engine, refund rule and currency handling.
- [ONLINE_DONATION_INTAKE_CONTRACT.md](ONLINE_DONATION_INTAKE_CONTRACT.md) and [ONLINE_DONATION_INTAKE_FIELD_MODEL.md](ONLINE_DONATION_INTAKE_FIELD_MODEL.md): the source-neutral intake contract and staging field model.
- [DONATION_FORMS_EMBEDDED_RUNTIME.md](DONATION_FORMS_EMBEDDED_RUNTIME.md) and [DONATION_FORM_DONOR_JOURNEY_CHECKLIST.md](DONATION_FORM_DONOR_JOURNEY_CHECKLIST.md): donation form runtime and donor journey checks.
- [APPEAL_SOURCE_MODEL.md](APPEAL_SOURCE_MODEL.md): appeal and appeal source attribution.
- [SOFT_CREDIT_MODEL.md](SOFT_CREDIT_MODEL.md): soft credit model.
- [OPPORTUNITY_FUNDING_PIPELINE_MODEL.md](OPPORTUNITY_FUNDING_PIPELINE_MODEL.md): use of Twenty's Opportunity for grants and other asks.

## Releasing and deploying

- [MARKETPLACE_READINESS.md](MARKETPLACE_READINESS.md): release requirements, open release decisions and publication gates.
- [APP_DEPLOYMENT_RUNBOOK.md](APP_DEPLOYMENT_RUNBOOK.md), [APP_DEPLOYMENT_CHECKLIST_TEMPLATE.md](APP_DEPLOYMENT_CHECKLIST_TEMPLATE.md) and [APP_DEPLOYMENT_LEDGER.md](APP_DEPLOYMENT_LEDGER.md): deploying the app into client workspaces, written before Marketplace distribution; check commands against the current workflow guide.
- [CLIENT_WORKSPACE_OPERATIONS_MODEL.md](CLIENT_WORKSPACE_OPERATIONS_MODEL.md): layers, change categories and recording for client workspaces.

## Design inputs and research

Not decisions; see [PRODUCT_DIRECTION.md](../product/PRODUCT_DIRECTION.md) for what is agreed.

- [WORKSPACE_OBJECT_DEFAULT_VIEWS.md](WORKSPACE_OBJECT_DEFAULT_VIEWS.md): default list views, input to the fundraising home work.
- [JUSTGIVING_INTEGRATION_SPIKE.md](JUSTGIVING_INTEGRATION_SPIKE.md): research for a possible provider extension.
- Gift Aid and HMRC research lives with the extension in [apps/fundraising/gift-aid/docs](../../apps/fundraising/gift-aid/docs).

## Maintenance

Keep this folder to current guidance, rationale and platform findings. Delete obsolete plans and worklogs rather than banner them; git history keeps them. Record product decisions in [PRODUCT_DIRECTION.md](../product/PRODUCT_DIRECTION.md), not here.
