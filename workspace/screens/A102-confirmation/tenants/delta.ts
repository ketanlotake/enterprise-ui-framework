import { advisorCodeLabel } from '../../shared/tenants/delta/metadata.ts';

export default [
    {
        when: { tenantGroup: 'delta' },
        apply: {
            template: { templateId: 'confirmation-single-column', sidebarPosition: 'bottom' },
            components: {
                'row.agentCode': { label: advisorCodeLabel },
                'section.agent': { label: 'Advisor Information' },
            },
        },
    },
] as const;
