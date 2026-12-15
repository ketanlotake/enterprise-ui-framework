import type { ScreenRulePack } from '../../contracts.ts';

export default {
    when: { productId: 'life', tenantGroup: 'delta' },
    screens: {
        A101: {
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
} as const satisfies ScreenRulePack;
