import { resolveComposition, selectScopedLayers, type CompositionRegistry, type CompositionOperation } from '#framework/configuration';
import { compositionDefinitions, type ApplicationComposition, type CompositionScreenId } from './composition-contracts.ts';
import { getProductDefinition } from './product-registry.ts';
import { compositionIndex } from './layers.ts';
/** Common → registered product → each ancestor tenant/tenant+product in order. */
export function resolveApplicationComposition(scope:{tenantId:string;productId:string},ancestry:readonly string[]):ApplicationComposition{
    const product=getProductDefinition(scope.productId);
    const layers=selectScopedLayers(compositionIndex,scope,ancestry);
    function resolve(screen:CompositionScreenId){
        const def=compositionDefinitions[screen],extension=product.screens[screen];
        const registry:Record<string,readonly string[]>=Object.create(null);
        for(const source of [def.registry,extension.registry] as readonly CompositionRegistry[]){
            for(const [id,renderers] of Object.entries(source))registry[id]=[...new Set([...(registry[id]??[]),...renderers])];
        }
        const common=layers.filter(layer=>!layer.tenantId&&!layer.productId).flatMap<CompositionOperation>(layer=>layer.composition[screen]??[]);
        const overrides=layers.filter(layer=>layer.tenantId||layer.productId).flatMap<CompositionOperation>(layer=>layer.composition[screen]??[]);
        return resolveComposition(registry,def.base,[...common,...extension.operations,...overrides],[...def.requiredSections,...extension.requiredSections]);
    }
    return Object.freeze({A101:resolve('A101'),A102:resolve('A102')});
}
