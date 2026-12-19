import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
    template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
});
