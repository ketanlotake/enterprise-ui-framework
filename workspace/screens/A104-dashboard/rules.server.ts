import type { ScreenRuleLoaders } from '../catalogue/contracts.ts';

export default {
    products: {},
    tenants: {
        delta: () => import('./rules/tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
