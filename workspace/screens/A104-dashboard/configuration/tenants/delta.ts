import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
    when: { tenantGroup: 'delta' },
    apply: { template: { templateId: 'dashboard-compact', density: 'compact' } },
} as const satisfies ScreenRule;
