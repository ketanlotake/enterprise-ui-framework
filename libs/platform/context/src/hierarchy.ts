import raw from './tenant-catalog.json' with { type: 'json' };
export const PRODUCTS = ['life', 'health'] as const;
export type ProductId = (typeof PRODUCTS)[number];
// IDs are runtime-validated against the catalogue; never trust the URL alone.
export type TenantId = string;
type Brand = { name: string; primary: string; radius: number };
type Patch = { coverageOptions?: readonly string[]; employerRequired?: boolean; submitLabel?: string; title?: string; brand?: Partial<Brand> };
type Tenant = { parentId?: string; brand?: Partial<Brand>; settings?: Patch; products?: Partial<Record<ProductId, Patch>> };
const catalogue: { version: string; products: Record<ProductId, { coverageOptions: readonly string[] }>; tenants: Record<string, Tenant> } = raw;
export const CONFIGURATION_VERSION = catalogue.version;
export const TENANTS = Object.freeze(Object.keys(catalogue.tenants));
export function isTenant(value: string): value is TenantId { return Object.hasOwn(catalogue.tenants, value); }
export function isProduct(value: string): value is ProductId { return PRODUCTS.some(p => p === value); }
export function tenantPath(id: TenantId): readonly TenantId[] {
    const path: string[] = []; const seen = new Set<string>(); let current: string | undefined = id;
    while (current !== undefined) {
        if (!isTenant(current) || seen.has(current)) throw new Error('Invalid tenant hierarchy');
        seen.add(current); path.unshift(current); current = catalogue.tenants[current]!.parentId;
    }
    return Object.freeze(path);
}
export function rootTenant(id: TenantId): TenantId { return tenantPath(id)[0]!; }
export type EffectivePolicy = Readonly<{ coverageOptions: readonly string[]; employerRequired: boolean; submitLabel: string; title?: string; brand: Readonly<Brand> }>;
// Bounded by known catalogue tenants × products. Version changes deploy a new module.
const cache = new Map<string, EffectivePolicy>();
export function resolveTenantPolicy(tenantId: TenantId, productId: ProductId): EffectivePolicy {
    if (!isTenant(tenantId) || !isProduct(productId)) throw new Error('Unknown tenant or product');
    const key = JSON.stringify([CONFIGURATION_VERSION, tenantId, productId]);
    const existing = cache.get(key); if (existing) return existing;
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
    cache.set(key, value); return value;
}
