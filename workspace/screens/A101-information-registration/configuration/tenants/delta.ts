export default [
    {
        when: { tenantGroup: 'delta' },
        apply: {
            template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
            components: { 'field.agentCode': { label: 'Advisor code' } },
        },
    },
] as const;
