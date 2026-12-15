import { identity } from './identity.ts';
import { defineScreenMetadata, type ScreenRuleLoaders } from '../registry/contracts.ts';
export default defineScreenMetadata({
    identity,
    templates: ['dashboard-standard', 'dashboard-compact'] as const,
    sections: [] as const,
    componentIds: ['screen', 'section.workspace'] as const,
    productComponents: {},
});

export const ruleLoaders = {
    products: {},
    tenants: {
        delta: () => import('./configuration/tenants/delta.ts'),
    },
} satisfies ScreenRuleLoaders;
