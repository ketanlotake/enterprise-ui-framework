'use client';
const labels: Readonly<Record<string, string>> = Object.freeze({
    standard: 'Standard',
    premium: 'Premium',
});
export const healthCoverageLabel = (value: string) => labels[value] ?? value;
