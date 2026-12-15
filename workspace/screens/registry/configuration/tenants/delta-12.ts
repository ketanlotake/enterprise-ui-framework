import type { ScreenRulePack } from '../../contracts.ts';

export default {
    when: { tenantId: 'delta-12' },
    screens: {
        A103: { template: { templateId: 'completion-wide', maxWidth: 1000 } },
    },
} as const satisfies ScreenRulePack;
