export default [
    {
        tenantId: 'delta-20',
        productId: 'health',
        composition: [{ kind: 'replace', id: 'coverage', renderer: 'coverage.health.delta20' }],
    },
] as const;
