// Input: delta tenant identity and authored tenant-level settings.
// Flow: Declare tenant metadata; the catalogue and policy resolver consume it.
// Output: Typed tenant definition.

import type { TenantDefinition } from '../../contracts.ts';
export default {
    brand: { name: 'Delta Insurance', primary: '#00796b', radius: 10 },
    settings: { submitLabel: 'Send for review' },
    products: { life: { employerRequired: true } },
} as const satisfies TenantDefinition;
