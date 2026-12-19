import type {
    ComponentConfiguration,
    ComponentPresentation,
    ResolvedPresentation,
    ResolvedTemplate,
    ComposedSection,
    DeclarativePresentationSpec,
    ConfiguredComponent,
    ComponentEventBinding,
    ConfiguredSummaryField,
    ProcessDefinition,
    ScreenNext,
} from '#framework/configuration/index.ts';
import type { ProductId, TenantId } from './scope.ts';
import type { EffectivePolicy } from './catalogue/policy.ts';
import type { TemplateScreenId } from './catalogue/contracts.ts';
export type ConfigurationScope = Readonly<{ tenantId: TenantId; productId: ProductId }>;
import type { screenMetadata } from '#app/screens/catalogue/catalogue.server.ts';
export type PresentationElement = Readonly<{ id: string; presentation: ComponentPresentation }>;
export type ResolvedScreenTemplate = ResolvedTemplate &
    Readonly<{ elements?: readonly PresentationElement[] }>;
export type ResolvedScreenAction = ResolvedPresentation &
    Readonly<{ elements?: readonly PresentationElement[] }>;
export type ScreenSection = ComposedSection &
    ResolvedPresentation &
    Readonly<{
        position: number;
        children: readonly ConfiguredComponent[];
        summaryFields?: readonly ConfiguredSummaryField[];
        elements?: readonly PresentationElement[];
    }>;

/** Resolved actions carry presentation; their next-screen lists move to `next` (ADR-047). */
type ResolvedActions<A> = { readonly [K in keyof A]: Omit<A[K], 'next'> & ResolvedScreenAction };

export type ScreenConfiguration<S extends TemplateScreenId = TemplateScreenId> = Readonly<{
    screenId: S;
    template: ResolvedScreenTemplate;
    sharedComponents: readonly (ComposedSection & ResolvedPresentation)[];
    commonComponents: readonly ScreenSection[];
    dynamicComponents: readonly ScreenSection[];
    rules: Readonly<{
        presentation?: DeclarativePresentationSpec;
        sharedPresentation?: DeclarativePresentationSpec;
        events: readonly ComponentEventBinding[];
    }>;
    screenActions: ResolvedActions<(typeof screenMetadata)[S]['screenActions']>;
    /** Scope-merged next-screen lists of this screen's actions (ADR-045); server side only. */
    next: ScreenNext;
}>;
export type PageConfiguration = ScreenConfiguration & { readonly scope: ConfigurationScope };
/** One of a process's screens, resolved; a union over the screens it may render. */
export type ActiveScreenConfiguration<S extends TemplateScreenId = TemplateScreenId> = {
    [K in S]: ScreenConfiguration<K>;
}[S];
/**
 * What a screen view receives in the browser: the resolved screen without its next-screen lists,
 * which reach the browser once, as the process runtime's `next` (ADR-045, ADR-047).
 */
export type BrowserScreenConfiguration<S extends TemplateScreenId = TemplateScreenId> = Omit<
    ScreenConfiguration<S>,
    'next'
>;
export type ActiveBrowserScreenConfiguration<S extends TemplateScreenId = TemplateScreenId> = {
    [K in S]: BrowserScreenConfiguration<K>;
}[S];
/** What opening any process resolves: shared context plus exactly one active screen (ADR-048). */
export type ProcessEntryConfiguration<
    D extends ProcessDefinition = ProcessDefinition,
    S extends TemplateScreenId = TemplateScreenId,
> = Readonly<{
    scope: ConfigurationScope;
    ancestry: readonly string[];
    policy: EffectivePolicy;
    /** The scope's resolved process steps; serializable and small. */
    processDefinition: D;
    screen: ActiveScreenConfiguration<S>;
}>;

/** One derived, screen-local lookup for existing UI controls and validation consumers.
 * The transport contains only the owning descriptors, never this index. */
export function screenPresentation(screen: BrowserScreenConfiguration): ComponentConfiguration {
    const result: Record<string, ComponentPresentation> = {};
    function visit(node: Readonly<{ id: string }> & ResolvedPresentation) {
        if (!node.presentation) return;
        const key = screen.screenId + '.' + node.id;
        if (Object.hasOwn(result, key)) throw Error('Duplicate resolved presentation: ' + key);
        result[key] = node.presentation;
    }
    function walk(node: ConfiguredComponent) {
        visit(node);
        if (node.type === 'group') node.children.forEach(walk);
        if (node.type === 'field' && node.button) visit(node.button);
    }
    screen.template.elements?.forEach(visit);
    screen.sharedComponents.forEach(visit);
    for (const section of [...screen.commonComponents, ...screen.dynamicComponents]) {
        visit(section);
        section.children.forEach(walk);
        section.summaryFields?.forEach(visit);
        section.elements?.forEach(visit);
    }
    for (const [name, action] of Object.entries(screen.screenActions)) {
        visit({ id: 'action.' + name.toLowerCase(), presentation: action.presentation });
        action.elements?.forEach(visit);
    }
    return Object.freeze(result);
}
