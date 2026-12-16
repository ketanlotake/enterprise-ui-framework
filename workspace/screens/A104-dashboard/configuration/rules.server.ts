import type { ScreenRuleLoaders } from '../../registry/contracts.ts';

export default {
    products: {},
    tenants: {
        delta: () => import('./tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
