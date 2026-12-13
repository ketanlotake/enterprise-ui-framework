'use client';
// Input: Health product UI and supported coverage renderer overrides.
// Flow: Register the default and Delta-20 coverage renderers with createProductHost.
// Output: Health host and its default React component.

import { HealthCoverage, healthCoverageLabel } from '@company/health';
import { createProductHost } from './shared';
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
