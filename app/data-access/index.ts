/** Browser data operations and shared transport contracts. Business navigation uses Server Actions. */
export * from './contracts';
export { ApiError } from '#framework/http-client/response.ts';
import { defineEndpoint } from '#framework/http-client/browser.ts';
import { contextSchema, customersSchema } from './contracts';

export const getCustomers = defineEndpoint({
    method: 'GET',
    request: contextSchema.pick({ tenantId: true, productId: true }),
    path: (scope) => `/api/${encodeURIComponent(scope.tenantId)}/${scope.productId}/customers`,
    response: customersSchema,
});
