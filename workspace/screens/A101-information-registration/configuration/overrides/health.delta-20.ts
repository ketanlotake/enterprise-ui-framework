import type { ScreenRule } from '../../../registry/contracts.ts';

export default {
    when: { productId: 'health', tenantId: 'delta-20' },
    apply: {
        composition: [{ kind: 'replace', id: 'coverage', renderer: 'coverage.health.delta20' }],
    },
} as const satisfies ScreenRule;
