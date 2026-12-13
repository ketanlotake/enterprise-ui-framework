'use client';
import {
    LifeCoverage,
    lifeCoverageLabel,
    lifeDesignSummary,
    lifeDesignDefaults,
    LifeProductDesign,
    lifeApplicationIssues,
} from '@company/life';
import { createProductUiProvider } from './product-ui-provider';
export const lifeUi = createProductUiProvider({
    id: 'life',
    title: 'Life insurance application',
    coverageTitle: 'Life insurance coverage',
    coverageLabel: lifeCoverageLabel,
    Coverage: LifeCoverage,
    design: {
        input: {
            label: 'Product Design',
            labelConfigId: 'section.productDesign',
            Component: LifeProductDesign,
        },
        review: { label: 'Product Design Details', rows: lifeDesignSummary },
    },
    defaults: { lifeDesign: lifeDesignDefaults },
    validate: lifeApplicationIssues,
});
export default lifeUi.ProductUiProvider;
