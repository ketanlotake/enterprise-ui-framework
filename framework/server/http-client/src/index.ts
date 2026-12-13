// Input: Request options, response schema and optional upstream limits/timeout.
// Flow: Execute browser or upstream fetch; enforce admission/timeout; validate response.
// Output: Schema-parsed response or ApiError.

import { createAdmissionGate, AdmissionError } from './admission';
export { createAdmissionGate, AdmissionError } from './admission';
export interface Schema<T> {
    parse(value: unknown): T;
}
export class ApiError extends Error {
    constructor(
        public status: number,
        message = 'Request failed',
    ) {
        super(message);
    }
}
export async function readResponse<T>(response: Response, schema: Schema<T>): Promise<T> {
    if (!response.ok) throw new ApiError(response.status);
    return schema.parse(await response.json());
}
export class BrowserApiClient {
    async request<T>(path: string, schema: Schema<T>, init: RequestInit = {}) {
        if (!path.startsWith('/api/') || path.startsWith('//')) throw new Error('Invalid API path');
        const timeout = AbortSignal.timeout(15_000);
        const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
        return readResponse(
            await fetch(path, { ...init, signal, credentials: 'same-origin', cache: 'no-store' }),
            schema,
        );
    }
}
export function createUpstreamClient(
    limits: { global: number; parent: number; tenant: number },
    timeoutMs: number,
) {
    const gate = createAdmissionGate(limits);
    return async function call<T>(
        parentId: string,
        tenantId: string,
        url: URL,
        schema: Schema<T>,
        init: RequestInit,
    ): Promise<T> {
        let release: () => void;
        try {
            release = gate.acquire(parentId, tenantId);
        } catch (error) {
            if (error instanceof AdmissionError) throw new ApiError(error.status);
            throw error;
        }
        const signal = AbortSignal.timeout(timeoutMs);
        try {
            const response = await fetch(url, { ...init, signal, cache: 'no-store' });
            if (!response.ok) {
                await response.body?.cancel();
                throw new ApiError(response.status);
            }
            return await readResponse(response, schema);
        } catch (error) {
            if (signal.aborted) throw new ApiError(504, 'Upstream timeout');
            throw error;
        } finally {
            release();
        }
    };
}
