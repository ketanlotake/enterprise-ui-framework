// Input: Tenant ancestry metadata.
// Flow: Expose hierarchy helpers for scope resolution.
// Output: Tenant hierarchy queries.

import { createConfigurationCache, configurationKey } from '#framework/configuration';
import { tenantCatalogue } from './configuration/index.ts';
import { resolvePolicy, type EffectivePolicy } from './configuration/policy.ts';
import {
    CONFIGURATION_VERSION,
    supportsScope,
    tenantPath,
    type TenantId,
    type ProductId,
} from './scope.ts';
export type { EffectivePolicy };
const resolveCached = createConfigurationCache<EffectivePolicy>(() => true, 128);
export const policyCacheStats = resolveCached.stats;
export function resolveTenantPolicy(tenantId: TenantId, productId: ProductId) {
    if (!supportsScope(tenantId, productId)) throw Error('Unknown tenant or product');
    return resolveCached(configurationKey(CONFIGURATION_VERSION, tenantId, productId), () =>
        resolvePolicy(tenantCatalogue, tenantId, productId, tenantPath(tenantId)),
    );
}
