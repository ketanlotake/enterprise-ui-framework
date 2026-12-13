// Input: delta-05 identity, parent reference and any local policy settings.
// Flow: Declare sub-tenant metadata; ancestry and policy resolution occur outside this file.
// Output: Typed child tenant definition.

import type { TenantDefinition } from '../../../../contracts.ts';
export default {
    parentId: 'delta',
    brand: {
        name: 'Delta Branch 05',
    },
} as const satisfies TenantDefinition;
