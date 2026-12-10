import { createConfigurationCache } from '#framework/configuration';
import raw from './tenant-catalog.json' with { type: 'json' };
import { CONFIGURATION_VERSION, isTenant, isProduct, tenantPath, type TenantId, type ProductId } from './scope.ts';
import type { TenantCatalogue, Brand, PolicyPatch as Patch } from './configuration/contracts.ts';
const catalogue=raw as TenantCatalogue;
export * from './scope.ts';
export type EffectivePolicy = Readonly<{ coverageOptions: readonly string[]; employerRequired: boolean; submitLabel: string; title?: string; brand: Readonly<Brand> }>;
// Bounded by known catalogue tenants × products. Version changes deploy a new module.
const resolveCached = createConfigurationCache<EffectivePolicy>(()=>true,128);
export const policyCacheStats=resolveCached.stats;
export function resolveTenantPolicy(tenantId: TenantId, productId: ProductId): EffectivePolicy {
    if (!isTenant(tenantId) || !isProduct(productId)) throw new Error('Unknown tenant or product');
    const key = JSON.stringify([CONFIGURATION_VERSION, tenantId, productId]);
    return resolveCached(key, () => {
    const base = catalogue.products[productId].coverageOptions;
    let coverageOptions: readonly string[] = base; let employerRequired = false; let submitLabel = 'Submit application'; let title: string | undefined;
    let brand: Brand = { name: tenantId, primary: '#2453a6', radius: 8 };
    function apply(patch?: Patch) {
        if (!patch) return;
        if (patch.coverageOptions !== undefined) coverageOptions = patch.coverageOptions;
        // Mandatory inherited constraints cannot be weakened by a child.
        if (patch.employerRequired === true) employerRequired = true;
        if (patch.submitLabel !== undefined) submitLabel = patch.submitLabel;
        if (patch.title !== undefined) title = patch.title;
        if (patch.brand) brand = { ...brand, ...patch.brand };
    }
    for (const id of tenantPath(tenantId)) {
        const tenant = catalogue.tenants[id]!;
        if (tenant.brand) brand = { ...brand, ...tenant.brand };
        apply(tenant.settings); apply(tenant.products?.[productId]);
    }
    if (!coverageOptions.length || new Set(coverageOptions).size !== coverageOptions.length || !coverageOptions.every(v => base.includes(v))) throw new Error('Invalid coverage options');
    const value = Object.freeze({ coverageOptions: Object.freeze([...coverageOptions]), employerRequired, submitLabel, title, brand: Object.freeze(brand) });
    return value;
    });
}
