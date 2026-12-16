import { policySummaryFields } from '../../shared/products/life/metadata.ts';

export default [
    {
        when: { productId: 'life' },
        apply: {
            template: { showProgress: true },
            summaryFields: policySummaryFields,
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
