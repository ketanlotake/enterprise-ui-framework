import { createConfigurationCache, configurationKey, resolveComponentConfiguration, selectScopedLayers, type ComponentConfiguration } from '#framework/configuration';
import { CONFIGURATION_VERSION, tenantPath, isTenant, isProduct, type TenantId, type ProductId } from './scope.ts';
import { componentIndex as index } from './configuration/layers.ts';
const cache=createConfigurationCache<ComponentConfiguration>(()=>true,128);
export const componentCacheStats=cache.stats;
export function resolvePresentation(tenantId:TenantId,productId:ProductId){
    if(!isTenant(tenantId)||!isProduct(productId))throw Error('Unknown configuration scope');
    const scope={tenantId,productId};
    return cache(configurationKey(CONFIGURATION_VERSION,tenantId,productId),()=>{
        const ancestry=tenantPath(tenantId);
        return resolveComponentConfiguration(selectScopedLayers(index,scope,ancestry),scope,ancestry);
    });
}
