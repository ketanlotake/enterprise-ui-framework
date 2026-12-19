import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';
import { policySummaryFields } from '#app/products/life/metadata.ts';

export default defineScreenOverride(identity.id, {
    template: { showProgress: true },
    summaryFields: policySummaryFields,
});
