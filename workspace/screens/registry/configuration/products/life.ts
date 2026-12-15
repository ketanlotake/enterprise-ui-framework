import type { ConfiguredComponent, DeclarativePresentationSpec } from '#framework/configuration';
import { lifeFields, lifePolicyFields } from '../../life-model.ts';
import type { ScreenRulePack } from '../../contracts.ts';

const formComponents = [
    {
        id: 'section.productDesign',
        type: 'group',
        label: 'Product Design',
        children: [
            lifeFields.referenceDate,
            lifeFields.course,
            lifeFields.currency,
            lifeFields.guaranteePeriod,
            lifeFields.rider,
        ],
    },
    {
        id: 'section.premium',
        type: 'group',
        label: 'Premium Settings',
        children: [
            lifeFields.premiumMethod,
            lifeFields.accumulationRate,
            lifeFields.singlePremium,
            lifeFields.exchangeRate,
            lifeFields.crossRate,
        ],
    },
    {
        id: 'section.payout',
        type: 'group',
        label: 'Payout Settings',
        children: [
            lifeFields.receiptCurrency,
            lifeFields.installments,
            lifeFields.desiredPayment,
            {
                id: 'note.lifeDesign',
                type: 'note',
                wide: true,
                text: 'Complete all required fields before calculating.',
            },
        ],
    },
] as const satisfies readonly ConfiguredComponent[];

/** Runtime UI conditions travel as data with the selected Life screen configuration. */
const presentation = {
    ids: [
        'field.lifeDesign.crossRate',
        'field.lifeDesign.exchangeRate',
        'field.lifeDesign.singlePremium',
        'field.lifeDesign.desiredPayment',
        'field.lifeDesign.receiptCurrency',
        'field.lifeDesign.installments',
    ],
    dynamicFields: [
        'field.lifeDesign.exchangeRate',
        'field.lifeDesign.singlePremium',
        'field.lifeDesign.desiredPayment',
        'field.lifeDesign.receiptCurrency',
        'field.lifeDesign.installments',
    ],
    optionalVisibility: ['field.lifeDesign.crossRate'],
    rules: [
        {
            when: { not: { path: 'form.currency', operator: 'equals', value: 'AUD' } },
            components: { 'field.lifeDesign.crossRate': { visible: false, disabled: true } },
        },
        {
            when: {
                all: [
                    { path: 'form.currency', operator: 'notEmpty' },
                    { path: 'form.currency', operator: 'notEquals', value: 'JPY' },
                ],
            },
            components: {
                'field.lifeDesign.exchangeRate': {
                    required: true,
                    description: 'Reference uses this rate for JPY conversion simulations.',
                },
            },
        },
        {
            when: {
                any: [
                    { path: 'form.currency', operator: 'isEmpty' },
                    { path: 'form.currency', operator: 'equals', value: 'JPY' },
                ],
            },
            components: { 'field.lifeDesign.exchangeRate': { disabled: true } },
        },
        {
            when: { path: 'form.currency', operator: 'equals', value: 'USD' },
            components: {
                'field.lifeDesign.singlePremium': {
                    description:
                        'The reference indicates an increased accumulation rate for basic coverage of USD 400,000 or more.',
                },
            },
        },
        {
            when: { path: 'form.premiumMethod', operator: 'equals', value: 'direct' },
            components: { 'field.lifeDesign.singlePremium': { required: true } },
        },
        {
            when: { not: { path: 'form.premiumMethod', operator: 'equals', value: 'direct' } },
            components: { 'field.lifeDesign.singlePremium': { disabled: true } },
        },
        {
            when: { path: 'form.premiumMethod', operator: 'equals', value: 'desired' },
            components: { 'field.lifeDesign.desiredPayment': { required: true } },
        },
        {
            when: { not: { path: 'form.premiumMethod', operator: 'equals', value: 'desired' } },
            components: { 'field.lifeDesign.desiredPayment': { disabled: true } },
        },
        {
            when: { path: 'form.course', operator: 'equals', value: 'regular' },
            components: {
                'field.lifeDesign.receiptCurrency': { required: true },
                'field.lifeDesign.installments': { required: true },
            },
        },
        {
            when: { not: { path: 'form.course', operator: 'equals', value: 'regular' } },
            components: {
                'field.lifeDesign.receiptCurrency': { disabled: true },
                'field.lifeDesign.installments': { disabled: true },
            },
        },
    ],
} as const satisfies DeclarativePresentationSpec;

export default {
    when: { productId: 'life' },
    screens: {
        A101: {
            template: { showProgress: true },
            presentation,
            formComponents,
            summaryFields: [
                lifePolicyFields.insuredAmount,
                lifePolicyFields.premiumAmount,
                lifePolicyFields.exchangeRate,
                lifePolicyFields.crossRate,
                lifePolicyFields.accumulationRate,
            ],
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
        A102: {
            template: { showProgress: true },
            summaryFields: [
                lifePolicyFields.insuredAmount,
                lifePolicyFields.premiumAmount,
                lifePolicyFields.exchangeRate,
                lifePolicyFields.crossRate,
                lifePolicyFields.accumulationRate,
            ],
        },
    },
} as const satisfies ScreenRulePack;
