// Input: POST request with existing session.
// Flow: Check origin; clear session.
// Output: 303 login redirect or forbidden response.

import { NextResponse } from 'next/server';
import { clearSession, sameOrigin } from '../../../../src/session';
export async function POST(req: Request) {
    if (!sameOrigin(req)) return new Response('Forbidden', { status: 403 });
    await clearSession();
    return NextResponse.redirect(new URL('/login', process.env.APP_ORIGIN ?? req.url), 303);
}
