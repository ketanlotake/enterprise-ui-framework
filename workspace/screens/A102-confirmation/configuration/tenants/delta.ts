export default [
    {
        tenantId: 'delta',
        template: { templateId: 'confirmation-single-column', sidebarPosition: 'bottom' },
        components: {
            'row.agentCode': { label: 'Advisor code' },
            'section.agent': { label: 'Advisor Information' },
        },
    },
] as const;
