import { NextResponse } from 'next/server';
import { clearSession, sameOrigin } from '../../../../src/access/session';
export async function POST(req: Request) {
    if (!sameOrigin(req)) return new Response('Forbidden', { status: 403 });
    await clearSession();
    return NextResponse.redirect(new URL('/login', process.env.APP_ORIGIN ?? req.url), 303);
}
