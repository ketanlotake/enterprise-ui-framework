"use client";
import { HealthCoverage, healthCoverageOptions } from '@company/health';
import { createProductHost } from './shared';
export const healthHost = createProductHost('health', HealthCoverage, healthCoverageOptions, 'Health insurance application', 'Health insurance coverage');
export default healthHost.ProductHost;
