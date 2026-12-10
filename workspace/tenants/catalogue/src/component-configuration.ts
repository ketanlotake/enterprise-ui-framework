import { createConfigurationCache, resolveComponentConfiguration, type ComponentConfiguration, type ComponentLayer } from '#framework/configuration';
import { CONFIGURATION_VERSION, TENANTS, PRODUCTS, tenantPath, type TenantId, type ProductId } from './hierarchy.ts';
/** Demo presentation overrides; business options remain in the existing policy catalogue. */
export const componentLayers: readonly ComponentLayer[] = [
    { productId:'life', components:{ 'A101.section.productDesign':{label:'Product Design'} } },
    { tenantId:'delta', components:{ 'A101.field.agentCode':{label:'Advisor code'}, 'A102.section.agent':{label:'Advisor Information'} } },
    { tenantId:'delta', productId:'life', components:{ 'A101.section.productDesign':{label:'Life Product Setup'} } },
    { tenantId:'delta-12', productId:'life', components:{
        'A101.field.lifeDesign.currency':{label:'Contract currency'},
        'A101.section.productDesign':{label:'Policy Design'},
        'A102.section.productDesign':{label:'Policy Design Details'}
    } }
];
const keys=new Set(TENANTS.flatMap(t=>PRODUCTS.map(p=>JSON.stringify([CONFIGURATION_VERSION,t,p]))));
const cache=createConfigurationCache<ComponentConfiguration>(key=>keys.has(key));
export function resolvePresentation(tenantId:TenantId, productId:ProductId) {
    return cache(JSON.stringify([CONFIGURATION_VERSION,tenantId,productId]),()=>resolveComponentConfiguration(componentLayers,{tenantId,productId},tenantPath(tenantId)));
}
