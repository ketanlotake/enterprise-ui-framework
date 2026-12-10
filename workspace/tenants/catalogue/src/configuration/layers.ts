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
