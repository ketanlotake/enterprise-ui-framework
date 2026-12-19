import alpha from './alpha/tenant.ts';
import beta from './beta/tenant.ts';
import gamma from './gamma/tenant.ts';
import delta from './delta/tenant.ts';
import deltaSubtenants from './delta/subtenants.ts';
import type { TenantDefinition } from './contract.ts';
// Only this registration manifest knows the complete tenant list. No React imports.
export const tenantDefinitions = Object.freeze({
    alpha,
    beta,
    gamma,
    delta,
    ...deltaSubtenants,
} as const satisfies Readonly<Record<string, TenantDefinition>>);
/** Named tenant groups with explicit members; a group name can be used as a file scope. */
export const tenantGroups: Readonly<Record<string, readonly string[]>> = Object.freeze({});
