import type { ComposedSection, CompositionRegistry } from '#framework/configuration';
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
/** Data-only workspace registry. The platform has no insurance/screen knowledge. */
export const compositionDefinitions={
    A101:{
        registry:{...common,'section.productFields':['life.productFields'],coverage:['coverage.life','coverage.health','coverage.health.delta20']},
        base
    },
    A102:{
        registry:{...common,'section.productDesign':['life.productDesign'],coverage:['coverage.summary']},
        base:[...base,{id:'coverage',renderer:'coverage.summary'}]
    }
} as const satisfies Record<string,{registry:CompositionRegistry;base:readonly ComposedSection[]}>;
export type CompositionScreenId=keyof typeof compositionDefinitions;
type Registry<S extends CompositionScreenId>=(typeof compositionDefinitions)[S]['registry'];
type SectionId<S extends CompositionScreenId>=keyof Registry<S>&string;
export type RendererId<S extends CompositionScreenId>=Registry<S>[SectionId<S>] extends infer R ? R extends readonly (infer V)[] ? V : never : never;
export type CoverageRendererId=(typeof compositionDefinitions)['A101']['registry']['coverage'][number];
type RendererFor<S extends CompositionScreenId,I extends SectionId<S>>=Registry<S>[I] extends readonly (infer R)[] ? R : never;
type Operation<S extends CompositionScreenId>={[I in SectionId<S>]:
    | {readonly kind:'add';readonly id:I;readonly renderer:RendererFor<S,I>;readonly after:SectionId<S>|null}
    | {readonly kind:'replace';readonly id:I;readonly renderer:RendererFor<S,I>}
    | {readonly kind:'remove';readonly id:I}
    | {readonly kind:'move';readonly id:I;readonly after:SectionId<S>|null}
}[SectionId<S>];
export type CompositionSettings=Readonly<{[S in CompositionScreenId]?:readonly Operation<S>[]}>;
export type ApplicationComposition=Readonly<Record<CompositionScreenId,readonly ComposedSection[]>>;
export function compositionSectionIds<S extends CompositionScreenId>(screen:S):readonly Exclude<SectionId<S>,'coverage'>[]{
    return Object.freeze(Object.keys(compositionDefinitions[screen].registry).filter(id=>id!=='coverage')) as readonly Exclude<SectionId<S>,'coverage'>[];
}
