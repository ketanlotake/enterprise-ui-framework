import { identity } from './identity.ts';
import { defineScreenMetadata, prefixedIds } from '../registry/contracts.ts';
import {
    partySections,
    partyFields,
    partyRegistry,
    partyBase,
    requiredSections,
    sectionIds,
    lifeDesignFields,
} from '../registry/application-common.ts';
/** Common screen actions are data; the UI resolves their registered implementations. */
export const registrationActions = {
    START: { handler: 'noInitialization', loading: 'none' },
    NEXT: { handler: 'review', loading: 'button' },
    CLEAR: { handler: 'clear', loading: 'none' },
} as const;

const componentIds = [
    'screen',
    'layout',
    'card.policy',
    ...prefixedIds('section', partySections),
    ...prefixedIds('field', [...partyFields, 'coverage', 'employer'] as const),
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
        ...prefixedIds('field.lifeDesign', lifeDesignFields),
    ] as const,
};
export default defineScreenMetadata({
    identity,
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
        base: partyBase,
        requiredSections,
        designSlot: { id: 'section.productFields', rendererSuffix: '.productFields' },
        coverage: { kind: 'product' },
    },
});
