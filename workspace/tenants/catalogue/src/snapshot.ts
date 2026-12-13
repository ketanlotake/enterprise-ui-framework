// Input: Screen IDs, composition, policy and resolved template/component types.
// Flow: Define the serializable shape of scoped snapshots; no runtime execution.
// Output: PageConfiguration and ApplicationConfiguration contracts.

import type { ComponentConfiguration, ResolvedTemplate } from '#framework/configuration';
import type { ProductId, TenantId } from './scope.ts';
import type { EffectivePolicy } from './hierarchy.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import type { ApplicationScreenId } from '#workspace/screen-identities';
import type { ApplicationComposition } from './configuration/composition-contracts.ts';
export type { ApplicationComposition } from './configuration/composition-contracts.ts';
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
