import { createConfigurationCache, resolveTemplateConfiguration, selectScopedLayers, type TemplateLayer, type ResolvedTemplate } from '#framework/configuration';
import { CONFIGURATION_VERSION, tenantPath, isTenant, isProduct, type TenantId, type ProductId } from './scope.ts';
import { templateDefinitions, type TemplateScreenId } from './configuration/contracts.ts';
import raw from './configuration-index.json' with {type:'json'};
export {templateDefinitions,type TemplateScreenId};
const index=raw.templates as unknown as Readonly<Record<string,TemplateLayer>>;
const cache=createConfigurationCache<ResolvedTemplate>(()=>true,512);
export const templateCacheStats=cache.stats;
export function resolveScreenTemplate(tenantId:TenantId,productId:ProductId,screenId:TemplateScreenId){
    if(!isTenant(tenantId)||!isProduct(productId)||!Object.hasOwn(templateDefinitions,screenId))throw Error('Unknown template scope');
    const def=templateDefinitions[screenId],scope={tenantId,productId};
    return cache(JSON.stringify([CONFIGURATION_VERSION,tenantId,productId,screenId]),()=>{
        const ancestry=tenantPath(tenantId);
        return resolveTemplateConfiguration(selectScopedLayers(index,scope,ancestry),scope,ancestry,screenId,def.ids[0],def.ids,def.sections);
    });
}
