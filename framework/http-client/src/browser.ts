import { SESSION_EXPIRED_EVENT } from '@framework/contracts';
import { readResponse, type Schema } from './response';
export class BrowserApiClient {
    async request<T>(path: string, schema: Schema<T>, init: RequestInit = {}) {
        if (!path.startsWith('/api/') || path.startsWith('//')) throw new Error('Invalid API path');
        const timeout = AbortSignal.timeout(15_000);
        const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
        const response = await fetch(path, {
            ...init,
            signal,
            credentials: 'same-origin',
            cache: 'no-store',
        });
        if (response.status === 401 && !signal.aborted && typeof window !== 'undefined')
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        return readResponse(response, schema);
    }
}
