import { registrationActions, resolveRegistrationEvents } from './actions.ts';
import { identity } from './identity.ts';
import { defineScreenMetadata, prefixedIds } from '../../catalogue/contracts.ts';
import {
    applicationSharedComponents,
    partySections,
    partyFields,
    partyRegistry,
    requiredSections,
    sectionIds,
} from '../../shared/common/application.ts';
import { lifeDesignFields, policySummaryIds } from '#app/products/life/metadata.ts';
import { registrationCommonComponents } from './components/common.ts';
const componentIds = [
    'screen',
    'shared.progress',
    'layout',
    'card.policy',
    ...prefixedIds('section', partySections),
    ...prefixedIds('field', [...partyFields, 'coverage', 'employer'] as const),
    'action.useContractorName',
    'action.clear',
    'action.next',
] as const;
const productComponents = {
    life: [
        'section.productFields',
        'section.productDesign',
        'section.premium',
        'section.payout',
        'action.resetDesign',
        'action.ttm',
        'action.crossRate',
        'action.calculatePremium',
        'note.lifeDesign',
        ...policySummaryIds,
        ...prefixedIds('field.lifeDesign', lifeDesignFields),
    ] as const,
};
export default defineScreenMetadata({
    identity,
    screenActions: registrationActions,
    fields: registrationCommonComponents,
    sectionFields: 'field',
    presentationOwners: {
        coverage: ['card.policy', 'field.coverage', 'field.employer'],
    },
    resolveEvents: resolveRegistrationEvents,
    sharedComponents: applicationSharedComponents,
    templates: [
        'registration-two-column',
        'registration-single-column',
        'registration-tabbed',
    ] as const,
    sections: [...sectionIds, 'section.productFields'] as const,
    componentIds,
    productComponents,
    composition: {
        registry: partyRegistry,
        base: Object.values(registrationCommonComponents).map(({ id, renderer }) => ({
            id,
            renderer,
        })),
        requiredSections,
        designSlot: { id: 'section.productFields', rendererSuffix: '.productFields' },
        coverage: { kind: 'product' },
    },
});
