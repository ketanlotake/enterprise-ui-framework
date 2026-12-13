// Input: A101 identity, standard application metadata and scope-specific patches.
// Flow: Declare registration component IDs, template and composition overrides for the resolver.
// Output: A101 server metadata; no React rendering.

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
    overrides: [
        {
            productId: 'life',
            template: { showProgress: true },
            components: {
                'field.lifeDesign.course': { component: 'radio' },
                'field.lifeDesign.currency': { component: 'radio' },
                'field.lifeDesign.guaranteePeriod': { component: 'radio' },
                'field.lifeDesign.rider': { component: 'radio' },
                'field.lifeDesign.premiumMethod': { component: 'radio' },
                'field.lifeDesign.receiptCurrency': { component: 'radio' },
                'section.productDesign': { label: 'Product Design' },
                'section.premium': { columns: 2 },
                'section.payout': { columns: 2 },
            },
        },
        {
            tenantId: 'delta',
            template: { templateId: 'registration-single-column', sidebarPosition: 'bottom' },
            components: { 'field.agentCode': { label: 'Advisor code' } },
        },
        {
            tenantId: 'delta',
            productId: 'life',
            template: {
                sectionOrder: [
                    'section.productFields',
                    'section.contractor',
                    'section.insured',
                    'section.agent',
                    'section.payment',
                ],
            },
            components: { 'section.productDesign': { label: 'Life Product Setup' } },
        },
        {
            tenantId: 'delta-12',
            productId: 'life',
            template: {
                templateId: 'registration-tabbed',
                sidebarVisible: false,
                sectionOrder: [
                    'section.contractor',
                    'section.insured',
                    'section.productFields',
                    'section.payment',
                    'section.agent',
                ],
                stickyActions: true,
            },
            components: {
                'field.lifeDesign.currency': {
                    label: 'Contract currency',
                    component: 'radio',
                    defaultValue: 'AUD',
                    options: ['USD', 'AUD', 'JPY'],
                },
                'section.productDesign': { label: 'Policy Design' },
            },
        },
        {
            tenantId: 'delta-20',
            productId: 'health',
            composition: [{ kind: 'replace', id: 'coverage', renderer: 'coverage.health.delta20' }],
        },
    ],
});
