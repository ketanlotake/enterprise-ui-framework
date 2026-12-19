import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
    template: { templateId: 'completion-wide', maxWidth: 1000 },
});
