import { identity } from './identity.ts';
import { defineScreenMetadata } from '../catalogue/contracts.ts';
export default defineScreenMetadata({
    identity,
    templates: ['completion-centered', 'completion-wide'] as const,
    sections: [] as const,
    componentIds: ['screen', 'card.policy', 'message.success', 'action.details'] as const,
    productComponents: {},
});
