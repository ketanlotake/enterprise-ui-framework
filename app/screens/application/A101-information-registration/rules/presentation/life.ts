import type { DeclarativePresentationSpec } from '#framework/configuration/index.ts';

/** Runtime UI conditions travel as data with the selected Life screen configuration. */
export const lifePresentation = {
    ids: [
        'action.calculatePremium',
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
            when: { path: 'backend.calculationStatus', operator: 'equals', value: 'ready' },
            components: { 'action.calculatePremium': { label: 'Recalculate premium' } },
        },
        {
            when: { path: 'backend.calculationStatus', operator: 'equals', value: 'loading' },
            components: {
                'action.calculatePremium': { label: 'Calculating premium…', disabled: true },
            },
        },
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
