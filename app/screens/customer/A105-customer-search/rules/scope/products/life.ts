import { defineScreenRules } from '../../../../../catalogue/contracts.ts';
import { identity } from '../../../identity.ts';
export default defineScreenRules(identity.id, [
    {
        when: { productId: 'life', tenantId: 'delta-12' },
        apply: { components: { 'field.filter': { label: 'Search policyholders' } } },
    },
]);
