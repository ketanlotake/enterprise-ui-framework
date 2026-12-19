import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
    template: { templateId: 'confirmation-single-column', sidebarPosition: 'bottom' },
    components: {
        'section.agent': { label: 'Advisor Information' },
    },
});
