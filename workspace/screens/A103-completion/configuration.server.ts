import { identity } from './identity.ts';
import { defineScreenMetadata } from '../catalogue/contracts.ts';
import { applicationSharedComponents } from '../shared/common/application.ts';
export default defineScreenMetadata({
    identity,
    screenActions: {
        START: { handler: 'requireReceipt', loading: 'none' },
        DETAILS: { handler: 'viewDetails', loading: 'button' },
    } as const,
    sharedComponents: applicationSharedComponents,
    templates: ['completion-centered', 'completion-wide'] as const,
    sections: [] as const,
    componentIds: [
        'screen',
        'shared.progress',
        'card.policy',
        'message.success',
        'action.details',
    ] as const,
    productComponents: {},
});
