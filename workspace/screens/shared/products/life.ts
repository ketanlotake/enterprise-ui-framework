import type { FieldIssue } from '@framework/configuration';
import type { ApplicationInput, LifeDesign } from '@company/data-access';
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
export const courseOptions = [
    ['regular', 'Regular payment course'],
    ['optional', 'Optional receipt course'],
    ['accumulation', 'Accumulation increase course'],
] as const;
export const currencyOptions = [
    ['USD', 'US dollar (USD)'],
    ['AUD', 'Australian dollar (AUD)'],
    ['JPY', 'Japanese yen (JPY)'],
] as const;
export const guaranteeOptions = [
    ['5', '5 years — rate reset'],
    ['10', '10 years — rate reset'],
    ['20', '20 years — rate reset'],
    ['lifetime', 'Lifetime — no rate reset'],
] as const;
export const riderOptions = [
    ['none', 'No rider — selected currency'],
    ['yen', 'JPY premium payment rider'],
    ['foreign', 'Foreign currency payment rider (different from policy currency)'],
] as const;
export const methodOptions = [
    ['direct', 'Enter premium directly'],
    ['desired', 'Calculate premium from desired amount per payment'],
] as const;
export const receiptOptions = [
    ['JPY', 'Japanese yen'],
    ['foreign', 'Foreign currency'],
] as const;
export type Choice = readonly (readonly [string, string])[];

/** Product-owned presence validation; the common workflow delegates to this hook. */
export function lifeApplicationIssues(data: Readonly<ApplicationInput>): readonly FieldIssue[] {
    return data.lifeDesign
        ? []
        : [{ path: ['lifeDesign', 'referenceDate'], message: 'Complete product design' }];
}
