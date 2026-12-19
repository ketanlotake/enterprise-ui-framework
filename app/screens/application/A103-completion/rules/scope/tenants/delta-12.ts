import { defineScreenRules } from '../../../../../catalogue/contracts.ts';
import { identity } from '../../../identity.ts';
export default defineScreenRules(identity.id, [
    {
        when: { tenantId: 'delta-12' },
        apply: { template: { templateId: 'completion-wide', maxWidth: 1000 } },
    },
]);
