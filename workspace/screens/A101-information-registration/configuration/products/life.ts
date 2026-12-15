import {
    configuredField,
    type ConfiguredComponent,
    type ConfiguredField,
    type DeclarativePresentationSpec,
} from '#framework/configuration';
import {
    courseOptions,
    currencyOptions,
    guaranteeOptions,
    riderOptions,
    methodOptions,
    receiptOptions,
} from '../../../registry/life-options.ts';
import type { lifeDesignFields } from '../../../registry/application-common.ts';

function field(
    name: (typeof lifeDesignFields)[number],
    definition: Omit<ConfiguredField, 'id' | 'type' | 'name'>,
) {
    return configuredField('lifeDesign.' + name, definition);
}

const formComponents = [
    {
        id: 'section.productDesign',
        type: 'group',
        label: 'Product Design',
        children: [
            field('referenceDate', {
                label: 'Premium effective date',
                input: 'date',
                required: true,
                wide: true,
            }),
            field('course', {
                label: 'Course',
                options: courseOptions,
                required: true,
                wide: true,
            }),
            field('currency', {
                label: 'Policy currency',
                options: currencyOptions,
                defaultOptions: ['USD', 'JPY'],
                required: true,
                wide: true,
            }),
            field('guaranteePeriod', {
                label: 'Interest rate guarantee period',
                options: guaranteeOptions,
                required: true,
                wide: true,
            }),
            field('rider', {
                label: 'Premium payment rider',
                options: riderOptions,
                required: true,
                wide: true,
                button: {
                    id: 'action.resetDesign',
                    label: 'Reset product design',
                    action: 'RESET_DESIGN',
                    placement: 'below',
                },
            }),
        ],
    },
    {
        id: 'section.premium',
        type: 'group',
        label: 'Premium Settings',
        children: [
            field('premiumMethod', {
                label: 'Premium input method',
                options: methodOptions,
                required: true,
                wide: true,
            }),
            field('accumulationRate', {
                label: 'Accumulation interest rate',
                unit: '%',
                disabled: true,
                optional: true,
            }),
            field('singlePremium', {
                label: 'Single-payment premium',
                inputMode: 'decimal',
            }),
            field('exchangeRate', {
                label: 'Foreign exchange rate',
                inputMode: 'decimal',
                wide: true,
                button: {
                    id: 'action.ttm',
                    label: 'Get insurer TTM rate',
                    disabled: true,
                },
            }),
            field('crossRate', {
                label: 'Cross rate (1 AUD = USD)',
                unit: 'USD',
                inputMode: 'decimal',
                optional: true,
                wide: true,
                button: {
                    id: 'action.crossRate',
                    label: 'Get cross rate',
                    disabled: true,
                },
            }),
        ],
    },
    {
        id: 'section.payout',
        type: 'group',
        label: 'Payout Settings',
        children: [
            field('receiptCurrency', {
                label: 'Periodic payment receipt currency',
                options: receiptOptions,
                wide: true,
            }),
            field('installments', {
                label: 'Number of receipt installments',
                inputMode: 'numeric',
                unit: 'payments',
                wide: true,
            }),
            field('desiredPayment', {
                label: 'Desired amount per payment',
                inputMode: 'decimal',
                wide: true,
                button: {
                    id: 'action.calculatePremium',
                    label: 'Calculate premium',
                    action: 'CALCULATE_PREMIUM',
                    placement: 'below',
                },
            }),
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

export default [
    {
        when: { productId: 'life' },
        apply: {
            template: { showProgress: true },
            presentation,
            formComponents,
            summaryFields: [
                {
                    id: 'row.policy.insuredAmount',
                    name: 'insuredAmount',
                    label: 'Insured amount',
                    format: 'currency',
                },
                {
                    id: 'row.policy.premiumAmount',
                    name: 'premiumAmount',
                    label: 'Premium amount',
                    format: 'currency',
                },
                {
                    id: 'row.policy.exchangeRate',
                    name: 'exchangeRate',
                    label: 'Exchange rate',
                    format: 'decimal',
                },
                {
                    id: 'row.policy.crossRate',
                    name: 'crossRate',
                    label: 'Cross rate',
                    format: 'decimal',
                },
                {
                    id: 'row.policy.accumulationRate',
                    name: 'accumulationRate',
                    label: 'Accumulation rate',
                    format: 'percent',
                },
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
    },
    {
        when: { productId: 'life', tenantGroup: 'delta' },
        apply: {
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
    },
    {
        when: { productId: 'life', tenantId: 'delta-12' },
        apply: {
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
    },
] as const;
