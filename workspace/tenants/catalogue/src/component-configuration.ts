import { createConfigurationCache, resolveComponentConfiguration, selectScopedLayers, type ComponentConfiguration, type ComponentLayer } from '#framework/configuration';
import { CONFIGURATION_VERSION, tenantPath, isTenant, isProduct, type TenantId, type ProductId } from './scope.ts';
import raw from './configuration-index.json' with {type:'json'};
const index=raw.components as unknown as Readonly<Record<string,ComponentLayer>>;
const cache=createConfigurationCache<ComponentConfiguration>(()=>true,128);
export const componentCacheStats=cache.stats;
export function resolvePresentation(tenantId:TenantId,productId:ProductId){
    if(!isTenant(tenantId)||!isProduct(productId))throw Error('Unknown configuration scope');
    const scope={tenantId,productId};
    return cache(JSON.stringify([CONFIGURATION_VERSION,tenantId,productId]),()=>{
        const ancestry=tenantPath(tenantId);
        return resolveComponentConfiguration(selectScopedLayers(index,scope,ancestry),scope,ancestry);
    });
}
