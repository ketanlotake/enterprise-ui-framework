// Input: Tenant and product IDs.
// Flow: Resolve the existing brand selection for that scope.
// Output: Brand consumed by the design provider.

import type { Brand } from '@company/design-system';
import { resolveTenantPolicy, type TenantId, type ProductId } from '@company/platform-context';
export function getBrand(tenant: TenantId, product: ProductId): Brand {
    return resolveTenantPolicy(tenant, product).brand;
}
