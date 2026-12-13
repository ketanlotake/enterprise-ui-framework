import { indexScopedLayers, type ComponentLayer, type TemplateLayer } from '#framework/configuration';
import { tenantCatalogue,configurationLayers } from './index.ts';
import type { ConfigurationLayer } from './contracts.ts';
const layers:readonly ConfigurationLayer[]=configurationLayers;
export const componentLayers:readonly ComponentLayer[]=Object.freeze(layers.flatMap(layer=>layer.components?[Object.freeze({tenantId:layer.tenantId,productId:layer.productId,components:layer.components as ComponentLayer['components']})]:[]));
export const templateLayers:readonly TemplateLayer[]=Object.freeze(layers.flatMap(layer=>layer.templates?[Object.freeze({tenantId:layer.tenantId,productId:layer.productId,screens:layer.templates})]:[]));
export const componentIndex=indexScopedLayers(componentLayers);
export const templateIndex=indexScopedLayers(templateLayers);
export const catalogue=tenantCatalogue;

export const compositionIndex=indexScopedLayers(layers.flatMap(layer=>layer.composition?[Object.freeze({tenantId:layer.tenantId,productId:layer.productId,composition:layer.composition})]:[]));

/** Index each screen independently; normal page resolution never merges another screen's patches. */
import { screenMetadata, type ScreenOverride } from '#workspace/screen-metadata';
import type { TemplateScreenId } from './contracts.ts';
function screenIndexes(id:TemplateScreenId){
    const screen=screenMetadata[id];
    const patches=screen.overrides as readonly ScreenOverride[];
    const components:ComponentLayer[]=patches.flatMap(p=>p.components?[{tenantId:p.tenantId,productId:p.productId,components:Object.fromEntries(Object.entries(p.components).filter(([,v])=>v!==undefined).map(([local,v])=>[id+'.'+local,v])) as ComponentLayer['components']}]:[]);
    const templates:TemplateLayer[]=[{screens:{[id]:{templateId:screen.templates[0]}}},...patches.flatMap(p=>p.template?[{tenantId:p.tenantId,productId:p.productId,screens:{[id]:p.template}}]:[])];
    const compositions=patches.flatMap(p=>p.composition?[{tenantId:p.tenantId,productId:p.productId,operations:p.composition}]:[]);
    return Object.freeze({components:indexScopedLayers(components),templates:indexScopedLayers(templates),composition:indexScopedLayers(compositions)});
}
const perScreen=new Map<TemplateScreenId,ReturnType<typeof screenIndexes>>();
export function configurationForScreen(id:TemplateScreenId){
    let index=perScreen.get(id);
    if(!index){index=screenIndexes(id);perScreen.set(id,index);}
    return index;
}
