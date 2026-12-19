import type { ScreenRuleLoaders } from '../../catalogue/contracts.ts';

export default {
    products: {
        life: () => import('./rules/scope/products/life.ts'),
    },
    tenants: {
        delta: () => import('./rules/scope/tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
