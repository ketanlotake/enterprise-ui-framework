import { defineApi } from '../../../../../src/api/bff';
import { customerSearchService } from '../../../../../src/api/services';
import { customerSearchSchema } from '@company/data-access';
import { RequestError, readJson } from '@framework/request-pipeline';
export const runtime = 'nodejs';
export const POST = defineApi({
    permission: 'customer:read',
    requireOrigin: true,
    parse: async (request) => {
        const result = customerSearchSchema.safeParse(await readJson(request));
        if (!result.success) throw new RequestError(400);
        return result.data;
    },
    execute: (context, input) => customerSearchService.executionDomain(context, input),
});
