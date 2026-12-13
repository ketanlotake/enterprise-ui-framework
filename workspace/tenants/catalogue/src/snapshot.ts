import type {
    ComponentConfiguration,
    ResolvedTemplate,
    ComposedSection,
} from '#framework/configuration';
import type { ProductId, TenantId } from './scope.ts';
import type { EffectivePolicy } from './configuration/policy.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import type { ApplicationScreenId } from '#workspace/screen-identities';
import type { ApplicationComposition } from './configuration/composition.ts';
export type { ApplicationComposition } from './configuration/composition.ts';
export type ConfigurationScope = Readonly<{ tenantId: TenantId; productId: ProductId }>;
export type PageConfiguration = Readonly<{
    scope: ConfigurationScope;
    screenId: TemplateScreenId;
    components: ComponentConfiguration;
    template: ResolvedTemplate;
}>;
export type ApplicationConfiguration = Readonly<{
    scope: ConfigurationScope;
    ancestry: readonly string[];
    policy: EffectivePolicy;
    composition: ApplicationComposition;
    components: ComponentConfiguration;
    templates: Readonly<Record<ApplicationScreenId, ResolvedTemplate>>;
}>;

/** Serializable configuration for exactly one application screen. */
export type ActiveScreenConfiguration = Readonly<{
    screenId: ApplicationScreenId;
    components: ComponentConfiguration;
    template: ResolvedTemplate;
    composition: readonly ComposedSection[];
}>;
export type ApplicationEntryConfiguration = Readonly<{
    scope: ConfigurationScope;
    ancestry: readonly string[];
    policy: EffectivePolicy;
    screen: ActiveScreenConfiguration;
}>;
