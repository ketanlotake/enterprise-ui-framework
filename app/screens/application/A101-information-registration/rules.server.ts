import type { ScreenRuleLoaders } from '../../catalogue/contracts.ts';

export default {
    products: {
        life: () => import('./rules/scope/products/life.ts'),
        health: () => import('./rules/scope/products/health.ts'),
    },
    tenants: {
        delta: () => import('./rules/scope/tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
