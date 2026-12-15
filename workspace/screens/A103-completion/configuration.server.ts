import { identity } from './identity.ts';
import { defineScreenMetadata, type ScreenRuleLoaders } from '../registry/contracts.ts';
export default defineScreenMetadata({
    identity,
    templates: ['completion-centered', 'completion-wide'] as const,
    sections: [] as const,
    componentIds: ['screen', 'card.policy', 'message.success', 'action.details'] as const,
    productComponents: {},
});

export const ruleLoaders = {
    products: {},
    tenants: {
        'delta-12': () => import('./configuration/tenants/delta-12.ts'),
    },
} satisfies ScreenRuleLoaders;
