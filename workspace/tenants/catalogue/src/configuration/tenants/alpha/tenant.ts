// Input: alpha tenant identity and authored tenant-level settings.
// Flow: Declare tenant metadata; the catalogue and policy resolver consume it.
// Output: Typed tenant definition.

import type { TenantDefinition } from '../../contracts.ts';
export default {
    brand: {
        name: 'Alpha Assurance',
        primary: '#2453a6',
        radius: 8,
    },
} as const satisfies TenantDefinition;
