import { createConfigurationCache, resolveComponentConfiguration, type ComponentConfiguration, type ComponentLayer } from '#framework/configuration';
import { CONFIGURATION_VERSION, TENANTS, PRODUCTS, tenantPath, type TenantId, type ProductId } from './hierarchy.ts';
import raw from './component-config.json' with { type:'json' };
const componentLayers=raw as unknown as readonly ComponentLayer[];
const keys=new Set(TENANTS.flatMap(t=>PRODUCTS.map(p=>JSON.stringify([CONFIGURATION_VERSION,t,p]))));
const cache=createConfigurationCache<ComponentConfiguration>(key=>keys.has(key));
export function resolvePresentation(tenantId:TenantId, productId:ProductId) {
    return cache(JSON.stringify([CONFIGURATION_VERSION,tenantId,productId]),()=>resolveComponentConfiguration(componentLayers,{tenantId,productId},tenantPath(tenantId)));
}
