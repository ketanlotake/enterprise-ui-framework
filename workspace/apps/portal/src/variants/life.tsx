"use client";
import { LifeCoverage, lifeCoverageLabel, lifeDesignSummary, lifeDesignDefaults, LifeProductDesign } from '@company/life';
import { createProductHost } from './shared';
export const lifeHost = createProductHost('life', { 'coverage.life': LifeCoverage }, 'Life insurance application', 'Life insurance coverage', lifeCoverageLabel, lifeDesignSummary, { lifeDesign: lifeDesignDefaults }, LifeProductDesign);
export default lifeHost.ProductHost;
