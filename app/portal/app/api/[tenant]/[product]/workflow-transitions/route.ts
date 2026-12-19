import { defineApi } from '../../../../../src/api/bff';
import { processService } from '../../../../../src/api/services';
import { RequestError, readJson } from '#framework/request-pipeline/index.ts';
import { applicationTransitionSchema } from '#app/data-access/index.ts';

export const runtime = 'nodejs';
export const POST = defineApi({
    permission: 'application:create',
    requireOrigin: true,
    status: 200,
    parse: async (request) => {
        const result = applicationTransitionSchema.safeParse(await readJson(request));
        if (!result.success) throw new RequestError(400);
        return result.data;
    },
    execute: async (context, input) => {
        const { workflowId, version, screenId, receiptId, payment } =
            await processService.executionDomain(context, {
                processId: 'application',
                transition: input,
            });
        return { workflowId, version, screenId, receiptId, payment };
    },
});
