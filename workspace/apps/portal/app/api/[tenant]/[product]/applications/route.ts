// Input: POST request with application JSON and route scope.
// Flow: Apply endpoint permission/origin checks; parse schema; delegate to application service.
// Output: HTTP 201 receipt or a pipeline rejection.

import { defineApi } from '../../../../../src/bff';
import { applicationService } from '../../../../../src/services';
import { RequestError, readJson } from '@framework/request-pipeline';
import { applicationSchema } from '@company/data-access';
export const runtime = 'nodejs';
export const POST = defineApi({
    permission: 'application:create',
    requireOrigin: true,
    status: 201,
    parse: async (request) => {
        const result = applicationSchema.safeParse(await readJson(request));
        if (!result.success) throw new RequestError(400);
        return result.data;
    },
    execute: (context, input) => applicationService.executionDomain(context, input),
});
