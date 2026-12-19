import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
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
});
