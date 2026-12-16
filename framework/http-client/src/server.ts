import 'server-only';
import axios from 'axios';
import { createAdmissionGate, AdmissionError } from './admission';
import { ApiError, readResponse, type Schema } from './response';

type UpstreamRequest = Readonly<{
    method?: 'GET' | 'POST';
    data?: unknown;
    headers: Readonly<Record<string, string>>;
}>;

export function createUpstreamClient(
    limits: { global: number; parent: number; tenant: number },
    timeoutMs: number,
) {
    const gate = createAdmissionGate(limits);
    const transport = axios.create({
        adapter: 'http',
        maxRedirects: 0,
        responseType: 'text',
        validateStatus: () => true,
    });
    return async function call<T>(
        parentId: string,
        tenantId: string,
        url: URL,
        schema: Schema<T>,
        init: UpstreamRequest,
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
            const response = await transport.request<string>({
                ...init,
                url: url.href,
                headers: { ...init.headers, 'Cache-Control': 'no-store' },
                signal,
            });
            return readResponse(response, schema);
        } catch (error) {
            if (signal.aborted) throw new ApiError(504, 'Upstream timeout');
            if (error instanceof ApiError) throw error;
            throw new ApiError(502);
        } finally {
            release();
        }
    };
}
