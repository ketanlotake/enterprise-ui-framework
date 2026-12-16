export default [
    {
        when: { productId: 'life' },
        apply: {
            template: { showProgress: true },
            summaryFields: [
                {
                    id: 'row.policy.insuredAmount',
                    name: 'insuredAmount',
                    label: 'Insured amount',
                    format: 'currency',
                },
                {
                    id: 'row.policy.premiumAmount',
                    name: 'premiumAmount',
                    label: 'Premium amount',
                    format: 'currency',
                },
                {
                    id: 'row.policy.exchangeRate',
                    name: 'exchangeRate',
                    label: 'Exchange rate',
                    format: 'decimal',
                },
                {
                    id: 'row.policy.crossRate',
                    name: 'crossRate',
                    label: 'Cross rate',
                    format: 'decimal',
                },
                {
                    id: 'row.policy.accumulationRate',
                    name: 'accumulationRate',
                    label: 'Accumulation rate',
                    format: 'percent',
                },
            ],
        },
    },
    {
        when: { productId: 'life', tenantId: 'delta-12' },
        apply: {
            template: {
                templateId: 'confirmation-tabbed',
                sidebarVisible: false,
                sectionOrder: [
                    'section.contractor',
                    'section.insured',
                    'section.productDesign',
                    'section.payment',
                    'section.agent',
                ],
            },
            components: {
                'section.productDesign': { label: 'Policy Design Details' },
                'row.lifeDesign.currency': { label: 'Contract currency' },
            },
        },
    },
] as const;
