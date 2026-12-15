import {
    configuredField,
    type ConfiguredField,
    type ConfiguredSummaryField,
} from '#framework/configuration';
import type { lifeDesignFields, lifePolicyNames } from './application-common.ts';
import {
    courseOptions,
    currencyOptions,
    guaranteeOptions,
    riderOptions,
    methodOptions,
    receiptOptions,
} from './life-options.ts';

function field(
    name: (typeof lifeDesignFields)[number],
    definition: Omit<ConfiguredField, 'id' | 'type' | 'name'>,
) {
    return configuredField('lifeDesign.' + name, definition);
}

/** Product-owned field definitions; screen recipes choose layout and behavior. */
export const lifeFields = {
    referenceDate: field('referenceDate', {
        label: 'Premium effective date',
        input: 'date',
        required: true,
        wide: true,
    }),
    course: field('course', {
        label: 'Course',
        options: courseOptions,
        required: true,
        wide: true,
    }),
    currency: field('currency', {
        label: 'Policy currency',
        options: currencyOptions,
        defaultOptions: ['USD', 'JPY'],
        required: true,
        wide: true,
    }),
    guaranteePeriod: field('guaranteePeriod', {
        label: 'Interest rate guarantee period',
        options: guaranteeOptions,
        required: true,
        wide: true,
    }),
    rider: field('rider', {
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
    premiumMethod: field('premiumMethod', {
        label: 'Premium input method',
        options: methodOptions,
        required: true,
        wide: true,
    }),
    accumulationRate: field('accumulationRate', {
        label: 'Accumulation interest rate',
        unit: '%',
        disabled: true,
        optional: true,
    }),
    singlePremium: field('singlePremium', {
        label: 'Single-payment premium',
        inputMode: 'decimal',
    }),
    exchangeRate: field('exchangeRate', {
        label: 'Foreign exchange rate',
        inputMode: 'decimal',
        wide: true,
        button: {
            id: 'action.ttm',
            label: 'Get insurer TTM rate',
            disabled: true,
        },
    }),
    crossRate: field('crossRate', {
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
    receiptCurrency: field('receiptCurrency', {
        label: 'Periodic payment receipt currency',
        options: receiptOptions,
        wide: true,
    }),
    installments: field('installments', {
        label: 'Number of receipt installments',
        inputMode: 'numeric',
        unit: 'payments',
        wide: true,
    }),
    desiredPayment: field('desiredPayment', {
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
} as const satisfies Record<(typeof lifeDesignFields)[number], ConfiguredField>;

function policyField(
    name: string,
    label: string,
    format: NonNullable<ConfiguredSummaryField['format']>,
): ConfiguredSummaryField {
    return Object.freeze({ id: 'row.policy.' + name, name, label, format });
}

/** Reusable field descriptors; each screen independently selects its summary layout. */
export const lifePolicyFields = {
    insuredAmount: policyField('insuredAmount', 'Insured amount', 'currency'),
    premiumAmount: policyField('premiumAmount', 'Premium amount', 'currency'),
    exchangeRate: policyField('exchangeRate', 'Exchange rate', 'decimal'),
    crossRate: policyField('crossRate', 'Cross rate', 'decimal'),
    accumulationRate: policyField('accumulationRate', 'Accumulation rate', 'percent'),
} as const satisfies Record<(typeof lifePolicyNames)[number], ConfiguredSummaryField>;
