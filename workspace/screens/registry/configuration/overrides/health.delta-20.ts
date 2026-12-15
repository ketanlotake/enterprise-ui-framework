import type { ScreenRulePack } from '../../contracts.ts';

export default {
    when: { productId: 'health', tenantId: 'delta-20' },
    screens: {
        A101: {
            composition: [{ kind: 'replace', id: 'coverage', renderer: 'coverage.health.delta20' }],
        },
    },
} as const satisfies ScreenRulePack;
