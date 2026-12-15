export default [
    {
        tenantId: 'delta',
        template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
        components: { 'field.agentCode': { label: 'Advisor code' } },
    },
    {
        tenantId: 'delta',
        productId: 'life',
        template: {
            sectionOrder: [
                'section.productFields',
                'section.contractor',
                'section.insured',
                'section.agent',
                'section.payment',
            ],
        },
        components: { 'section.productDesign': { label: 'Life Product Setup' } },
    },
] as const;
