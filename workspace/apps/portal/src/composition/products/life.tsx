'use client';
import {
    lifeCoverageLabel,
    lifeDesignDefaults,
    lifeApplicationIssues,
} from '@workspace/shared-life';
import { LifeProductDesign } from '@company/life';
import { lifeDesignSummary } from '@workspace/life-review';
import { createProductUiProvider } from './product-ui-provider';
export const lifeUi = createProductUiProvider({
    id: 'life',
    title: 'Life insurance application',
    coverageTitle: 'Life insurance coverage',
    coverageLabel: lifeCoverageLabel,
    design: {
        input: {
            Component: LifeProductDesign,
        },
        review: { label: 'Product Design Details', rows: lifeDesignSummary },
    },
    defaults: { lifeDesign: lifeDesignDefaults },
    validate: lifeApplicationIssues,
});
export default lifeUi.ProductUiProvider;
