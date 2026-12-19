import { identity } from './identity.ts';
import { defineScreenMetadata } from '../../catalogue/contracts.ts';
export default defineScreenMetadata({
    identity,
    screenActions: { START: { handler: 'noInitialization', loading: 'none' } } as const,
    fixedComponents: [{ id: 'section.workspace', renderer: 'workspace-summary' }],
    templates: ['dashboard-standard', 'dashboard-compact'] as const,
    sections: [] as const,
    componentIds: ['screen', 'section.workspace'] as const,
    productComponents: {},
});
