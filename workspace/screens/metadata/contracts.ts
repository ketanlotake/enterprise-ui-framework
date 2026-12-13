// Input: Framework template, presentation and composition types.
// Flow: Define screen-owned metadata and override contracts; no runtime processing.
// Output: Types for screen metadata declarations and scoped overrides.

import type {
    ComponentPresentation,
    TemplatePatch,
    CompositionOperation,
    CompositionRegistry,
    ComposedSection,
} from '#framework/configuration';
export type ScreenOverride<
    Id extends string = string,
    Template extends string = string,
    Section extends string = string,
> = Readonly<{
    tenantId?: string;
    productId?: string;
    template?: Omit<TemplatePatch, 'templateId' | 'sectionOrder'> & {
        templateId?: Template;
        sectionOrder?: readonly Section[];
    };
    components?: Readonly<Partial<Record<Id, ComponentPresentation>>>;
    composition?: readonly CompositionOperation[];
}>;
export type ProductSlot = Readonly<{ id: string; rendererSuffix: string }>;
export type ScreenComposition = Readonly<{
    registry: CompositionRegistry;
    base: readonly ComposedSection[];
    requiredSections: readonly string[];
    designSlot?: ProductSlot;
    coverage: Readonly<{ kind: 'product' } | { kind: 'fixed'; renderer: string }>;
}>;
/** Pure descriptors; no React or executable START imports. */
export function defineScreenMetadata<
    I extends {
        readonly id: string;
        readonly key: string;
        readonly name: string;
        readonly folder: string;
    },
    T extends readonly string[],
    S extends readonly string[],
    C extends readonly string[],
    P extends Readonly<Record<string, readonly string[]>>,
    O extends ScreenComposition | undefined = undefined,
>(definition: {
    identity: I;
    templates: T;
    sections: S;
    componentIds: C;
    productComponents: P;
    composition?: O;
    overrides: readonly ScreenOverride<C[number] | P[keyof P][number], T[number], S[number]>[];
}) {
    return Object.freeze(definition);
}
export function prefixedIds<P extends string, K extends string>(
    prefix: P,
    names: readonly K[],
): readonly `${P}.${K}`[] {
    return names.map((name) => `${prefix}.${name}` as const);
}
