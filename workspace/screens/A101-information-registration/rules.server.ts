import type { ScreenRuleLoaders } from '../catalogue/contracts.ts';

export default {
    products: {
        life: () => import('./rules/products/life.ts'),
        health: () => import('./rules/products/health.ts'),
    },
    tenants: {
        delta: () => import('./rules/tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
