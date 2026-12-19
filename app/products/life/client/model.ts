import type { FieldIssue } from '#framework/configuration/index.ts';
import type { ApplicationInput, LifeDesign } from '#app/data-access/index.ts';
const labels: Readonly<Record<string, string>> = Object.freeze({
    '10m': '¥10 million',
    '20m': '¥20 million',
});
export const lifeCoverageLabel = (value: string) => labels[value] ?? value;
export const lifeDesignDefaults: Readonly<LifeDesign> = Object.freeze({
    referenceDate: '',
    course: '',
    currency: '',
    guaranteePeriod: '',
    rider: '',
    premiumMethod: '',
    accumulationRate: '',
    singlePremium: '',
    exchangeRate: '',
    crossRate: '',
    receiptCurrency: '',
    installments: '',
    desiredPayment: '',
});

/** Product-owned presence validation; the common workflow delegates to this hook. */
export function lifeApplicationIssues(data: Readonly<ApplicationInput>): readonly FieldIssue[] {
    return data.lifeDesign
        ? []
        : [{ path: ['lifeDesign', 'referenceDate'], message: 'Complete product design' }];
}
