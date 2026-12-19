import { defineScreenOverride } from '../../../catalogue/contracts.ts';
import { identity } from '../identity.ts';
import { policySummaryFields } from '#app/products/life/metadata.ts';
import { lifeFormComponents, lifeComponentProperties } from '../components/life.ts';
import { lifePresentation } from '../rules/presentation/life.ts';
import { lifeComponentEvents } from '../actions.ts';

export default defineScreenOverride(identity.id, {
    template: { showProgress: true },
    presentation: lifePresentation,
    formComponents: lifeFormComponents,
    events: lifeComponentEvents,
    summaryFields: policySummaryFields,
    components: lifeComponentProperties,
});
