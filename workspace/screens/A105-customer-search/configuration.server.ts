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
        'action.previousPage',
        'action.nextPage',
        'column.name',
        'column.email',
    ] as const,
    productComponents: {},
    overrides: [
        {
            tenantId: 'delta',
            template: { templateId: 'search-side-filter', sidebarPosition: 'left' },
        },
        {
            tenantId: 'delta-12',
            productId: 'life',
            components: { 'field.filter': { label: 'Search policyholders' } },
        },
    ],
});
