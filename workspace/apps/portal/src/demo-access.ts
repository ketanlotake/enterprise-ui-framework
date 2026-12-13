// Input: Demo user selection and known tenant IDs.
// Flow: Validate demo user and determine its allowed tenant IDs.
// Output: Demo user directory and tenant selection helpers.

import 'server-only';
/** Local fixtures only; production authorization belongs to the trusted access provider. */
export const demoUsers = Object.freeze({
    alice: { label: 'Alice — all demo tenants', tenants: 'all' },
    bob: { label: 'Bob — Beta read-only', tenants: ['beta'] },
    carol: { label: 'Carol — Delta 12 read-only', tenants: ['delta-12'] },
} as const);
export type DemoUser = keyof typeof demoUsers;
export function isDemoUser(value: unknown): value is DemoUser {
    return typeof value === 'string' && Object.hasOwn(demoUsers, value);
}
export function demoTenantIds(user: DemoUser, known: readonly string[]): readonly string[] {
    const allowed = demoUsers[user].tenants;
    return allowed === 'all'
        ? known
        : known.filter((id) => (allowed as readonly string[]).includes(id));
}
