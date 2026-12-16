import type { ScreenRuleLoaders } from '../../metadata/contracts.ts';

export default {
    products: {
        life: () => import('./products/life.ts'),
        health: () => import('./products/health.ts'),
    },
    tenants: {
        delta: () => import('./tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
