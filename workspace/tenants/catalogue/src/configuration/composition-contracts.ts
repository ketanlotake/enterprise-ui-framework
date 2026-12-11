import type { ComposedSection, CompositionRegistry } from '#framework/configuration';
import type { ProductDefinition } from './product-contract.ts';
import type { ProductId, ProductCoverageVariant } from './product-registry.ts';
const common={
    'section.contractor':['contractor'],
    'section.insured':['insured'],
    'section.agent':['agent'],
    'section.payment':['payment']
} as const;
const base=[
    {id:'section.contractor',renderer:'contractor'},
    {id:'section.insured',renderer:'insured'},
    {id:'section.agent',renderer:'agent'},
    {id:'section.payment',renderer:'payment'}
] as const satisfies readonly ComposedSection[];
const requiredSections=[...base.map(section=>section.id),'coverage'] as const;
/** Shared workflow defines the standard structure once. */
export const compositionDefinitions={
    A101:{registry:common,base,requiredSections},
    A102:{registry:{...common,coverage:['coverage.summary']},base:[...base,{id:'coverage',renderer:'coverage.summary'}],requiredSections}
} as const satisfies Record<string,{registry:CompositionRegistry;base:readonly ComposedSection[];requiredSections:readonly string[]}>;
export type CompositionScreenId=keyof typeof compositionDefinitions;
type DesignSection<S extends CompositionScreenId>=S extends 'A101'?'section.productFields':'section.productDesign';
type SectionId<S extends CompositionScreenId>=keyof typeof common|'coverage'|DesignSection<S>;
type RendererFor<S extends CompositionScreenId,I extends SectionId<S>>=I extends keyof typeof common?(typeof common)[I][number]:I extends 'coverage'?S extends 'A101'?`coverage.${ProductId}`|ProductCoverageVariant:'coverage.summary':S extends 'A101'?`${ProductId}.productFields`:`${ProductId}.productDesign`;
type Operation<S extends CompositionScreenId>={[I in SectionId<S>]:
    | {readonly kind:'add';readonly id:I;readonly renderer:RendererFor<S,I>;readonly after:SectionId<S>|null}
    | {readonly kind:'replace';readonly id:I;readonly renderer:RendererFor<S,I>}
    | {readonly kind:'remove';readonly id:I}
    | {readonly kind:'move';readonly id:I;readonly after:SectionId<S>|null}
}[SectionId<S>];
export type CompositionSettings=Readonly<{[S in CompositionScreenId]?:readonly Operation<S>[]}>;
export type ApplicationComposition=Readonly<Record<CompositionScreenId,readonly ComposedSection[]>>;
export function compositionSectionIds<S extends CompositionScreenId>(screen:S):readonly Exclude<SectionId<S>,'coverage'>[]{
    return Object.freeze([...Object.keys(common),screen==='A101'?'section.productFields':'section.productDesign']) as readonly Exclude<SectionId<S>,'coverage'>[];
}
/** Standard product slots are derived, never manually registered per screen. */
export function standardProductComposition(productId:string,product:ProductDefinition,screen:CompositionScreenId){
    const def=compositionDefinitions[screen];
    const registry:Record<string,readonly string[]>={...def.registry};
    const sections:ComposedSection[]=[...base];
    const required:string[]=[...requiredSections];
    if(product.design){
        const id=screen==='A101'?'section.productFields':'section.productDesign';
        const renderer=productId+(screen==='A101'?'.productFields':'.productDesign');
        registry[id]=[renderer];
        sections.push({id,renderer});required.push(id);
    }
    const coverage=screen==='A101'?'coverage.'+productId:'coverage.summary';
    registry.coverage=screen==='A101'?[coverage,...(product.coverageVariants??[])]:[coverage];
    sections.push({id:'coverage',renderer:coverage});
    return {registry,base:sections,requiredSections:required};
}
