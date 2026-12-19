import type { ScreenRuleLoaders } from '../../catalogue/contracts.ts';

export default {
    products: {},
    tenants: {
        delta: () => import('./rules/scope/tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
