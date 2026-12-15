import type { ApplicationInput } from '@company/data-access';
import { lifeFields } from '../../../registry/life-model.ts';

export function lifeDesignSummary(
    data: Readonly<ApplicationInput>,
): readonly (readonly [string, string, string?])[] {
    const d = data.lifeDesign;
    if (!d) return [];
    function row(name: keyof typeof lifeFields, value: string, label?: string) {
        const field = lifeFields[name];
        return [
            label ?? field.label,
            field.options?.find(([key]) => key === value)?.[1] ?? value,
            field.name,
        ] as const;
    }
    return [
        row('referenceDate', d.referenceDate),
        row('course', d.course),
        row('currency', d.currency, 'Currency'),
        row('guaranteePeriod', d.guaranteePeriod, 'Guarantee period'),
        row('rider', d.rider, 'Premium rider'),
        row('premiumMethod', d.premiumMethod),
        row('accumulationRate', d.accumulationRate ? d.accumulationRate + '%' : 'Not provided'),
        ...(d.premiumMethod === 'direct'
            ? [row('singlePremium', (d.singlePremium ?? '') + ' ' + d.currency)]
            : []),
        ...(d.currency !== 'JPY' ? [row('exchangeRate', (d.exchangeRate ?? '') + ' JPY')] : []),
        ...(d.currency === 'AUD' && d.crossRate
            ? [row('crossRate', '1 AUD = ' + d.crossRate + ' USD', 'Cross rate')]
            : []),
        ...(d.course === 'regular'
            ? [
                  row('receiptCurrency', d.receiptCurrency ?? '', 'Receipt currency'),
                  row('installments', d.installments ?? '', 'Receipt installments'),
              ]
            : []),
        ...(d.premiumMethod === 'desired' ? [row('desiredPayment', d.desiredPayment ?? '')] : []),
    ];
}
