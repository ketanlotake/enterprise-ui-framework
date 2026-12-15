import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
    when: { tenantGroup: 'delta' },
    apply: {
        template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
        components: { 'field.agentCode': { label: 'Advisor code' } },
    },
} as const satisfies ScreenRule;
