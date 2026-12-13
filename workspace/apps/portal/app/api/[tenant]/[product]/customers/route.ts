// Input: GET request with tenant/product route scope.
// Flow: Require customer-read permission; use empty input; delegate to customer service.
// Output: Customer list or a pipeline rejection.

import { defineApi } from '../../../../../src/bff';
import { customerService } from '../../../../../src/services';
export const runtime = 'nodejs';
export const GET = defineApi({
    permission: 'customer:read',
    parse: async () => undefined,
    execute: (context, input) => customerService.executionDomain(context, input),
});
