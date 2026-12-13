/** Data-only product metadata. Standard A101–A103 workflow is inherited. */
export interface ProductDefinition {
    readonly businessRules: { readonly coverageOptions: readonly string[] };
    /** Exact tenant IDs; omission retains availability to all registered tenants. */
    readonly allowedTenants?: readonly string[];
    /** Opt in only when the product has dedicated design input and review. */
    readonly design?: true;
    /** Additional coverage implementations for genuine scoped replacements. */
    readonly coverageVariants?: readonly string[];
}
