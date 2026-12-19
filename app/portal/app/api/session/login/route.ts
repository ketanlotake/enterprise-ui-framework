import { NextResponse } from 'next/server';
import { createSession, sameOrigin } from '../../../../src/access/session';
import { isDemoUser } from '../../../../src/access/demo-access';
export async function POST(req: Request) {
    if (process.env.DEMO_MODE !== 'true') return new Response('Disabled', { status: 404 });
    if (!sameOrigin(req)) return new Response('Forbidden', { status: 403 });
    const user = (await req.formData()).get('user');
    if (!isDemoUser(user)) return new Response('Invalid user', { status: 400 });
    await createSession(user);
    return NextResponse.redirect(new URL('/select', process.env.APP_ORIGIN ?? req.url), 303);
}
