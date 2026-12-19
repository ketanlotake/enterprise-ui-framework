import { identity } from './identity.ts';
import { defineScreenMetadata } from '../registry/contracts.ts';
export default defineScreenMetadata({
    identity,
    templates: ['completion-centered', 'completion-wide'] as const,
    sections: [] as const,
    componentIds: ['screen', 'card.policy', 'message.success', 'action.details'] as const,
    productComponents: {},
    overrides: [
        { tenantId: 'delta-12', template: { templateId: 'completion-wide', maxWidth: 1000 } },
    ],
});
