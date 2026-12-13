import type { Brand } from '@company/design-system';
import { resolveTenantPolicy, type TenantId, type ProductId } from '@company/platform-context';
export function getBrand(tenant: TenantId, product: ProductId): Brand {
    return resolveTenantPolicy(tenant, product).brand;
}
