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
    lifePolicyNames,
} from '../registry/application-common.ts';
export default defineScreenMetadata({
    identity,
    templates: [
        'confirmation-two-column',
        'confirmation-single-column',
        'confirmation-tabbed',
    ] as const,
    sections: [...sectionIds, 'section.productDesign'] as const,
    componentIds: [
        'screen',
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
            ...prefixedIds('row.policy', lifePolicyNames),
            ...prefixedIds('row.lifeDesign', lifeDesignFields),
        ] as const,
    },
    composition: {
        registry: partyRegistry,
        base: partyBase,
        requiredSections,
        designSlot: { id: 'section.productDesign', rendererSuffix: '.productDesign' },
        coverage: { kind: 'fixed', renderer: 'coverage.summary' },
    },
    ruleLoaders: {
        products: {
            life: () => import('./configuration/products/life.ts'),
        },
        tenants: {
            delta: () => import('./configuration/tenants/delta.ts'),
        },
        overrides: {
            life: {
                'delta-12': () => import('./configuration/overrides/life.delta-12.ts'),
            },
        },
    },
});
