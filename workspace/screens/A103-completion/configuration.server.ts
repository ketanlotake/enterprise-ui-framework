import { identity } from './identity.ts';
import { defineScreenMetadata } from '../registry/contracts.ts';
import delta12 from './configuration/tenants/delta-12.ts';
export default defineScreenMetadata({
    identity,
    templates: ['completion-centered', 'completion-wide'] as const,
    sections: [] as const,
    componentIds: ['screen', 'card.policy', 'message.success', 'action.details'] as const,
    productComponents: {},
    overrides: [...delta12],
});
