// Input: gamma tenant identity and authored tenant-level settings.
// Flow: Declare tenant metadata; the catalogue and policy resolver consume it.
// Output: Typed tenant definition.

import type { TenantDefinition } from '../../contracts.ts';
export default {
    brand: {
        name: 'Gamma Insurance',
        primary: '#475569',
        radius: 8,
    },
} as const satisfies TenantDefinition;
