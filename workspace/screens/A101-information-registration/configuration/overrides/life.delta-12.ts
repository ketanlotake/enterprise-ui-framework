import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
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
} as const satisfies ScreenRule;
