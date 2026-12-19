import { identity } from './identity.ts';
import { defineScreenMetadata } from '../catalogue/contracts.ts';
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
