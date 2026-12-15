import { lifePolicyFields } from '../../../registry/life-model.ts';
import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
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
} as const satisfies ScreenRule;
