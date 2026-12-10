import { createConfigurationCache, resolveTemplateConfiguration, type TemplateLayer, type ResolvedTemplate } from '#framework/configuration';
import { CONFIGURATION_VERSION, TENANTS, PRODUCTS, tenantPath, isTenant, isProduct, type TenantId, type ProductId } from './hierarchy.ts';
import raw from './template-config.json' with {type:'json'};
export const templateDefinitions={
    A101:{ids:['registration-two-column','registration-single-column','registration-tabbed'],sections:['section.contractor','section.insured','section.agent','section.payment','section.productFields']},
    A102:{ids:['confirmation-two-column','confirmation-single-column','confirmation-tabbed'],sections:['section.contractor','section.insured','section.agent','section.payment','section.productDesign']},
    A103:{ids:['completion-centered','completion-wide'],sections:[]},
    A104:{ids:['dashboard-standard','dashboard-compact'],sections:[]},
    A105:{ids:['search-stacked','search-side-filter'],sections:[]}
} as const;
export type TemplateScreenId=keyof typeof templateDefinitions;
const layers=raw as unknown as readonly TemplateLayer[];
const screenIds=Object.keys(templateDefinitions) as TemplateScreenId[];
for(const layer of layers){
    if(layer.tenantId!==undefined&&!isTenant(layer.tenantId)||layer.productId!==undefined&&!isProduct(layer.productId))throw Error('Unknown template scope');
    for(const id of Object.keys(layer.screens))if(!Object.hasOwn(templateDefinitions,id))throw Error('Unknown template screen: '+id);
}
const allowedKeys=new Set(TENANTS.flatMap(t=>PRODUCTS.flatMap(p=>screenIds.map(s=>JSON.stringify([CONFIGURATION_VERSION,t,p,s])))));
const cache=createConfigurationCache<ResolvedTemplate>(key=>allowedKeys.has(key));
export function resolveScreenTemplate(tenantId:TenantId,productId:ProductId,screenId:TemplateScreenId){
    if(!isTenant(tenantId)||!isProduct(productId)||!Object.hasOwn(templateDefinitions,screenId))throw Error('Unknown template scope');
    const def=templateDefinitions[screenId];
    return cache(JSON.stringify([CONFIGURATION_VERSION,tenantId,productId,screenId]),()=>resolveTemplateConfiguration(layers,{tenantId,productId},tenantPath(tenantId),screenId,def.ids[0],def.ids,def.sections));
}
