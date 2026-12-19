/**
 * File-name scopes (ADR-041). An override or variant file is named after the scope it applies to:
 * `life.ts`, `delta.ts`, `delta.life.ts`, `delta-12.life.ts`, or a product or tenant group name.
 * A tenant name applies to that tenant and its sub-tenants; a leaf tenant name is therefore exact.
 * A group name applies to its explicitly listed members only.
 */
export type ScopeVocabulary = Readonly<{
    tenants: ReadonlySet<string>;
    /** Tenants with at least one sub-tenant. */
    parents: ReadonlySet<string>;
    products: ReadonlySet<string>;
    tenantGroups: Readonly<Record<string, readonly string[]>>;
    productGroups: Readonly<Record<string, readonly string[]>>;
}>;

/** The legacy selector shape is kept so existing precedence and checks read the same. */
export type ScopeSelector = Readonly<{
    tenantId?: string;
    tenantGroup?: string;
    productId?: string;
    productGroup?: string;
}>;

export function createScopeVocabulary(input: {
    tenants: Readonly<Record<string, object>>;
    products: readonly string[];
    tenantGroups: Readonly<Record<string, readonly string[]>>;
    productGroups: Readonly<Record<string, readonly string[]>>;
}): ScopeVocabulary {
    const tenants = new Set(Object.keys(input.tenants));
    const products = new Set(input.products);
    const parents = new Set(
        Object.values(input.tenants).flatMap((tenant) =>
            'parentId' in tenant && typeof tenant.parentId === 'string' ? [tenant.parentId] : [],
        ),
    );
    const names = [
        ...tenants,
        ...products,
        ...Object.keys(input.tenantGroups),
        ...Object.keys(input.productGroups),
    ];
    if (new Set(names).size !== names.length)
        throw Error('Tenant, product and group names must be distinct');
    for (const [group, members] of Object.entries(input.tenantGroups))
        for (const member of members)
            if (!tenants.has(member))
                throw Error('Unknown tenant in group ' + group + ': ' + member);
    for (const [group, members] of Object.entries(input.productGroups))
        for (const member of members)
            if (!products.has(member))
                throw Error('Unknown product in group ' + group + ': ' + member);
    return Object.freeze({
        tenants,
        parents,
        products,
        tenantGroups: input.tenantGroups,
        productGroups: input.productGroups,
    });
}

function tenantPart(name: string, vocabulary: ScopeVocabulary): ScopeSelector | undefined {
    if (Object.hasOwn(vocabulary.tenantGroups, name)) return { tenantGroup: name };
    if (!vocabulary.tenants.has(name)) return undefined;
    return vocabulary.parents.has(name) ? { tenantGroup: name } : { tenantId: name };
}
function productPart(name: string, vocabulary: ScopeVocabulary): ScopeSelector | undefined {
    if (Object.hasOwn(vocabulary.productGroups, name)) return { productGroup: name };
    return vocabulary.products.has(name) ? { productId: name } : undefined;
}

/** Parse `<tenant>`, `<product>` or `<tenant>.<product>` (either part may be a group). */
export function parseScopeName(name: string, vocabulary: ScopeVocabulary): ScopeSelector {
    const parts = name.split('.');
    const selector =
        parts.length === 1
            ? (tenantPart(parts[0]!, vocabulary) ?? productPart(parts[0]!, vocabulary))
            : parts.length === 2
              ? (() => {
                    const tenant = tenantPart(parts[0]!, vocabulary);
                    const product = productPart(parts[1]!, vocabulary);
                    return tenant && product ? { ...tenant, ...product } : undefined;
                })()
              : undefined;
    if (!selector) throw Error('Unknown scope file name: ' + name);
    return Object.freeze(selector);
}

/**
 * Scope names that apply to one tenant and product, least specific first:
 * product groups, product, then for each tenant group and each ancestor (root to leaf)
 * the tenant alone, with each product group and with the product.
 */
export function scopeNameChain(
    scope: Readonly<{ tenantId: string; productId: string }>,
    ancestry: readonly string[],
    vocabulary: ScopeVocabulary,
): readonly string[] {
    if (ancestry.at(-1) !== scope.tenantId) throw Error('Invalid configuration ancestry');
    const productNames = [
        ...Object.keys(vocabulary.productGroups).filter((group) =>
            vocabulary.productGroups[group]!.includes(scope.productId),
        ),
        scope.productId,
    ];
    const tenantNames = [
        ...Object.keys(vocabulary.tenantGroups).filter((group) =>
            vocabulary.tenantGroups[group]!.includes(scope.tenantId),
        ),
        ...ancestry,
    ];
    return Object.freeze([
        ...productNames,
        ...tenantNames.flatMap((tenant) => [
            tenant,
            ...productNames.map((product) => tenant + '.' + product),
        ]),
    ]);
}
