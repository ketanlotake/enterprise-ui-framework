import { apiScope, failure, ok } from '../../../../../src/bff';
import { getCustomersServer } from '@company/data-access/server';
export async function GET(_req: Request, { params }: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) { try {
    const { tenant, product } = await params;
    return ok(await getCustomersServer(await apiScope(tenant, product)));
}
catch (e) {
    return failure(e);
} }
