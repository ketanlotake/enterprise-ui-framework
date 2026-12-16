import { identity } from './identity.ts';
import { configuredField } from '#framework/configuration';
import { defineScreenMetadata, prefixedIds } from '../metadata/contracts.ts';
import {
    partySections,
    partyFields,
    partyRegistry,
    partyBase,
    requiredSections,
    sectionIds,
} from '../metadata/application-common.ts';
import { lifeDesignFields } from '../metadata/life-metadata.ts';
/** Common screen actions are data; the UI resolves their registered implementations. */
export const registrationActions = {
    START: { handler: 'noInitialization', loading: 'none' },
    NEXT: { handler: 'validateAndContinue', loading: 'button' },
    CLEAR: { handler: 'resetRegistration', loading: 'none' },
} as const;

export const registrationPanelFields = {
    contractor: [
        configuredField('name', { label: 'Full name', required: true, wide: true }),
        configuredField('email', { label: 'Email', required: true, input: 'email' }),
        configuredField('address', { label: 'Address', required: true }),
    ],
    insured: [
        configuredField('insuredPersonName', { label: 'Insured person name', required: true }),
    ],
    agent: [configuredField('agentCode', { label: 'Agent code', required: true })],
    payment: [
        configuredField('payment', {
            label: 'Payment frequency',
            options: [
                ['monthly', 'Monthly'],
                ['annual', 'Annual'],
            ],
        }),
    ],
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
        'note.lifeDesign',
        'row.policy.insuredAmount',
        'row.policy.premiumAmount',
        'row.policy.exchangeRate',
        'row.policy.crossRate',
        'row.policy.accumulationRate',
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
