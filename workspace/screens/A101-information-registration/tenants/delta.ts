import { advisorCodeLabel } from '../../shared/tenants/delta/metadata.ts';

export default [
    {
        when: { tenantGroup: 'delta' },
        apply: {
            template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
            components: { 'field.agentCode': { label: advisorCodeLabel } },
        },
    },
] as const;
