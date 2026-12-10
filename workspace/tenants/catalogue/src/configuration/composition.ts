import { resolveComposition, selectScopedLayers, type CompositionRegistry, type CompositionOperation } from '#framework/configuration';
import { compositionDefinitions, type ApplicationComposition, type CompositionScreenId } from './composition-contracts.ts';
import { compositionIndex } from './layers.ts';
const productCompatibility:Readonly<Record<string,readonly string[]>>=Object.freeze({
    'life.productFields':['life'],'life.productDesign':['life'],'coverage.life':['life'],
    'coverage.health':['health'],'coverage.health.delta20':['health']
});
/** All structural layers use the same root-to-leaf ordering as templates and presentation. */
export function resolveApplicationComposition(scope:{tenantId:string;productId:string},ancestry:readonly string[]):ApplicationComposition{
    const layers=selectScopedLayers(compositionIndex,scope,ancestry);
    function resolve(screen:CompositionScreenId){
        const def=compositionDefinitions[screen];
        const registry:CompositionRegistry=Object.fromEntries(Object.entries(def.registry).map(([id,renderers])=>[
            id,renderers.filter(renderer=>!Object.hasOwn(productCompatibility,renderer)||productCompatibility[renderer]!.includes(scope.productId))
        ]));
        const required=['section.contractor','section.insured','section.agent','section.payment','coverage'];
        if(scope.productId==='life')required.push(screen==='A101'?'section.productFields':'section.productDesign');
        return resolveComposition(registry,def.base,layers.flatMap<CompositionOperation>(layer=>layer.composition[screen]??[]),required);
    }
    return Object.freeze({A101:resolve('A101'),A102:resolve('A102')});
}
