import type { Brand } from '#framework/contracts/index.ts';
import type { ProductId } from '#app/products/registry.ts';
/** Data-only tenant policy; children inherit their parent and author only what differs. */
export type PolicyPatch = {
    coverageOptions?: readonly string[];
    employerRequired?: boolean;
    submitLabel?: string;
    title?: string;
    brand?: Partial<Brand>;
};
export type TenantDefinition = {
    parentId?: string;
    brand?: Partial<Brand>;
    settings?: PolicyPatch;
    products?: Partial<Record<ProductId, PolicyPatch>>;
};
