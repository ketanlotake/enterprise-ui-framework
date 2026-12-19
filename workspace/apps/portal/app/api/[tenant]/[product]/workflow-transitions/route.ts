import { defineApi } from '../../../../../src/api/bff';
import { workflowService } from '../../../../../src/api/services';
import { RequestError, readJson } from '@framework/request-pipeline';
import { workflowTransitionSchema } from '@company/data-access';

export const runtime = 'nodejs';
export const POST = defineApi({
    permission: 'application:create',
    requireOrigin: true,
    status: 200,
    parse: async (request) => {
        const result = workflowTransitionSchema.safeParse(await readJson(request));
        if (!result.success) throw new RequestError(400);
        return result.data;
    },
    execute: async (context, input) => {
        const { workflowId, version, screenId, receiptId, payment } =
            await workflowService.executionDomain(context, input);
        return { workflowId, version, screenId, receiptId, payment };
    },
});
