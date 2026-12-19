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
} from '#framework/configuration/index.ts';
import type { ProductId, TenantId } from './scope.ts';
import type { EffectivePolicy } from './catalogue/policy.ts';
import type { TemplateScreenId } from './catalogue/contracts.ts';
import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';
import type { ApplicationJourney } from '#app/journeys/application/definition/journey.ts';
import type { ApplicationFlow } from '#app/journeys/application/definition/rules.ts';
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

type ResolvedActions<A> = { readonly [K in keyof A]: A[K] & ResolvedScreenAction };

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
}>;
export type PageConfiguration = ScreenConfiguration & { readonly scope: ConfigurationScope };
export type ActiveScreenConfiguration = {
    [S in ApplicationScreenId]: ScreenConfiguration<S>;
}[ApplicationScreenId];
export type ApplicationEntryConfiguration = Readonly<{
    scope: ConfigurationScope;
    ancestry: readonly string[];
    policy: EffectivePolicy;
    /** The scope's resolved journey steps; serializable and small. */
    journey: ApplicationJourney;
    /** Next-screen lists for each journey screen's actions (ADR-045). */
    flow: ApplicationFlow;
    screen: ActiveScreenConfiguration;
}>;

/** One derived, screen-local lookup for existing UI controls and validation consumers.
 * The transport contains only the owning descriptors, never this index. */
export function screenPresentation(screen: ScreenConfiguration): ComponentConfiguration {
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
