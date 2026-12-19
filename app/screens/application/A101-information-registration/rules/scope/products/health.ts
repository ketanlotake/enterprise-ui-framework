import { defineScreenRules } from '../../../../../catalogue/contracts.ts';
import { identity } from '../../../identity.ts';
export default defineScreenRules(identity.id, [
    {
        when: { productId: 'health', tenantId: 'delta-20' },
        apply: {
            composition: [{ kind: 'replace', id: 'coverage', renderer: 'coverage.health.delta20' }],
        },
    },
]);
