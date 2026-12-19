import {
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
    /** Replace the next-screen list of one or more screen actions for this scope (ADR-045). */
    next?: Readonly<Record<string, readonly ActionDestination[]>>;
}>;
/**
 * One possible destination of a screen action (ADR-045). Entries are checked in order; the first
 * whose rule matches wins, and the last entry must have no rule. `when` names a rule in
 * app/processes/<process>/definition/rules.ts; `to` is a screen in the same process.
 */
export type ActionDestination = Readonly<{ when?: string; to: string }>;
/** A scope selector derived from the override file name (ADR-041); never authored by hand. */
export type ScreenRule = Readonly<{
    when: Readonly<{
        productId?: string;
        productGroup?: string;
        tenantId?: string;
        tenantGroup?: string;
    }>;
    apply: Omit<ScreenOverride, 'tenantId' | 'productId'>;
}>;
export type PreparedScreenRule = ScreenRule &
    Readonly<{
        tenantId?: string;
        productId?: string;
        components?: ComponentConfiguration;
    }>;
/** One override file: `overrides/<scope>.ts`. The file name is the scope. */
export type ScreenOverrideModule = Readonly<{
    screenId: string;
    apply: ScreenRule['apply'];
    components?: ComponentConfiguration;
}>;

/** Prefix screen-local component IDs once, when the lazy override module is evaluated. */
export function prefixComponents(
    screenId: string,
    components: ScreenOverride['components'],
): ComponentConfiguration | undefined {
    return components
        ? Object.fromEntries(
              Object.entries(components)
                  .filter(([, value]) => value !== undefined)
                  .map(([id, value]) => [screenId + '.' + id, value!]),
          )
        : undefined;
}

/** Prepare one authored override; the generated index supplies its scope from the file name. */
export function defineScreenOverride(
    screenId: string,
    apply: ScreenRule['apply'],
): ScreenOverrideModule {
    if (apply.formComponents) componentTreeIds(apply.formComponents, apply.events);
    if (apply.summaryFields) summaryFieldIds(apply.summaryFields);
    const components = prefixComponents(screenId, apply.components);
    // The authored graph is module-owned, data-only and shared by reference.
    return freezeDefinition({ screenId, apply, ...(components ? { components } : {}) });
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
                /** Process screens only: where this action can go next (ADR-045). */
                next?: readonly ActionDestination[];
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
    /** Component ID prefix that shared section variants use for this screen's fields. */
    sectionFields?: 'field' | 'row';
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
