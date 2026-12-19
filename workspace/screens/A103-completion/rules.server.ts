import type { ScreenRuleLoaders } from '../catalogue/contracts.ts';

export default {
    products: {},
    tenants: {
        'delta-12': () => import('./rules/tenants/delta-12.ts'),
    },
} satisfies ScreenRuleLoaders;
