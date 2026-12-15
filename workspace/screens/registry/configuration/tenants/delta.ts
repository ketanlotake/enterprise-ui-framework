import type { ScreenRulePack } from '../../contracts.ts';

export default {
    when: { tenantGroup: 'delta' },
    screens: {
        A101: {
            template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
            components: { 'field.agentCode': { label: 'Advisor code' } },
        },
        A102: {
            template: { templateId: 'confirmation-single-column', sidebarPosition: 'bottom' },
            components: {
                'row.agentCode': { label: 'Advisor code' },
                'section.agent': { label: 'Advisor Information' },
            },
        },
        A104: { template: { templateId: 'dashboard-compact', density: 'compact' } },
        A105: { template: { templateId: 'search-side-filter', sidebarPosition: 'left' } },
    },
} as const satisfies ScreenRulePack;
