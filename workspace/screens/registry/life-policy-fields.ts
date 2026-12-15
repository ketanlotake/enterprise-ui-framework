import type { ConfiguredSummaryField } from '#framework/configuration';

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
} as const;
