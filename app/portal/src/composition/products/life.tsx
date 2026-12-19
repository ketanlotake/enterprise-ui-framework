'use client';
import {
    lifeCoverageLabel,
    lifeDesignDefaults,
    lifeApplicationIssues,
} from '#app/products/life/client/model.ts';
import { LifeProductDesign } from '#app/screens/application/A101-information-registration/client/products/life.tsx';
import { lifeDesignSummary } from '#app/screens/application/A102-confirmation/client/products/life.ts';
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
