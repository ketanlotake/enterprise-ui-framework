import type { ConditionalPresentationSpec, ScreenFacts } from '@framework/configuration';
import type { LifeDesign } from '@company/data-access';

export type LifeDesignFacts = ScreenFacts<
    Pick<Partial<LifeDesign>, 'currency' | 'course' | 'premiumMethod'>,
    Record<string, never>
>;

/** Life-owned A101 UI rules; no calls or form mutation inside predicates. */
export const lifeDesignPresentation = {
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
            productId: 'life',
            when: ({ form }) => form.currency !== 'AUD',
            components: { 'field.lifeDesign.crossRate': { visible: false } },
        },
        {
            when: ({ form }) => Boolean(form.currency && form.currency !== 'JPY'),
            components: { 'field.lifeDesign.exchangeRate': { required: true } },
        },
        {
            when: ({ form }) => form.premiumMethod === 'direct',
            components: { 'field.lifeDesign.singlePremium': { required: true } },
        },
        {
            when: ({ form }) => form.premiumMethod === 'desired',
            components: { 'field.lifeDesign.desiredPayment': { required: true } },
        },
        {
            when: ({ form }) => form.course === 'regular',
            components: {
                'field.lifeDesign.receiptCurrency': { required: true },
                'field.lifeDesign.installments': { required: true },
            },
        },
    ],
} as const satisfies ConditionalPresentationSpec<LifeDesignFacts>;
