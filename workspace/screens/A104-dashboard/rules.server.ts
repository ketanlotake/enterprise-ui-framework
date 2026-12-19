import type { ScreenRuleLoaders } from '../catalogue/contracts.ts';

export default {
    products: {},
    tenants: {
        delta: () => import('./tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
