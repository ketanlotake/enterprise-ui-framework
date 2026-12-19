## Change summary
<!-- What changed, why, work item, affected screen/product/tenant -->

## Architecture goals and change locality
<!-- See docs/architecture-charter.md. For doc-only changes mark source counts not applicable. -->
- Change type / expected file-touch target:
- Actual manually authored production files (new / modified / deleted; existing edits; platform edits):
- Test / documentation / generated files (separate counts):
- Simplest alternative / reason for any abstraction or target exception:
- Error/recovery, security, accessibility and performance impact (evidence or N/A with reason):
- Dead-code removal, compatibility and rollback impact:

## Architecture governance
- Review mode / reviewed base and head:
- Architecture audit run and result:
- UI-first semantic findings, customization alternative and unresolved evidence (or N/A with rationale):
- API dependency resilience: loading scope, slow/error/invalid response, retained input, recovery and affected UI (or N/A with rationale):
- Deferred backend/localization dependencies (not actionable findings in current phase):
- Applicable ADR(s), owner review and required follow-up:

## Ownership and compatibility
- [ ] Correct owner(s) requested; cross-team contracts reviewed by both sides when applicable.
- [ ] Tenant isolation and mandatory validation preserved.
- [ ] No unauthorized application/API/config version bump.
- [ ] No secrets, customer data or unapproved configuration included.

## Documentation
- [ ] Updated affected specifications, component/API/config references and project status, or explained why documentation is unaffected.
- [ ] Recorded material changes and architecture decisions with evidence and open items where applicable.
- [ ] Ran pnpm verify:docs.

## Verification
<!-- Record actual commands and results. Mark unrun checks explicitly. -->
- [ ] Version/layout checks, lint and typecheck
- [ ] Relevant unit, integration and E2E tests
- [ ] Build/CI passed
- [ ] Merge into main using Squash and merge only (one Conventional Commit per PR).

## Release / rollback
<!-- Feature flag, migration, rollout/backport or revert plan if relevant. -->
