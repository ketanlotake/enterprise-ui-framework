import { identity } from './identity.ts';
import { defineScreenMetadata } from '../catalogue/contracts.ts';
export default defineScreenMetadata({
    identity,
    screenActions: {
        START: { handler: 'getCustomers', loading: 'screen' },
        REFRESH: { handler: 'getCustomers', loading: { type: 'section', target: 'results' } },
    } as const,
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
