import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
    when: { tenantId: 'delta-12' },
    apply: { template: { templateId: 'completion-wide', maxWidth: 1000 } },
} as const satisfies ScreenRule;
