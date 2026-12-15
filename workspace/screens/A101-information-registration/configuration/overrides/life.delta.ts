import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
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
} as const satisfies ScreenRule;
