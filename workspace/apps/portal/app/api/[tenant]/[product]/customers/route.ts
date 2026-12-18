import { defineApi } from '../../../../../src/api/bff';
import { customerService } from '../../../../../src/api/services';
export const runtime = 'nodejs';
export const GET = defineApi({
    permission: 'customer:read',
    parse: async () => undefined,
    execute: customerService.executionDomain,
});
