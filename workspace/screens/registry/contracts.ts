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
type RuleLoader = () => Promise<{ default: ScreenRule }>;
type RuleLoaders = Readonly<Record<string, RuleLoader>>;
/** Optional, literal imports for the owning screen only. */
export type ScreenRuleLoaders = Readonly<{
    products?: RuleLoaders;
    tenants?: RuleLoaders;
    overrides?: Readonly<Record<string, RuleLoaders>>;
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
    ruleLoaders?: ScreenRuleLoaders;
}) {
    const loaders = definition.ruleLoaders;
    if (loaders) {
        if (loaders.products) Object.freeze(loaders.products);
        if (loaders.tenants) Object.freeze(loaders.tenants);
        if (loaders.overrides) {
            for (const byTenant of Object.values(loaders.overrides)) Object.freeze(byTenant);
            Object.freeze(loaders.overrides);
        }
        Object.freeze(loaders);
    }
    return Object.freeze(definition);
}
export function prefixedIds<P extends string, K extends string>(
    prefix: P,
    names: readonly K[],
): readonly `${P}.${K}`[] {
    return names.map((name) => `${prefix}.${name}` as const);
}
