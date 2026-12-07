import 'server-only';
import { getUser } from './session';
import { isTenant, isProduct } from '@company/platform-context';
import { ApiError } from '@company/data-access';
export async function apiScope(tenant: string, product: string) { if (!isTenant(tenant) || !isProduct(product))
    throw new ApiError(404); const userId = await getUser(); if (!userId)
    throw new ApiError(401); return { tenantId: tenant, productId: product, userId }; }
export function failure(e: unknown) { const status = e instanceof ApiError ? e.status : 502; return Response.json({ error: status === 502 ? 'Backend unavailable' : 'Request rejected' }, { status, headers: { 'Cache-Control': 'private, no-store' } }); }
export function ok(body: unknown, status = 200) { return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } }); }
