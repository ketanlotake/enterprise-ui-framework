import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
    when: { tenantGroup: 'delta' },
    apply: { template: { templateId: 'search-side-filter', sidebarPosition: 'left' } },
} as const satisfies ScreenRule;
