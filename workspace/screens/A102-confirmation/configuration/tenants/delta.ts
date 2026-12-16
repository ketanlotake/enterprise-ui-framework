import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
    when: { tenantGroup: 'delta' },
    apply: {
        template: { templateId: 'confirmation-single-column', sidebarPosition: 'bottom' },
        components: {
            'row.agentCode': { label: 'Advisor code' },
            'section.agent': { label: 'Advisor Information' },
        },
    },
} as const satisfies ScreenRule;
