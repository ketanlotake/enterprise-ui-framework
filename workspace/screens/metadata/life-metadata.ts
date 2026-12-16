/** Shared data-only Life field identities and labels, usable by configuration and UI. */
export const lifeDesignFields = [
    'referenceDate',
    'course',
    'currency',
    'guaranteePeriod',
    'rider',
    'premiumMethod',
    'accumulationRate',
    'singlePremium',
    'exchangeRate',
    'crossRate',
    'receiptCurrency',
    'installments',
    'desiredPayment',
] as const;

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
