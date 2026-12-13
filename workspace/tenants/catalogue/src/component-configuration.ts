// Input: Tenant, product and screen ID.
// Flow: Validate scope; select matching component layers; resolve and cache configuration.
// Output: Screen-specific component presentation and cache statistics.

import {
    createConfigurationCache,
    configurationKey,
    resolveComponentConfiguration,
    selectScopedLayers,
    type ComponentConfiguration,
} from '#framework/configuration';
import {
    CONFIGURATION_VERSION,
    tenantPath,
    supportsScope,
    type TenantId,
    type ProductId,
} from './scope.ts';
import { configurationForScreen } from './configuration/layers.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
const cache = createConfigurationCache<ComponentConfiguration>(() => true, 128);
export const componentCacheStats = cache.stats;
export function resolvePresentation(
    tenantId: TenantId,
    productId: ProductId,
    screenId: TemplateScreenId,
) {
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const scope = { tenantId, productId };
    return cache(configurationKey(CONFIGURATION_VERSION, tenantId, productId, screenId), () => {
        const ancestry = tenantPath(tenantId);
        return resolveComponentConfiguration(
            selectScopedLayers(configurationForScreen(screenId).components, scope, ancestry),
            scope,
            ancestry,
        );
    });
}
