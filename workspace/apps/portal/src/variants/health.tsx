"use client";
import { HealthCoverage, healthCoverageLabel } from '@company/health';
import { createProductHost } from './shared';
// Example of a branch+product-specific component; shares the base field contract.
function Delta20HealthCoverage({ options }: { options: readonly string[] }) {
    return <><p>Delta 20 premium plan information</p><HealthCoverage options={options}/></>;
}
export const healthHost = createProductHost('health', HealthCoverage, 'Health insurance application', 'Health insurance coverage', healthCoverageLabel, [
    { tenantId: 'delta-20', productId: 'health', value: Delta20HealthCoverage }
]);
export default healthHost.ProductHost;
