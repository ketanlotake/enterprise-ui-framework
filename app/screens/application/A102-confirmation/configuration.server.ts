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
import { lifeDesignFields } from '#app/products/life/metadata.ts';
import { confirmationCommonComponents } from './components/common.ts';
export default defineScreenMetadata({
    identity,
    screenActions: {
        START: { handler: 'initializeConfirmation', loading: 'none' },
        // After submission BACK returns to the receipt; before it, to registration (ADR-045).
        BACK: {
            handler: 'back',
            next: [{ when: 'submitted', to: 'A103' }, { to: 'A101' }],
        },
        SUBMIT: { handler: 'submit', loading: 'screen', next: [{ to: 'A103' }] },
    } as const,
    sharedComponents: applicationSharedComponents,
    sectionFields: 'row',
    presentationOwners: {
        ...Object.fromEntries(
            Object.values(confirmationCommonComponents).map(({ id, children }) => [
                id,
                [id + '.edit', ...children.map(({ field }) => 'row.' + field)],
            ]),
        ),
        'section.productDesign': [
            'section.productDesign.edit',
            ...prefixedIds('row.lifeDesign', lifeDesignFields),
        ],
        coverage: ['card.policy', 'action.editProduct'],
        BACK: ['action.backToCompletion'],
        SUBMIT: ['field.confirmed'],
    },
    templates: [
        'confirmation-two-column',
        'confirmation-single-column',
        'confirmation-tabbed',
    ] as const,
    sections: [...sectionIds, 'section.productDesign'] as const,
    componentIds: [
        'screen',
        'shared.progress',
        'layout',
        'card.policy',
        ...prefixedIds('section', partySections),
        ...prefixedIds('section', [
            'contractor.edit',
            'insured.edit',
            'agent.edit',
            'payment.edit',
        ] as const),
        ...prefixedIds('row', partyFields),
        'action.back',
        'action.submit',
        'action.editProduct',
        'action.backToCompletion',
        'field.confirmed',
    ] as const,
    productComponents: {
        life: [
            'section.productDesign',
            'section.productDesign.edit',
            'row.policy.insuredAmount',
            'row.policy.premiumAmount',
            'row.policy.exchangeRate',
            'row.policy.crossRate',
            'row.policy.accumulationRate',
            ...prefixedIds('row.lifeDesign', lifeDesignFields),
        ] as const,
    },
    composition: {
        registry: partyRegistry,
        base: Object.values(confirmationCommonComponents).map(({ id, renderer }) => ({
            id,
            renderer,
        })),
        requiredSections,
        designSlot: { id: 'section.productDesign', rendererSuffix: '.productDesign' },
        coverage: { kind: 'fixed', renderer: 'coverage.summary' },
    },
});
