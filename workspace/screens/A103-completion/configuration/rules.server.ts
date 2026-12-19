import type { ScreenRuleLoaders } from '../../metadata/contracts.ts';

export default {
    products: {},
    tenants: {
        'delta-12': () => import('./tenants/delta-12.ts'),
    },
} satisfies ScreenRuleLoaders;
