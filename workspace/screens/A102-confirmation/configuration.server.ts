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
import life from './configuration/products/life.ts';
import delta from './configuration/tenants/delta.ts';
import delta12 from './configuration/tenants/delta-12.ts';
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
    overrides: [...life, ...delta, ...delta12],
});
