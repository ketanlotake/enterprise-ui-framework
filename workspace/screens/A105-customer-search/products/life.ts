export default [
    {
        when: { productId: 'life', tenantId: 'delta-12' },
        apply: { components: { 'field.filter': { label: 'Search policyholders' } } },
    },
] as const;
