export default [
    {
        when: { productId: 'life' },
        apply: {
            template: { showProgress: true },
            components: {
                'field.lifeDesign.course': { component: 'radio' },
                'field.lifeDesign.currency': { component: 'radio' },
                'field.lifeDesign.guaranteePeriod': { component: 'radio' },
                'field.lifeDesign.rider': { component: 'radio' },
                'field.lifeDesign.premiumMethod': { component: 'radio' },
                'field.lifeDesign.receiptCurrency': { component: 'radio' },
                'section.productDesign': { label: 'Product Design' },
                'section.premium': { columns: 2 },
                'section.payout': { columns: 2 },
            },
        },
    },
    {
        when: { productId: 'life', tenantGroup: 'delta' },
        apply: {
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
    },
    {
        when: { productId: 'life', tenantId: 'delta-12' },
        apply: {
            template: {
                templateId: 'registration-tabbed',
                sidebarVisible: false,
                sectionOrder: [
                    'section.contractor',
                    'section.insured',
                    'section.productFields',
                    'section.payment',
                    'section.agent',
                ],
                stickyActions: true,
            },
            components: {
                'field.lifeDesign.currency': {
                    label: 'Contract currency',
                    component: 'radio',
                    defaultValue: 'AUD',
                    options: ['USD', 'AUD', 'JPY'],
                },
                'section.productDesign': { label: 'Policy Design' },
            },
        },
    },
] as const;
