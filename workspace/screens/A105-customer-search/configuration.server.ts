import { identity } from './identity.ts';
import { defineScreenMetadata } from '../registry/contracts.ts';
import delta from './configuration/tenants/delta.ts';
import delta12 from './configuration/tenants/delta-12.ts';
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
    overrides: [...delta, ...delta12],
});
