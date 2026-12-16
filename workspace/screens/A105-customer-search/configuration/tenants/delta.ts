export default [
    {
        when: { tenantGroup: 'delta' },
        apply: { template: { templateId: 'search-side-filter', sidebarPosition: 'left' } },
    },
] as const;
