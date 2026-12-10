# Life product — design specification

Status: implemented demo; options and rules are provisional, not approved insurance requirements.

Sources: [Life UI](../../workspace/products/life/src/index.tsx), [Zod model](../../workspace/services/data-access/src/index.ts), [API contract](../../workspace/contracts/openapi.yaml). Payload is nested under lifeDesign; A101 field IDs are A101.field.lifeDesign.<key>, and A102 row IDs use A102.row.lifeDesign.<key>.

| Group | Key | Input and current rule |
| --- | --- | --- |
| Design | referenceDate | Required ISO date |
| Design | course | regular / optional / accumulation; required |
| Design | currency | USD / AUD / JPY; required |
| Design | guaranteePeriod | 5 / 10 / 20 / lifetime; required |
| Design | rider | none / yen / foreign; required |
| Premium | premiumMethod | direct / desired; required |
| Premium | accumulationRate | Disabled in UI; optional positive amount if supplied to schema; insurer quote needed |
| Premium | singlePremium | Positive decimal required for direct method; disabled for desired |
| Premium | exchangeRate | Positive decimal required for non-JPY; disabled until foreign currency selected |
| Premium | crossRate | Optional positive decimal for AUD; otherwise disabled |
| Payout | receiptCurrency | JPY / foreign; required for regular course; otherwise disabled |
| Payout | installments | Positive safe whole number for regular course; otherwise disabled |
| Payout | desiredPayment | Positive decimal required for desired method; otherwise disabled |

Monetary inputs are transported as strings. Optional amounts max length 30; installments max length 10. Current UI uses text input for installments because approved counts are not supplied. Conditional confirmation rows follow selected method/currency/course.

Actions: Reset product design (restores configured defaults), Get insurer TTM rate, Get cross rate, Calculate premium (last three disabled pending actual integrations). Life coverage choices start at 10m and 20m, narrowed by tenant policy. Delta-12 Life uses 20m only, requires inherited employer, and uses a currency radio control with AUD default.

**Known gaps:** desired-payment mode can pass the demo schema without a computed quote; direct backend validation is not equivalent to all Zod insurance rules. Legacy clients may omit lifeDesign at transport level. Do not use this workflow for real insurance sales. Confirm official combinations, currency units, installment choices, rate guarantee/threshold rules and quotation APIs before production. No insurer rate or result is fabricated.
