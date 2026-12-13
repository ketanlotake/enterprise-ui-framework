// Input: Demo user, signed cookie, configured secret or request origin.
// Flow: Create/verify/clear session cookies and compare request origin.
// Output: Session user or null; cookie operations and origin decision.

import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { isDemoUser, type DemoUser } from './demo-access';
const NAME = 'demo_session';
type User = DemoUser;
function secret() {
    const s = process.env.DEMO_SESSION_SECRET;
    if (process.env.DEMO_MODE !== 'true' || !s || s.length < 32)
        throw new Error('Demo authentication disabled');
    return s;
}
function sign(payload: string) {
    return createHmac('sha256', secret()).update(payload).digest('base64url');
}
export async function createSession(user: User) {
    const payload = `${user}.${Math.floor(Date.now() / 1000) + 3600}`;
    const jar = await cookies();
    jar.set(NAME, `${payload}.${sign(payload)}`, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.DEMO_SECURE_COOKIE === 'true',
        path: '/',
        maxAge: 3600,
    });
}
export async function getUser(): Promise<User | null> {
    if (process.env.DEMO_MODE !== 'true') return null;
    const token = (await cookies()).get(NAME)?.value;
    if (!token) return null;
    const [user, expiry, signature, ...extra] = token.split('.');
    if (
        extra.length ||
        !user ||
        !expiry ||
        !signature ||
        !isDemoUser(user) ||
        !Number.isFinite(Number(expiry)) ||
        Number(expiry) <= Date.now() / 1000
    )
        return null;
    const a = Buffer.from(signature);
    const b = Buffer.from(sign(`${user}.${expiry}`));
    return a.length === b.length && timingSafeEqual(a, b) ? user : null;
}
export async function clearSession() {
    (await cookies()).delete(NAME);
}
// Explicit configured origin is required when behind a reverse proxy.
export function sameOrigin(req: Request) {
    return req.headers.get('origin') === (process.env.APP_ORIGIN ?? new URL(req.url).origin);
}
