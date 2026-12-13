// Input: Catalogue, tenant ancestry and product ID.
// Flow: Start from product business rules; apply applicable policy patches in scope order.
// Output: Frozen effective business policy.

import type { TenantCatalogue, Brand, PolicyPatch as Patch, ProductId } from './contracts.ts';
export type EffectivePolicy = Readonly<{
    coverageOptions: readonly string[];
    employerRequired: boolean;
    submitLabel: string;
    title?: string;
    brand: Readonly<Brand>;
}>;
export function resolvePolicy(
    catalogue: TenantCatalogue,
    tenantId: string,
    productId: ProductId,
    ancestry: readonly string[],
): EffectivePolicy {
    const base = catalogue.products[productId].coverageOptions;
    let coverageOptions: readonly string[] = base;
    let employerRequired = false;
    let submitLabel = 'Submit application';
    let title: string | undefined;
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
    for (const id of ancestry) {
        const tenant = catalogue.tenants[id]!;
        if (tenant.brand) brand = { ...brand, ...tenant.brand };
        apply(tenant.settings);
        apply(tenant.products?.[productId]);
    }
    if (
        !coverageOptions.length ||
        new Set(coverageOptions).size !== coverageOptions.length ||
        !coverageOptions.every((v) => base.includes(v))
    )
        throw new Error('Invalid coverage options');
    return Object.freeze({
        coverageOptions: Object.freeze([...coverageOptions]),
        employerRequired,
        submitLabel,
        title,
        brand: Object.freeze(brand),
    });
}
