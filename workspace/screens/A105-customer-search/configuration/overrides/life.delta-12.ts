import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
    when: { productId: 'life', tenantId: 'delta-12' },
    apply: { components: { 'field.filter': { label: 'Search policyholders' } } },
} as const satisfies ScreenRule;
