import type { ComposedSection, CompositionOperation } from '#framework/configuration';
import { applicationMetadata, type ScreenComposition } from '#workspace/screen-metadata';
import type { ProductDefinition } from './product-contract.ts';
type Metadata=typeof applicationMetadata;
export type CompositionScreenId={ [S in keyof Metadata]: NonNullable<Metadata[S]['composition']> extends never?never:S }[keyof Metadata];
export const compositionDefinitions=Object.freeze(Object.fromEntries(Object.entries(applicationMetadata).filter(([,m])=>m.composition!==undefined).map(([id,m])=>[id,m.composition]))) as Readonly<Record<CompositionScreenId,ScreenComposition>>;
export type CompositionSettings=Readonly<Partial<Record<CompositionScreenId,readonly CompositionOperation[]>>>;
export type ApplicationComposition=Readonly<Record<CompositionScreenId,readonly ComposedSection[]>>;
/** Product capabilities fill only slots declared by the owning screen. */
export function standardProductComposition(productId:string,product:ProductDefinition,screen:CompositionScreenId){
    const def=compositionDefinitions[screen];
    const registry:Record<string,readonly string[]>={...def.registry};
    const sections:ComposedSection[]=[...def.base];
    const required:string[]=[...def.requiredSections];
    if(product.design&&def.designSlot){
        const {id,rendererSuffix}=def.designSlot,renderer=productId+rendererSuffix;
        registry[id]=[renderer];sections.push({id,renderer});required.push(id);
    }
    const coverage=def.coverage.kind==='product'?'coverage.'+productId:def.coverage.renderer;
    registry.coverage=def.coverage.kind==='product'?[coverage,...(product.coverageVariants??[])]:[coverage];
    sections.push({id:'coverage',renderer:coverage});
    return {registry,base:sections,requiredSections:required};
}
