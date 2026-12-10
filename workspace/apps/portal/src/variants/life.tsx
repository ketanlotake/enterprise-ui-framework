"use client";
import { LifeCoverage, lifeCoverageLabel, lifeDesignSummary, lifeDesignDefaults, LifeProductDesign, lifeApplicationIssues } from '@company/life';
import { createProductHost } from './shared';
export const lifeHost=createProductHost({
    id:'life',title:'Life insurance application',coverageTitle:'Life insurance coverage',coverageLabel:lifeCoverageLabel,
    coverageRenderers:{'coverage.life':LifeCoverage},
    registrationRenderers:{'life.productFields':{label:'Product Design',labelConfigId:'section.productDesign',Component:LifeProductDesign}},
    reviewRenderers:{'life.productDesign':{label:'Product Design Details',registrationSection:'section.productFields',rows:lifeDesignSummary}},
    defaults:{lifeDesign:lifeDesignDefaults},validate:lifeApplicationIssues
});
export default lifeHost.ProductHost;
