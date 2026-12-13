// Input: delta-12 identity, parent reference and any local policy settings.
// Flow: Declare sub-tenant metadata; ancestry and policy resolution occur outside this file.
// Output: Typed child tenant definition.

import type { TenantDefinition } from '../../../../contracts.ts';
export default {
    parentId: 'delta',
    brand: { name: 'Delta Branch 12', primary: '#7c3aed' },
    products: { life: { coverageOptions: ['20m'], title: 'Delta 12 life application' } },
} as const satisfies TenantDefinition;
