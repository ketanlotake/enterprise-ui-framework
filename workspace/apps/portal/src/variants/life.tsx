"use client";
import { LifeCoverage, lifeCoverageLabel, lifeDesignSummary, lifeDesignDefaults } from '@company/life';
import { createProductHost } from './shared';
export const lifeHost = createProductHost('life', LifeCoverage, 'Life insurance application', 'Life insurance coverage', lifeCoverageLabel, [], lifeDesignSummary, { lifeDesign: lifeDesignDefaults });
export default lifeHost.ProductHost;
