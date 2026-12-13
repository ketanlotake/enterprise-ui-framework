// Input: Configured global, parent and tenant concurrency limits.
// Flow: Check counters at admission; increment on acceptance; decrement on release.
// Output: Admission gate with bounded concurrency or admission error.

/** Process-local, bounded admission. No wait queue or request payload retention. */
export class AdmissionError extends Error {
    readonly status: 429 | 503;
    constructor(status: 429 | 503) {
        super('Upstream capacity exhausted');
        this.status = status;
    }
}
export function createAdmissionGate(limits: { global: number; parent: number; tenant: number }) {
    if (
        ![limits.global, limits.parent, limits.tenant].every(
            (n) => Number.isSafeInteger(n) && n > 0,
        )
    )
        throw new Error('Invalid admission limit');
    let total = 0;
    const parents = new Map<string, number>();
    const tenants = new Map<string, number>();
    const decrement = (map: Map<string, number>, key: string) => {
        const n = (map.get(key) ?? 1) - 1;
        if (n === 0) map.delete(key);
        else map.set(key, n);
    };
    return Object.freeze({
        acquire(parent: string, tenant: string) {
            if (total >= limits.global) throw new AdmissionError(503);
            if (
                (parents.get(parent) ?? 0) >= limits.parent ||
                (tenants.get(tenant) ?? 0) >= limits.tenant
            )
                throw new AdmissionError(429);
            total++;
            parents.set(parent, (parents.get(parent) ?? 0) + 1);
            tenants.set(tenant, (tenants.get(tenant) ?? 0) + 1);
            let released = false;
            return () => {
                if (released) return;
                released = true;
                total--;
                decrement(parents, parent);
                decrement(tenants, tenant);
            };
        },
        active: () => total,
    });
}
