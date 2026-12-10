import { createConfigurationCache, type ComponentConfiguration } from '#framework/configuration';
import { tenantPath, CONFIGURATION_VERSION, isTenant, isProduct } from './scope.ts';
import { resolveTenantPolicy, policyCacheStats } from './hierarchy.ts';
import { resolvePresentation, componentCacheStats } from './component-configuration.ts';
import { resolveScreenTemplate, templateCacheStats, templateDefinitions } from './template-configuration.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import type { ApplicationConfiguration, ConfigurationScope, PageConfiguration } from './snapshot.ts';
const pages=createConfigurationCache<PageConfiguration>(()=>true,512);
const applications=createConfigurationCache<ApplicationConfiguration>(()=>true,128);
function validate(scope:ConfigurationScope){if(!isTenant(scope.tenantId)||!isProduct(scope.productId))throw Error('Unknown configuration scope');}
function scopedComponents(scope:ConfigurationScope,ids:readonly string[]):ComponentConfiguration{
    // Plain objects (not null-prototype records) are safe for Next RSC serialization.
    const components=resolvePresentation(scope.tenantId,scope.productId);
    return Object.freeze(Object.fromEntries(Object.entries(components).filter(([id])=>ids.includes(id.split('.')[0]!))));
}
export function resolvePageConfiguration(scope:ConfigurationScope,screenId:TemplateScreenId){
    validate(scope);if(!Object.hasOwn(templateDefinitions,screenId))throw Error('Unknown screen');
    const {tenantId,productId}=scope;
    return pages(JSON.stringify([CONFIGURATION_VERSION,tenantId,productId,screenId]),()=>Object.freeze({
        scope:Object.freeze({tenantId,productId}),screenId,components:scopedComponents(scope,[screenId]),template:resolveScreenTemplate(tenantId,productId,screenId)
    }));
}
export function resolveApplicationConfiguration(scope:ConfigurationScope){
    validate(scope);const {tenantId,productId}=scope;
    return applications(JSON.stringify([CONFIGURATION_VERSION,tenantId,productId]),()=>{
        const config=Object.freeze({scope:Object.freeze({tenantId,productId}),ancestry:tenantPath(tenantId),policy:resolveTenantPolicy(tenantId,productId),
            components:scopedComponents(scope,['A101','A102','A103']),templates:Object.freeze({A101:resolveScreenTemplate(tenantId,productId,'A101'),A102:resolveScreenTemplate(tenantId,productId,'A102'),A103:resolveScreenTemplate(tenantId,productId,'A103')})});
        return config;
    });
}
export function configurationStats(){return Object.freeze({pages:pages.stats(),applications:applications.stats(),policies:policyCacheStats(),components:componentCacheStats(),templates:templateCacheStats()});}
