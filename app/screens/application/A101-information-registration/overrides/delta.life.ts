import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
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
});
