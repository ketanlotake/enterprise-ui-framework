// Input: A102 identity, review component and composition declarations.
// Flow: Declare confirmation templates, review sections and scoped overrides.
// Output: A102 server metadata; no React rendering.

import { identity } from './identity.ts';
import { defineScreenMetadata, prefixedIds } from '../contracts.ts';
import {
    partySections,
    partyFields,
    partyRegistry,
    partyBase,
    requiredSections,
    sectionIds,
    lifeDesignFields,
} from '../application-common.ts';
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
    overrides: [
        { productId: 'life', template: { showProgress: true } },
        {
            tenantId: 'delta',
            template: { templateId: 'confirmation-single-column', sidebarPosition: 'bottom' },
            components: {
                'row.agentCode': { label: 'Advisor code' },
                'section.agent': { label: 'Advisor Information' },
            },
        },
        {
            tenantId: 'delta-12',
            productId: 'life',
            template: {
                templateId: 'confirmation-tabbed',
                sidebarVisible: false,
                sectionOrder: [
                    'section.contractor',
                    'section.insured',
                    'section.productDesign',
                    'section.payment',
                    'section.agent',
                ],
            },
            components: {
                'section.productDesign': { label: 'Policy Design Details' },
                'row.lifeDesign.currency': { label: 'Contract currency' },
            },
        },
    ],
});
