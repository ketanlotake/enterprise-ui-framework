import type {
    ComponentPresentation,
    TemplatePatch,
    CompositionOperation,
    CompositionRegistry,
    ComposedSection,
    DeclarativePresentationSpec,
    ConfiguredComponent,
    ConfiguredSummaryField,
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
    presentation?: DeclarativePresentationSpec;
    formComponents?: readonly ConfiguredComponent[];
    summaryFields?: readonly ConfiguredSummaryField[];
}>;
/** Declarative selectors select fragments explicitly, rather than inheriting UI patches. */
export type ScreenRule = Readonly<{
    when: Readonly<{ productId?: string; tenantId?: string; tenantGroup?: string }>;
    apply: Omit<ScreenOverride, 'tenantId' | 'productId'>;
}>;
export type ScreenRuleLoaders = Readonly<{
    products: Readonly<Record<string, () => Promise<{ default: readonly ScreenRule[] }>>>;
    tenants: Readonly<Record<string, () => Promise<{ default: readonly ScreenRule[] }>>>;
    overrides?: Readonly<Record<string, () => Promise<{ default: readonly ScreenRule[] }>>>;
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
}) {
    return Object.freeze(definition);
}
export function prefixedIds<P extends string, K extends string>(
    prefix: P,
    names: readonly K[],
): readonly `${P}.${K}`[] {
    return names.map((name) => `${prefix}.${name}` as const);
}
