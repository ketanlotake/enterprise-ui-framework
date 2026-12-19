import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';

export default defineScreenOverride(identity.id, {
    composition: [{ kind: 'replace', id: 'coverage', renderer: 'coverage.health.delta20' }],
});
