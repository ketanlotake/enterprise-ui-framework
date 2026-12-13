// Input: delta-20 identity, parent reference and any local policy settings.
// Flow: Declare sub-tenant metadata; ancestry and policy resolution occur outside this file.
// Output: Typed child tenant definition.

import type { TenantDefinition } from '../../../../contracts.ts';
export default {
    parentId: 'delta',
    brand: { name: 'Delta Branch 20' },
    products: {
        health: {
            coverageOptions: ['premium'],
            employerRequired: true,
            title: 'Delta 20 health application',
        },
    },
} as const satisfies TenantDefinition;
