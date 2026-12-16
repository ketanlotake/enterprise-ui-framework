import { identity } from './identity.ts';
import { defineScreenMetadata } from '../registry/contracts.ts';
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
    ruleLoaders: {
        tenants: {
            delta: () => import('./configuration/tenants/delta.ts'),
        },
        overrides: {
            life: {
                'delta-12': () => import('./configuration/overrides/life.delta-12.ts'),
            },
        },
    },
});
