import { identity } from './identity.ts';
import { defineScreenMetadata, type ScreenRuleLoaders } from '../registry/contracts.ts';
export default defineScreenMetadata({
    identity,
    templates: ['search-stacked', 'search-side-filter'] as const,
    sections: [] as const,
    componentIds: [
        'screen',
        'field.filter',
        'action.clearFilter',
        'column.name',
        'column.email',
    ] as const,
    productComponents: {},
});

export const ruleLoaders = {
    products: {},
    overrides: {
        life: () => import('./configuration/overrides/life.ts'),
    },
    tenants: {
        delta: () => import('./configuration/tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
