// Input: Health product business rules and capability declarations.
// Flow: Declare typed health product metadata; no executable UI.
// Output: Health product definition for the catalogue.

import type { ProductDefinition } from '../../product-contract.ts';
export default {
    businessRules: { coverageOptions: ['standard', 'premium'] },
    coverageVariants: ['coverage.health.delta20'],
} as const satisfies ProductDefinition;
