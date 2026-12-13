# Documentation maintenance policy

Every task must leave the repository documentation consistent with its implementation. Keep one V1 baseline; Git commits identify revisions. Do not invent release versions, approved rules, screenshots or test results.

## Structure and writing rules

- Maintain one current reference per topic; link to it instead of duplicating long explanations. Separate design proposals, future scope, historical decisions and verification from current behavior.
- Technical guides must identify purpose, exact file paths, functions, concrete inputs/outputs and error behavior. Label schematic examples and screenshots accurately.
- Use consistent screen specifications for business fields/actions, developer guides for edit recipes and architecture references for boundaries.
- Replace obsolete instructions in place; do not append contradictory 'current' sections. Preserve decisions and evidence in Git history and ADRs.

## Definition of done
- Update the affected screen, component, product, tenant, API or architecture reference in the same PR. If documentation is genuinely unaffected, explain why in the PR.
- Record meaningful design decisions in an ADR: context, options, decision, rationale, consequences, status and superseding decision if applicable.
- Add a dated change-journal entry for material changes, covering scope, affected references, assumptions, remaining work and verification. Link PR/commit and test evidence when available. Do not manually predict the commit's own SHA.
- Update the project status when closing or discovering an open issue. Mark proposed, implemented, verified, blocked and approved separately.
- For each new screen, allocate a stable A-number, add the screen specification and index link. Include purpose, permissions, inputs/outputs, states, validations, tenant/product overrides, API interactions, error handling, tests and design assets or references. Do not claim a mockup is an actual screenshot.
- For each new configurable component, document stable ID, supported properties, default, scope resolution, protected behavior and example.
- When adding a product or tenant, record the files changed, inherited rules, explicit overrides and test matrix. Never include real customer information, credentials or secrets.
- Record actual verification results and exact CI run or commit; list tests not run. Documentation is not a substitute for automated tests.
- Review documentation together with code under the ownership rules. Keep documentation links relative inside the repository. Preserve historical evidence; correct obsolete guidance in current-state docs instead of rewriting shared Git history.

## Templates
- [Screen specification](screens/template.md)
- [Architecture decision](decisions/template.md)

Run `pnpm verify:docs` to check the required documentation files and local Markdown file links in the documentation hub and screen/decision indexes. This is a structural check only; reviewers remain responsible for factual accuracy and completeness.
