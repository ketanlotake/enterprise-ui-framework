/** Browser data operations and shared transport contracts. Business navigation uses Server Actions. */
export * from './contracts';
export { ApiError, readResponse } from '@framework/http-response';
import { BrowserApiClient } from '@framework/browser-http';
import type { AppContext } from '@workspace/scope';
import { customerPageSchema, type CustomerSearch } from './contracts';

const browserApi = new BrowserApiClient();
type BrowserApiScope = Pick<AppContext, 'tenantId' | 'productId'>;
export function searchCustomers(ctx: BrowserApiScope, query: CustomerSearch, signal?: AbortSignal) {
    return browserApi.request(
        `/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/customer-search`,
        customerPageSchema,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(query),
            signal,
        },
    );
}
