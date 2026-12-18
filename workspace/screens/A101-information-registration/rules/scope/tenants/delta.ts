import { defineScreenRules } from '../../../../catalogue/contracts.ts';
import { identity } from '../../../identity.ts';
import { advisorCodeLabel } from '../../../../shared/tenants/delta/metadata.ts';

export default defineScreenRules(identity.id, [
    {
        when: { tenantGroup: 'delta' },
        apply: {
            template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
            components: { 'field.agentCode': { label: advisorCodeLabel } },
        },
    },
]);
