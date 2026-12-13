// Input: Matched incoming Next.js request.
// Flow: Create pass-through response and apply security headers.
// Output: Response that continues to the protected route.

import { NextResponse, type NextRequest } from 'next/server';
// Network-boundary convenience only. Every protected page/route checks identity again.
export function proxy(_req: NextRequest) {
    const res = NextResponse.next();
    res.headers.set('X-Content-Type-Options', 'nosniff');
    res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    return res;
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
