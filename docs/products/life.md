# Life product — design specification

Status: implemented demo; options and rules are provisional, not approved insurance requirements.

## 1. Sources and data contract

Sources: [Life UI](../../workspace/screens/A101-information-registration/client/products/life.tsx), [Zod model](../../workspace/services/data-access/src/contracts/life-design.ts), [API contract](../../workspace/contracts/openapi.yaml). Payload is nested under lifeDesign; A101 field IDs are A101.field.lifeDesign.<key>, and A102 row IDs use A102.row.lifeDesign.<key>.

## 2. Fields and validation

| Group | Key | Input and current rule |
| --- | --- | --- |
| Design | referenceDate | Premium effective date (保険料有効日); required ISO date, no hardcoded sample date |
| Design | course | regular / optional / accumulation; required |
| Design | currency | USD / JPY radio choices in the reference UI; AUD additionally offered when explicitly configured (e.g. Delta-12); existing transport enum retained |
| Design | guaranteePeriod | 5 / 10 / 20 / lifetime; required |
| Design | rider | none / yen / foreign; required |
| Premium | premiumMethod | direct / desired; required |
| Premium | accumulationRate | Disabled in UI; optional positive amount if supplied to schema; insurer quote needed |
| Premium | singlePremium | Positive decimal required for direct method; disabled for desired |
| Premium | exchangeRate | Positive decimal required for non-JPY; disabled until foreign currency selected |
| Premium | crossRate | Reference direction: 1 AUD = entered USD amount. Optional positive decimal for AUD; otherwise disabled. No quote calculation currently consumes this value. |
| Payout | receiptCurrency | JPY / foreign; required for regular course; otherwise disabled |
| Payout | installments | Positive safe whole number for regular course; otherwise disabled |
| Payout | desiredPayment | Positive decimal required for desired method; otherwise disabled |

Monetary inputs are transported as strings. Optional amounts max length 30; installments max length 10. Current UI uses a numeric-keyboard text input for installments because the reference only shows a selected count of 2, not the list of approved counts. The desired amount remains in actual selected currency units; the reference displays JPY in ten-thousand-yen units, but no unit conversion is added without a verified API requirement. Conditional confirmation rows follow selected method/currency/course.

## 3. Actions and scope variations

Actions: Reset product design (restores configured defaults), Get insurer TTM rate, Get cross rate, Calculate premium (last three disabled pending actual integrations). Life coverage choices start at 10m and 20m, narrowed by tenant policy. Delta-12 Life uses 20m only, requires inherited employer, and uses a currency radio control with AUD default.

## 4. Open decisions and limitations

**Known gaps:** desired-payment mode can pass the demo schema without a computed quote; direct backend validation is not equivalent to all Zod insurance rules. Legacy clients may omit lifeDesign at transport level. Do not use this workflow for real insurance sales. Confirm official combinations, currency units, installment choices, rate guarantee/threshold rules and quotation APIs before production. No insurer rate or result is fabricated.

## 5. Layout and reference design constraints
The supplied Japanese screen shows the premium effective date, three courses, USD/JPY currency, rate-reset guarantee choices (5/10/20 years) and non-reset lifetime choice, three premium riders, direct/desired method, accumulation rate, single premium, FX rate with TTM action, cross rate with retrieval action, receipt currency/count and desired amount with calculation action. Modern sections preserve this sequence and group the associated help and actions with their fields. Choice controls default to radio through the product-scoped override in A101 screen metadata; tenant overrides remain supported. Premium and payout use atomic grid rows, a single-column narrow layout, aligned controls and responsive field/action groups. The reference's USD 400,000 basic-coverage threshold is shown only for USD and is not an implemented pricing rule. Do not use the example's 3.42%, 30,000 USD, 152.17 JPY or date as real defaults. No new insurer integration or API payload fields are introduced. The current input and summary use the reference cross-rate direction. Verify rate direction and monetary unit contracts before real integrations or migration of any persisted values.
