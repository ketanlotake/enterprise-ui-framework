import type { ComposedSection, CompositionRegistry } from '#framework/configuration';
import { productRegistrations, type ProductId } from './product-registry.ts';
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
/** Common workspace screen contracts contain no product renderer IDs. */
export const compositionDefinitions={
    A101:{registry:common,base,requiredSections},
    A102:{registry:{...common,coverage:['coverage.summary']},base:[...base,{id:'coverage',renderer:'coverage.summary'}],requiredSections}
} as const satisfies Record<string,{registry:CompositionRegistry;base:readonly ComposedSection[];requiredSections:readonly string[]}>;
export type CompositionScreenId=keyof typeof compositionDefinitions;
type ProductScreenRegistry<T,S extends string>=T extends Record<S,{registry:infer R}>?R:never;
type ProductRegistry<S extends CompositionScreenId>=ProductScreenRegistry<(typeof productRegistrations)[ProductId]['screens'],S>;
type Registry<S extends CompositionScreenId>=(typeof compositionDefinitions)[S]['registry']|ProductRegistry<S>;
type Keys<R>=R extends unknown ? keyof R : never;
type SectionId<S extends CompositionScreenId>=Keys<Registry<S>>&string;
type RendererForRegistry<R,I>=R extends unknown ? I extends keyof R ? R[I] extends readonly (infer V)[] ? V : never : never : never;
type RendererFor<S extends CompositionScreenId,I extends SectionId<S>>=RendererForRegistry<Registry<S>,I>;
type Operation<S extends CompositionScreenId>={[I in SectionId<S>]:
    | {readonly kind:'add';readonly id:I;readonly renderer:RendererFor<S,I>;readonly after:SectionId<S>|null}
    | {readonly kind:'replace';readonly id:I;readonly renderer:RendererFor<S,I>}
    | {readonly kind:'remove';readonly id:I}
    | {readonly kind:'move';readonly id:I;readonly after:SectionId<S>|null}
}[SectionId<S>];
export type CompositionSettings=Readonly<{[S in CompositionScreenId]?:readonly Operation<S>[]}>;
export type ApplicationComposition=Readonly<Record<CompositionScreenId,readonly ComposedSection[]>>;
export function compositionSectionIds<S extends CompositionScreenId>(screen:S):readonly Exclude<SectionId<S>,'coverage'>[]{
    const ids=new Set(Object.keys(compositionDefinitions[screen].registry));
    for(const product of Object.values(productRegistrations)){
        const screens:Readonly<Record<string,{registry:CompositionRegistry}>>=product.screens;
        for(const id of Object.keys(screens[screen]?.registry??{}))ids.add(id);
    }
    return Object.freeze([...ids].filter(id=>id!=='coverage')) as readonly Exclude<SectionId<S>,'coverage'>[];
}
