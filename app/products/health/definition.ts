import type { ProductDefinition } from '../contract.ts';
export default {
    businessRules: { coverageOptions: ['standard', 'premium'] },
    coverageVariants: ['coverage.health.delta20'],
} as const satisfies ProductDefinition;
