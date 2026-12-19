/** Browser data operations and shared transport contracts. Business navigation uses Server Actions. */
export * from './contracts';
export { ApiError, readResponse } from '@framework/http-response';
import { BrowserApiClient } from '@framework/browser-http';
import type { AppContext } from '@workspace/scope';
import { customersSchema } from './contracts';

const browserApi = new BrowserApiClient();
type BrowserApiScope = Pick<AppContext, 'tenantId' | 'productId'>;
export function getCustomers(ctx: BrowserApiScope, signal?: AbortSignal) {
    return browserApi.request(
        `/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/customers`,
        customersSchema,
        { signal },
    );
}
