"use client";
import { LifeCoverage } from '@company/life';
import { createProductHost } from './shared';
export const lifeHost = createProductHost('life', LifeCoverage, 'Life insurance application', 'Life insurance coverage');
export default lifeHost.ProductHost;
