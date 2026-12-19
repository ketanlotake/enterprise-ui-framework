import { defineApi } from '../../../../../src/api/bff';
import { applicationService } from '../../../../../src/api/services';
import { RequestError, readJson } from '#framework/request-pipeline/index.ts';
import { applicationSchema } from '#app/data-access/index.ts';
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
    execute: applicationService.executionDomain,
});
