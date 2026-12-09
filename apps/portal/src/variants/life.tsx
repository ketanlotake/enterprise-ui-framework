"use client";
import { LifeCoverage, lifeCoverageOptions } from '@company/life';
import { createProductHost } from './shared';
export const lifeHost = createProductHost('life', LifeCoverage, lifeCoverageOptions, 'Life insurance application', 'Life insurance coverage');
export default lifeHost.ProductHost;
