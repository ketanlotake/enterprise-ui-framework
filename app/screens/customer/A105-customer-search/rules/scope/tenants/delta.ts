import { defineScreenRules } from '../../../../../catalogue/contracts.ts';
import { identity } from '../../../identity.ts';
export default defineScreenRules(identity.id, [
    {
        when: { tenantGroup: 'delta' },
        apply: { template: { templateId: 'search-side-filter', sidebarPosition: 'left' } },
    },
]);
