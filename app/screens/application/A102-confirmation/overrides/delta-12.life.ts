import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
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
});
