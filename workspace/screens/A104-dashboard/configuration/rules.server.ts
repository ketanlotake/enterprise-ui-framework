import type { ScreenRuleLoaders } from '../../metadata/contracts.ts';

export default {
    products: {},
    tenants: {
        delta: () => import('./tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
