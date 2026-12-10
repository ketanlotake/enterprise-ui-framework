"use client";
import { LifeCoverage, lifeCoverageLabel } from '@company/life';
import { createProductHost } from './shared';
export const lifeHost = createProductHost('life', LifeCoverage, 'Life insurance application', 'Life insurance coverage', lifeCoverageLabel);
export default lifeHost.ProductHost;
