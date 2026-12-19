'use client';
import { StandardCoverage } from '#app/processes/application/model.tsx';
const labels: Readonly<Record<string, string>> = Object.freeze({
    standard: 'Standard',
    premium: 'Premium',
});
export const healthCoverageLabel = (value: string) => labels[value] ?? value;

// Example of a branch+product-specific component; shares the base field contract.
export function Delta20HealthCoverage({ options }: { options: readonly string[] }) {
    return (
        <>
            <p>Delta 20 premium plan information</p>
            <StandardCoverage options={options} label={healthCoverageLabel} />
        </>
    );
}
