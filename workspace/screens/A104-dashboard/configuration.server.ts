import { identity } from './identity.ts';
import { defineScreenMetadata } from '../registry/contracts.ts';
export default defineScreenMetadata({
    identity,
    templates: ['dashboard-standard', 'dashboard-compact'] as const,
    sections: [] as const,
    componentIds: ['screen', 'section.workspace'] as const,
    productComponents: {},
    ruleLoaders: {
        tenants: {
            delta: () => import('./configuration/tenants/delta.ts'),
        },
    },
});
