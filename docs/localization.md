# Localization baseline

The authorized workspace context determines the locale. The shell supplies explicit UTC to next-intl for deterministic rendering, not an approved insurance business timezone. Navigation and A104-owned labels support English/Japanese; localized regions declare their language. Server dashboard counts use locale-sensitive number formatting.

Keep stable screen, product, action and permission identifiers unchanged. Localize displayed labels in the owning module; do not translate submitted values or use browser language to infer authorization. Existing tenant literal overrides retain their precedence. No new translation framework or dependency is introduced.

The demo backend currently returns English. Japanese rendering is covered with an authorized-context fixture, not a language-switch feature.

## Remaining acceptance

- Inventory A101–A105, product-specific fields, configurable labels, error and validation messages, receipts and accessibility text.
- Obtain approved Japanese insurance terminology, locale preference and business timezone rules.
- Verify date, currency, amount and numeric formats without changing wire values; test long labels, focus order, keyboard interaction, contrast and screen readers.
- Validate on agreed real devices (including iPad) and with business/accessibility reviewers. Automated tests do not establish WCAG conformance.
