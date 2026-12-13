// Input: A104 identity and dashboard presentation declarations.
// Flow: Declare dashboard template and component settings.
// Output: A104 server metadata.

import { identity } from './identity.ts';
import { defineScreenMetadata } from '../contracts.ts';
export default defineScreenMetadata({
    identity,
    templates: ['dashboard-standard', 'dashboard-compact'] as const,
    sections: [] as const,
    componentIds: ['screen', 'section.workspace'] as const,
    productComponents: {},
    overrides: [
        { tenantId: 'delta', template: { templateId: 'dashboard-compact', density: 'compact' } },
    ],
});
