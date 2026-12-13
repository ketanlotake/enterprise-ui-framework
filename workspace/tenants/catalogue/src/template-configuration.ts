// Input: Tenant, product and screen ID.
// Flow: Validate scope; resolve ancestry and scoped template layers on cache miss.
// Output: Resolved screen template and cache statistics.

import {
    createConfigurationCache,
    configurationKey,
    resolveTemplateConfiguration,
    selectScopedLayers,
    type ResolvedTemplate,
} from '#framework/configuration';
import {
    CONFIGURATION_VERSION,
    tenantPath,
    supportsScope,
    type TenantId,
    type ProductId,
} from './scope.ts';
import { templateDefinitions, type TemplateScreenId } from './configuration/contracts.ts';
import { configurationForScreen } from './configuration/layers.ts';
export { templateDefinitions, type TemplateScreenId };
const cache = createConfigurationCache<ResolvedTemplate>(() => true, 512);
export const templateCacheStats = cache.stats;
export function resolveScreenTemplate(
    tenantId: TenantId,
    productId: ProductId,
    screenId: TemplateScreenId,
) {
    if (!supportsScope(tenantId, productId) || !Object.hasOwn(templateDefinitions, screenId))
        throw Error('Unknown template scope');
    const def = templateDefinitions[screenId],
        scope = { tenantId, productId };
    return cache(configurationKey(CONFIGURATION_VERSION, tenantId, productId, screenId), () => {
        const ancestry = tenantPath(tenantId);
        return resolveTemplateConfiguration(
            selectScopedLayers(configurationForScreen(screenId).templates, scope, ancestry),
            scope,
            ancestry,
            screenId,
            def.ids[0],
            def.ids,
            def.sections,
        );
    });
}
