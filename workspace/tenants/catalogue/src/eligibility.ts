// Input: Known tenants, product definitions and optional exact allowed-tenant lists.
// Flow: Validate restrictions; build frozen lookup; test direct tenant membership.
// Output: Product-tenant restrictions and eligibility decision.

/** Shared pure eligibility logic; no server catalogue import. Exact tenant match, no implicit descendant entitlement. */
export type ProductTenantRestrictions = Readonly<Record<string, readonly string[]>>;
export function buildProductTenantRestrictions(
    tenants: readonly string[],
    products: Readonly<
        Record<
            string,
            { readonly allowedTenants?: readonly string[]; readonly businessRules: unknown }
        >
    >,
): ProductTenantRestrictions {
    const known = new Set(tenants);
    const entries = Object.entries(products).flatMap(([product, definition]) => {
        const allowed = definition.allowedTenants;
        if (allowed === undefined) return [];
        if (
            !Array.isArray(allowed) ||
            new Set(allowed).size !== allowed.length ||
            allowed.some((id) => !known.has(id))
        )
            throw Error('Invalid allowed tenants for product: ' + product);
        return [[product, Object.freeze([...allowed])] as const];
    });
    return Object.freeze(Object.fromEntries(entries));
}
export function productAllowsTenant(
    restrictions: ProductTenantRestrictions,
    tenant: string,
    product: string,
): boolean {
    return !Object.hasOwn(restrictions, product) || restrictions[product]!.includes(tenant);
}
