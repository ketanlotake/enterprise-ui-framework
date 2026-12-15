'use client';
import { Delta20HealthCoverage, healthCoverageLabel } from '@company/health';
import { createProductUiProvider } from './product-ui-provider';
export const healthUi = createProductUiProvider({
    id: 'health',
    title: 'Health insurance application',
    coverageTitle: 'Health insurance coverage',
    coverageLabel: healthCoverageLabel,
    coverageVariants: { 'coverage.health.delta20': Delta20HealthCoverage },
});
export default healthUi.ProductUiProvider;
