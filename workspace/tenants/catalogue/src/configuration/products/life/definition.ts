// Input: Life product business rules and capability declarations.
// Flow: Declare typed life product metadata; no executable UI.
// Output: Life product definition for the catalogue.

import type { ProductDefinition } from '../../product-contract.ts';
export default {
    businessRules: { coverageOptions: ['10m', '20m'] },
    design: true,
} as const satisfies ProductDefinition;
