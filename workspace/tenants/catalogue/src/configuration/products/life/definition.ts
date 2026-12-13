import type { ProductDefinition } from '../../product-contract.ts';
export default {
    businessRules: { coverageOptions: ['10m', '20m'] },
    design: true,
} as const satisfies ProductDefinition;
