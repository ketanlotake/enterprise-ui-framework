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
export type PageConfiguration = Readonly<{
    scope: ConfigurationScope;
    screenId: TemplateScreenId;
    components: ComponentConfiguration;
    template: ResolvedTemplate;
    sharedComponents: readonly ComposedSection[];
    sharedPresentation?: DeclarativePresentationSpec;
}>;
/** Serializable configuration for exactly one application screen. */
export type ActiveScreenConfiguration = Readonly<{
    screenId: ApplicationScreenId;
    components: ComponentConfiguration;
    template: ResolvedTemplate;
    sharedComponents: readonly ComposedSection[];
    composition: readonly ComposedSection[];
    presentation?: DeclarativePresentationSpec;
    formComponents?: readonly ConfiguredComponent[];
    events?: readonly ComponentEventBinding[];
    summaryFields?: readonly ConfiguredSummaryField[];
}>;
export type ApplicationEntryConfiguration = Readonly<{
    scope: ConfigurationScope;
    ancestry: readonly string[];
    policy: EffectivePolicy;
    screen: ActiveScreenConfiguration;
}>;
