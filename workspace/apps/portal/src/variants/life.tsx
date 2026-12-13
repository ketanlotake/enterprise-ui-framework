'use client';
// Input: Life product components, validation and defaults.
// Flow: Register the life UI definition with createProductHost.
// Output: Life host and its default React component.

import {
    LifeCoverage,
    lifeCoverageLabel,
    lifeDesignSummary,
    lifeDesignDefaults,
    LifeProductDesign,
    lifeApplicationIssues,
} from '@company/life';
import { createProductHost } from './shared';
export const lifeHost = createProductHost({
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
export default lifeHost.ProductHost;
