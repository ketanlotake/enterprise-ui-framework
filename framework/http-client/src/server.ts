import 'server-only';
import { createAdmissionGate, AdmissionError } from './admission';
import { ApiError, readResponse, type Schema } from './response';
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
