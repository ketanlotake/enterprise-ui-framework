"use client";
import { LifeCoverage, lifeCoverageLabel, lifeDesignSummary } from '@company/life';
import { createProductHost } from './shared';
export const lifeHost = createProductHost('life', LifeCoverage, 'Life insurance application', 'Life insurance coverage', lifeCoverageLabel, [], lifeDesignSummary);
export default lifeHost.ProductHost;
