'use client';
import { HealthCoverage, healthCoverageLabel } from '@company/health';
import { createProductHost } from './product-host';
// Example of a branch+product-specific component; shares the base field contract.
function Delta20HealthCoverage({ options }: { options: readonly string[] }) {
    return (
        <>
            <p>Delta 20 premium plan information</p>
            <HealthCoverage options={options} />
        </>
    );
}
export const healthHost = createProductHost({
    id: 'health',
    title: 'Health insurance application',
    coverageTitle: 'Health insurance coverage',
    coverageLabel: healthCoverageLabel,
    Coverage: HealthCoverage,
    coverageVariants: { 'coverage.health.delta20': Delta20HealthCoverage },
});
export default healthHost.ProductHost;
