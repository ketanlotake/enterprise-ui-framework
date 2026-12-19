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
    let activeRequests = 0;
    const activeByParent = new Map<string, number>();
    const activeByTenant = new Map<string, number>();
    const decrement = (map: Map<string, number>, key: string) => {
        const remaining = (map.get(key) ?? 1) - 1;
        if (remaining === 0) map.delete(key);
        else map.set(key, remaining);
    };
    return Object.freeze({
        acquire(parent: string, tenant: string) {
            if (activeRequests >= limits.global) throw new AdmissionError(503);
            if (
                (activeByParent.get(parent) ?? 0) >= limits.parent ||
                (activeByTenant.get(tenant) ?? 0) >= limits.tenant
            )
                throw new AdmissionError(429);
            activeRequests++;
            activeByParent.set(parent, (activeByParent.get(parent) ?? 0) + 1);
            activeByTenant.set(tenant, (activeByTenant.get(tenant) ?? 0) + 1);
            let released = false;
            return () => {
                if (released) return;
                released = true;
                activeRequests--;
                decrement(activeByParent, parent);
                decrement(activeByTenant, tenant);
            };
        },
        active: () => activeRequests,
    });
}
