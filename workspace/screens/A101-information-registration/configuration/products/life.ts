import type { DeclarativePresentationSpec } from '#framework/configuration';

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
            components: { 'field.lifeDesign.exchangeRate': { required: true } },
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
