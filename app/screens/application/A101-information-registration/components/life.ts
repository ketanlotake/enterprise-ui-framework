import {
    configuredField,
    type ConfiguredComponent,
    type ConfiguredField,
} from '#framework/configuration/index.ts';
import {
    courseOptions,
    currencyOptions,
    guaranteeOptions,
    riderOptions,
    methodOptions,
    receiptOptions,
    type lifeDesignFields,
} from '#app/products/life/metadata.ts';

function field(
    name: (typeof lifeDesignFields)[number],
    definition: Omit<ConfiguredField, 'id' | 'type' | 'name'>,
) {
    return configuredField('lifeDesign.' + name, definition);
}

export const lifeFormComponents = [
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

/** Static renderer properties for the Life design, independent of tenant. */
export const lifeComponentProperties = {
    'field.lifeDesign.course': { component: 'radio' },
    'field.lifeDesign.currency': { component: 'radio' },
    'field.lifeDesign.guaranteePeriod': { component: 'radio' },
    'field.lifeDesign.rider': { component: 'radio' },
    'field.lifeDesign.premiumMethod': { component: 'radio' },
    'field.lifeDesign.receiptCurrency': { component: 'radio' },
    'section.productDesign': { label: 'Product Design' },
    'section.premium': { columns: 2 },
    'section.payout': { columns: 2 },
} as const;
