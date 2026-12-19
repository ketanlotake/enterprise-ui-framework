export default [
    {
        when: { tenantGroup: 'delta' },
        apply: { template: { templateId: 'dashboard-compact', density: 'compact' } },
    },
] as const;
