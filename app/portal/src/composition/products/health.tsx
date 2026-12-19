'use client';
import {
    Delta20HealthCoverage,
    healthCoverageLabel,
} from '#app/screens/application/A101-information-registration/client/products/health.tsx';
import { createProductUiProvider } from './product-ui-provider';
export const healthUi = createProductUiProvider({
    id: 'health',
    title: 'Health insurance application',
    coverageTitle: 'Health insurance coverage',
    coverageLabel: healthCoverageLabel,
    coverageVariants: { 'coverage.health.delta20': Delta20HealthCoverage },
});
export default healthUi.ProductUiProvider;
