import type { ApplicationInput } from '#app/data-access/index.ts';
import {
    courseOptions,
    currencyOptions,
    guaranteeOptions,
    riderOptions,
    methodOptions,
    receiptOptions,
    type Choice,
} from '#app/products/life/metadata.ts';
export function lifeDesignSummary(
    data: Readonly<ApplicationInput>,
): readonly (readonly [string, string, string?])[] {
    const d = data.lifeDesign;
    if (!d) return [];
    const label = (choices: Choice, value: string) =>
        choices.find(([key]) => key === value)?.[1] ?? value;
    return [
        ['Premium effective date', d.referenceDate, 'lifeDesign.referenceDate'],
        ['Course', label(courseOptions, d.course), 'lifeDesign.course'],
        ['Currency', label(currencyOptions, d.currency), 'lifeDesign.currency'],
        [
            'Guarantee period',
            label(guaranteeOptions, d.guaranteePeriod),
            'lifeDesign.guaranteePeriod',
        ],
        ['Premium rider', label(riderOptions, d.rider), 'lifeDesign.rider'],
        ['Premium input method', label(methodOptions, d.premiumMethod), 'lifeDesign.premiumMethod'],
        [
            'Accumulation interest rate',
            d.accumulationRate ? d.accumulationRate + '%' : 'Not provided',
            'lifeDesign.accumulationRate',
        ],
        ...(d.premiumMethod === 'direct'
            ? [
                  [
                      'Single-payment premium',
                      (d.singlePremium ?? '') + ' ' + d.currency,
                      'lifeDesign.singlePremium',
                  ] as const,
              ]
            : []),
        ...(d.currency !== 'JPY'
            ? [
                  [
                      'Foreign exchange rate',
                      (d.exchangeRate ?? '') + ' JPY',
                      'lifeDesign.exchangeRate',
                  ] as const,
              ]
            : []),
        ...(d.currency === 'AUD' && d.crossRate
            ? [['Cross rate', '1 AUD = ' + d.crossRate + ' USD', 'lifeDesign.crossRate'] as const]
            : []),
        ...(d.course === 'regular'
            ? ([
                  [
                      'Receipt currency',
                      label(receiptOptions, d.receiptCurrency ?? ''),
                      'lifeDesign.receiptCurrency',
                  ],
                  ['Receipt installments', d.installments ?? '', 'lifeDesign.installments'],
              ] as const)
            : []),
        ...(d.premiumMethod === 'desired'
            ? [
                  [
                      'Desired amount per payment',
                      d.desiredPayment ?? '',
                      'lifeDesign.desiredPayment',
                  ] as const,
              ]
            : []),
    ];
}
