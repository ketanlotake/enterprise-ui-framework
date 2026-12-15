import type { ScreenRulePack } from '../../contracts.ts';

export default {
    when: { productId: 'life', tenantId: 'delta-12' },
    screens: {
        A101: {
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
        A102: {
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
        A105: { components: { 'field.filter': { label: 'Search policyholders' } } },
    },
} as const satisfies ScreenRulePack;
