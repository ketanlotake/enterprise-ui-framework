import type {
    ComponentConfiguration,
    ResolvedTemplate,
    ComposedSection,
    DeclarativePresentationSpec,
    ConfiguredComponent,
    ComponentEventBinding,
    ConfiguredSummaryField,
} from '#framework/configuration';
import type { ProductId, TenantId } from './scope.ts';
import type { EffectivePolicy } from './configuration/policy.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import type { ApplicationScreenId } from '#workspace/screen-identities';
export type ConfigurationScope = Readonly<{ tenantId: TenantId; productId: ProductId }>;
import type { screenMetadata } from '#workspace/screen-metadata';
export type ScreenSection = ComposedSection &
    Readonly<{
        position: number;
        children: readonly ConfiguredComponent[];
        summaryFields?: readonly ConfiguredSummaryField[];
    }>;

export type ScreenConfiguration<S extends TemplateScreenId = TemplateScreenId> = Readonly<{
    screenId: S;
    components: ComponentConfiguration;
    template: ResolvedTemplate;
    sharedComponents: readonly ComposedSection[];
    commonComponents: readonly ScreenSection[];
    dynamicComponents: readonly ScreenSection[];
    rules: Readonly<{
        presentation?: DeclarativePresentationSpec;
        sharedPresentation?: DeclarativePresentationSpec;
        events: readonly ComponentEventBinding[];
    }>;
    screenActions: (typeof screenMetadata)[S]['screenActions'];
}>;
export type PageConfiguration = ScreenConfiguration & { readonly scope: ConfigurationScope };
export type ActiveScreenConfiguration = {
    [S in ApplicationScreenId]: ScreenConfiguration<S>;
}[ApplicationScreenId];
export type ApplicationEntryConfiguration = Readonly<{
    scope: ConfigurationScope;
    ancestry: readonly string[];
    policy: EffectivePolicy;
    screen: ActiveScreenConfiguration;
}>;
