import axios from 'axios';
import { SESSION_EXPIRED_EVENT } from '#framework/contracts/index.ts';
import { ApiError, readResponse, type Schema } from './response';

/** Scope and body are explicit, validated inputs; never read from global business state. */
type Endpoint<Input, Result> = Readonly<{
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: (input: Input) => string;
    request: Schema<Input>;
    body?: (input: Input) => unknown;
    response: Schema<Result>;
}>;

const transport = axios.create({
    adapter: 'fetch',
    fetchOptions: { cache: 'no-store', redirect: 'error' },
    responseType: 'text',
    validateStatus: () => true,
});

export class BrowserApiClient {
    async request<Input, Result>(
        endpoint: Endpoint<Input, Result>,
        input: Input,
        callerSignal?: AbortSignal,
    ): Promise<Result> {
        const validated = endpoint.request.parse(input);
        const path = endpoint.path(validated);
        if (!path.startsWith('/api/')) throw new Error('Invalid API path');
        const origin = window.location.origin;
        const url = new URL(path, origin);
        if (url.origin !== origin || !url.pathname.startsWith('/api/'))
            throw new Error('Invalid API path');
        const timeout = AbortSignal.timeout(15_000);
        const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout;
        const data = endpoint.body?.(validated);
        let response;
        try {
            response = await transport.request<string>({
                url: url.href,
                method: endpoint.method,
                data,
                signal,
            });
        } catch {
            if (callerSignal?.aborted) throw callerSignal.reason;
            if (timeout.aborted) throw new ApiError(504, 'Request timeout');
            throw new ApiError(502);
        }
        signal.throwIfAborted();
        if (response.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        return readResponse(response, endpoint.response);
    }
}

const browserApi = new BrowserApiClient();

/** Define a service once. Screen callers receive a typed, cancellable API function. */
export function defineEndpoint<Input, Result>(definition: Endpoint<Input, Result>) {
    const endpoint = Object.freeze({ ...definition });
    return (input: Input, signal?: AbortSignal) => browserApi.request(endpoint, input, signal);
}
