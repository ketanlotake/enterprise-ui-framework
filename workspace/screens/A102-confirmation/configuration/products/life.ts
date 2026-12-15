import { lifePolicyFields } from '../../../registry/life-policy-fields.ts';
export default [
    {
        when: { productId: 'life' },
        apply: {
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
] as const;
