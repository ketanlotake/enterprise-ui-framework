import { apiScope, failure, ok } from '../../../../../src/bff';
import { sameOrigin } from '../../../../../src/session';
import { applicationSchema, ApiError } from '@company/data-access';
import { createApplicationServer } from '@company/data-access/server';
export async function POST(req: Request, { params }: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) { try {
    if (!sameOrigin(req))
        throw new ApiError(403);
    const { tenant, product } = await params;
    const scope = await apiScope(tenant, product);
    let body: unknown;
    try {
        body = await req.json();
    }
    catch {
        throw new ApiError(400);
    }
    const parsed = applicationSchema.safeParse(body);
    if (!parsed.success)
        throw new ApiError(400);
    return ok(await createApplicationServer(scope, parsed.data), 201);
}
catch (e) {
    return failure(e);
} }
