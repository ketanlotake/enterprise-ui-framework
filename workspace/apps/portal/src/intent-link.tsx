'use client';
// Input: Destination href and link content.
// Flow: Render navigation link with existing intent-based prefetch behavior.
// Output: Interactive workspace navigation link.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, type ReactNode } from 'react';
/** Prefetch only the explicitly indicated destination, never the entire workspace catalogue. */
export function IntentLink({ href, children }: { href: string; children: ReactNode }) {
    const router = useRouter(),
        last = useRef(0);
    function warm() {
        if (Date.now() - last.current < 30_000) return;
        last.current = Date.now();
        router.prefetch(href);
    }
    return (
        <Link href={href} prefetch={false} onMouseEnter={warm} onFocus={warm}>
            {children}
        </Link>
    );
}
