// Input: Access adapter, endpoint contract, request and asynchronous route parameters.
// Flow: Check origin/scope/permission; freeze request context; parse; execute; map errors.
// Output: JSON response with correlation and timing headers.

import { createTimings } from './timing.ts';
export * from './timing.ts';
import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { WorkspaceContext } from '@framework/contracts';
export type RequestContext<C extends WorkspaceContext = WorkspaceContext> = Readonly<
    Omit<C, 'permissions'>
> & {
    readonly permissions: readonly C['permissions'][number][];
    readonly requestId: string;
};
export type RouteParams = { tenant: string; product: string };
export class RequestError extends Error {
    readonly status: number;
    constructor(status: number) {
        super('Request rejected');
        this.status = status;
    }
}
// Async-local state is for infrastructure correlation only. Business scope is explicit.
export const requestTrace = new AsyncLocalStorage<Readonly<{ requestId: string }>>();
export interface AccessAdapter<C extends WorkspaceContext = WorkspaceContext> {
    resolve(request: Request, params: RouteParams, requestId: string): Promise<C>;
    sameOrigin(request: Request): boolean;
}
export interface Service<Input, Output, C extends WorkspaceContext = WorkspaceContext> {
    executionDomain(context: RequestContext<C>, input: Input): Promise<Output>;
}
export interface Endpoint<Input, Output, C extends WorkspaceContext = WorkspaceContext> {
    readonly permission: C['permissions'][number];
    readonly requireOrigin?: boolean;
    readonly status?: number;
    readonly parse: (request: Request) => Promise<Input>;
    readonly execute: (context: RequestContext<C>, input: Input) => Promise<Output>;
}
export function createApiExecutor<C extends WorkspaceContext>(
    access: AccessAdapter<C>,
    errorStatus: (error: unknown) => number,
) {
    return function defineApi<Input, Output>(endpoint: Endpoint<Input, Output, C>) {
        return async (request: Request, { params }: { params: Promise<RouteParams> }) => {
            // 1. Create correlation and timing state for this request only.
            const requestId = randomUUID();
            const timings = createTimings();
            const headers = () => ({
                'Cache-Control': 'private, no-store',
                'X-Request-ID': requestId,
                'Server-Timing': timings.header(),
            });
            return requestTrace.run(Object.freeze({ requestId }), async () => {
                try {
                    // 2. Authorize origin, resolved scope and endpoint permission.
                    if (endpoint.requireOrigin && !access.sameOrigin(request))
                        throw new RequestError(403);
                    const route = await params;
                    const resolved = await timings.measure('access', () =>
                        access.resolve(request, route, requestId),
                    );
                    if (resolved.tenantId !== route.tenant || resolved.productId !== route.product)
                        throw new RequestError(403);
                    if (!resolved.permissions.includes(endpoint.permission))
                        throw new RequestError(403);
                    // 3. Create an immutable context before parsing the request.
                    const context = Object.freeze({
                        ...resolved,
                        permissions: Object.freeze([...resolved.permissions]),
                        requestId,
                    }) as RequestContext<C>;
                    // 4. Parse input and execute the service with the explicit context.
                    const input = await timings.measure('parse', () => endpoint.parse(request));
                    const result = await timings.measure('service', () =>
                        endpoint.execute(context, input),
                    );
                    // 5. Return the result with private-cache and correlation headers.
                    return Response.json(result, {
                        status: endpoint.status ?? 200,
                        headers: headers(),
                    });
                } catch (error) {
                    // Map errors to a safe response without exposing backend details.
                    const status =
                        error instanceof RequestError ? error.status : errorStatus(error);
                    return Response.json(
                        { error: status >= 500 ? 'Backend unavailable' : 'Request rejected' },
                        {
                            status,
                            headers: {
                                ...headers(),
                                ...([429, 503].includes(status) ? { 'Retry-After': '1' } : {}),
                            },
                        },
                    );
                }
            });
        };
    };
}
/** Bounded JSON input; refuse unsupported media types and oversized bodies. */
export async function readJson(request: Request, maxBytes = 64 * 1024): Promise<unknown> {
    if (
        request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !==
        'application/json'
    )
        throw new RequestError(415);
    if (!request.body) throw new RequestError(400);
    const reader = request.body.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let bytes = 0,
        text = '';
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > maxBytes) {
                await reader.cancel();
                throw new RequestError(413);
            }
            text += decoder.decode(value, { stream: true });
        }
        return JSON.parse(text + decoder.decode());
    } catch (error) {
        if (error instanceof RequestError) throw error;
        throw new RequestError(400);
    } finally {
        reader.releaseLock();
    }
}
