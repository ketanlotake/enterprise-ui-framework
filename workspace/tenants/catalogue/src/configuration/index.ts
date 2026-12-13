import type { TenantCatalogue, ConfigurationLayer, ProductId } from './contracts.ts';
import { productPolicies } from './product-registry.ts';
import alpha from './tenants/alpha/tenant.ts';
import beta from './tenants/beta/tenant.ts';
import gamma from './tenants/gamma/tenant.ts';
import delta from './tenants/delta/tenant.ts';
import delta01 from './tenants/delta/sub-tenants/delta-01/tenant.ts';
import delta02 from './tenants/delta/sub-tenants/delta-02/tenant.ts';
import delta03 from './tenants/delta/sub-tenants/delta-03/tenant.ts';
import delta04 from './tenants/delta/sub-tenants/delta-04/tenant.ts';
import delta05 from './tenants/delta/sub-tenants/delta-05/tenant.ts';
import delta06 from './tenants/delta/sub-tenants/delta-06/tenant.ts';
import delta07 from './tenants/delta/sub-tenants/delta-07/tenant.ts';
import delta08 from './tenants/delta/sub-tenants/delta-08/tenant.ts';
import delta09 from './tenants/delta/sub-tenants/delta-09/tenant.ts';
import delta10 from './tenants/delta/sub-tenants/delta-10/tenant.ts';
import delta11 from './tenants/delta/sub-tenants/delta-11/tenant.ts';
import delta12 from './tenants/delta/sub-tenants/delta-12/tenant.ts';
import delta13 from './tenants/delta/sub-tenants/delta-13/tenant.ts';
import delta14 from './tenants/delta/sub-tenants/delta-14/tenant.ts';
import delta15 from './tenants/delta/sub-tenants/delta-15/tenant.ts';
import delta16 from './tenants/delta/sub-tenants/delta-16/tenant.ts';
import delta17 from './tenants/delta/sub-tenants/delta-17/tenant.ts';
import delta18 from './tenants/delta/sub-tenants/delta-18/tenant.ts';
import delta19 from './tenants/delta/sub-tenants/delta-19/tenant.ts';
import delta20 from './tenants/delta/sub-tenants/delta-20/tenant.ts';
import delta21 from './tenants/delta/sub-tenants/delta-21/tenant.ts';
import delta22 from './tenants/delta/sub-tenants/delta-22/tenant.ts';
import delta23 from './tenants/delta/sub-tenants/delta-23/tenant.ts';
import delta24 from './tenants/delta/sub-tenants/delta-24/tenant.ts';
import delta25 from './tenants/delta/sub-tenants/delta-25/tenant.ts';
import delta26 from './tenants/delta/sub-tenants/delta-26/tenant.ts';
import delta27 from './tenants/delta/sub-tenants/delta-27/tenant.ts';
import delta28 from './tenants/delta/sub-tenants/delta-28/tenant.ts';
import delta29 from './tenants/delta/sub-tenants/delta-29/tenant.ts';
import delta30 from './tenants/delta/sub-tenants/delta-30/tenant.ts';
import delta31 from './tenants/delta/sub-tenants/delta-31/tenant.ts';
import delta32 from './tenants/delta/sub-tenants/delta-32/tenant.ts';
import {screenMetadata, type ScreenOverride} from '#workspace/screen-metadata';
import {configurationKey} from '#framework/configuration';
import type {TemplatePatch,ComponentPresentation,CompositionOperation} from '#framework/configuration';

export const tenantCatalogue={version:'v1',products:productPolicies,tenants:{
        "alpha":alpha,
        "beta":beta,
        "gamma":gamma,
        "delta":delta,
        "delta-01":delta01,
        "delta-02":delta02,
        "delta-03":delta03,
        "delta-04":delta04,
        "delta-05":delta05,
        "delta-06":delta06,
        "delta-07":delta07,
        "delta-08":delta08,
        "delta-09":delta09,
        "delta-10":delta10,
        "delta-11":delta11,
        "delta-12":delta12,
        "delta-13":delta13,
        "delta-14":delta14,
        "delta-15":delta15,
        "delta-16":delta16,
        "delta-17":delta17,
        "delta-18":delta18,
        "delta-19":delta19,
        "delta-20":delta20,
        "delta-21":delta21,
        "delta-22":delta22,
        "delta-23":delta23,
        "delta-24":delta24,
        "delta-25":delta25,
        "delta-26":delta26,
        "delta-27":delta27,
        "delta-28":delta28,
        "delta-29":delta29,
        "delta-30":delta30,
        "delta-31":delta31,
        "delta-32":delta32
    }} as const satisfies TenantCatalogue;

/** Derived compatibility view for compiler/diagnostics; author patches only in owning screen metadata. */
type Layer={tenantId?:string;productId?:ProductId;templates:Record<string,TemplatePatch>;components:Record<string,ComponentPresentation>;composition:Record<string,readonly CompositionOperation[]>};
const layers=new Map<string,Layer>();
function getLayer(tenantId?:string,productId?:ProductId){
    const key=configurationKey(tenantId,productId);
    let layer=layers.get(key);
    if(!layer){layer={...(tenantId?{tenantId}:{}),...(productId?{productId}:{}),templates:{},components:{},composition:{}};layers.set(key,layer);}
    return layer;
}
const common=getLayer();
for(const [id,screen] of Object.entries(screenMetadata)){
    common.templates[id]={templateId:screen.templates[0]};
    const seen=new Set<string>();
    for(const patch of screen.overrides as readonly ScreenOverride[]){
        const scopeKey=configurationKey(patch.tenantId,patch.productId);
        if(seen.has(scopeKey))throw Error('Duplicate screen override: '+id+'/'+scopeKey);
        seen.add(scopeKey);
        const layer=getLayer(patch.tenantId,patch.productId as ProductId|undefined);
        if(patch.template)layer.templates[id]=patch.template;
        if(patch.components)for(const [local,value] of Object.entries(patch.components))if(value)layer.components[id+'.'+local]=value;
        if(patch.composition)layer.composition[id]=patch.composition;
    }
}
export const configurationLayers=Object.freeze([...layers.values()].map(layer=>Object.freeze(layer))) as readonly ConfigurationLayer[];
