import type { TenantCatalogue, Brand, PolicyPatch, ProductId } from './contracts.ts';
import { mainBrand } from './main-brand.ts';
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
    const productCoverageOptions = catalogue.products[productId].coverageOptions;
    let coverageOptions: readonly string[] = productCoverageOptions;
    let employerRequired = false;
    let submitLabel = 'Submit application';
    let title: string | undefined;
    let brand: Brand = { ...mainBrand, name: tenantId };
    function applyPolicyPatch(patch?: PolicyPatch) {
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
        applyPolicyPatch(tenant.settings);
        applyPolicyPatch(tenant.products?.[productId]);
    }
    if (
        !coverageOptions.length ||
        new Set(coverageOptions).size !== coverageOptions.length ||
        !coverageOptions.every((option) => productCoverageOptions.includes(option))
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
