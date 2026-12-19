import {
    configurationKey,
    freezeDefinition,
    componentTreeIds,
    summaryFieldIds,
    type ComponentConfiguration,
    type ComponentPresentation,
    type TemplatePatch,
    type CompositionOperation,
    type CompositionRegistry,
    type ComposedSection,
    type DeclarativePresentationSpec,
    type ConfiguredComponent,
    type ComponentEventBinding,
    type ConfiguredSummaryField,
} from '#framework/configuration/index.ts';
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
    sharedComponents?: readonly CompositionOperation[];
    presentation?: DeclarativePresentationSpec;
    formComponents?: readonly ConfiguredComponent[];
    events?: readonly ComponentEventBinding[];
    summaryFields?: readonly ConfiguredSummaryField[];
}>;
/** Declarative selectors select fragments explicitly, rather than inheriting UI patches. */
export type ScreenRule = Readonly<{
    when: Readonly<{ productId?: string; tenantId?: string; tenantGroup?: string }>;
    apply: Omit<ScreenOverride, 'tenantId' | 'productId'>;
}>;
export type PreparedScreenRule = ScreenRule &
    Readonly<{
        tenantId?: string;
        productId?: string;
        components?: ComponentConfiguration;
    }>;
type RuleOwner = 'products' | 'tenants';
export type ScreenRuleModule = Readonly<{
    screenId: string;
    kind: RuleOwner;
    owner: string;
    rules: readonly PreparedScreenRule[];
    get: (key: string) => PreparedScreenRule | undefined;
}>;
export type ScreenRuleLoaders = Readonly<{
    products: Readonly<Record<string, () => Promise<{ default: ScreenRuleModule }>>>;
    tenants: Readonly<Record<string, () => Promise<{ default: ScreenRuleModule }>>>;
}>;

/** Prepare only authored rules, once when their lazy module is evaluated. */
export function defineScreenRules(
    screenId: string,
    rules: readonly ScreenRule[],
): ScreenRuleModule {
    const first = rules[0]?.when;
    const kind = first?.productId ? 'products' : 'tenants';
    const owner = first?.productId ?? first?.tenantId ?? first?.tenantGroup;
    if (!owner) throw Error('Empty or unscoped screen rule module: ' + screenId);
    const index = new Map<string, PreparedScreenRule>();
    for (const rule of rules) {
        const { when, apply } = rule;
        const tenantId = when.tenantId ?? when.tenantGroup;
        const productId = when.productId;
        if (
            (when.tenantId && when.tenantGroup) ||
            (kind === 'products' && productId !== owner) ||
            (kind === 'tenants' && (productId !== undefined || tenantId !== owner))
        )
            throw Error('Invalid screen rule ownership: ' + owner);
        const key = configurationKey(tenantId, productId);
        if (index.has(key)) throw Error('Duplicate screen override: ' + screenId + '/' + key);
        if (apply.formComponents) componentTreeIds(apply.formComponents, apply.events);
        if (apply.summaryFields) summaryFieldIds(apply.summaryFields);
        const components = apply.components
            ? Object.fromEntries(
                  Object.entries(apply.components)
                      .filter(([, value]) => value !== undefined)
                      .map(([id, value]) => [screenId + '.' + id, value!]),
              )
            : undefined;
        // The authored graph is module-owned, data-only and shared by reference.
        index.set(key, freezeDefinition({ ...rule, tenantId, productId, components }));
    }
    return Object.freeze({
        screenId,
        kind,
        owner,
        rules: Object.freeze([...index.values()]),
        get: (key: string) => index.get(key),
    });
}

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
    A extends Readonly<
        Record<
            string,
            {
                handler: string;
                loading?:
                    'none' | 'button' | 'screen' | Readonly<{ type: 'section'; target: string }>;
            }
        >
    >,
    O extends ScreenComposition | undefined = undefined,
>(definition: {
    identity: I;
    screenActions: A;
    fields?: Readonly<Record<string, { children: readonly ConfiguredComponent[] }>>;
    /** JSX-owned presentation targets that belong to a composed section or screen action. */
    presentationOwners?: Readonly<Record<string, readonly string[]>>;
    /** Fixed common elements of standalone or completion screens. */
    fixedComponents?: readonly ComposedSection[];
    resolveEvents?: (
        sections: readonly { id: string; children: readonly ConfiguredComponent[] }[],
        nodes: readonly ConfiguredComponent[],
        events: readonly ComponentEventBinding[],
    ) => readonly ComponentEventBinding[];
    templates: T;
    sections: S;
    componentIds: C;
    productComponents: P;
    composition?: O;
    sharedComponents?: Readonly<{
        registry: CompositionRegistry;
        base: readonly ComposedSection[];
    }>;
}) {
    return freezeDefinition(definition);
}
export function prefixedIds<P extends string, K extends string>(
    prefix: P,
    names: readonly K[],
): readonly `${P}.${K}`[] {
    return names.map((name) => `${prefix}.${name}` as const);
}
