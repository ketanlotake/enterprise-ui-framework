import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
    template: { templateId: 'search-side-filter', sidebarPosition: 'left' },
});
