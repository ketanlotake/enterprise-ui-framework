"use client";
import dynamic from 'next/dynamic';
import type { AppContext } from '@company/platform-context';
// Static import specifiers let Next create separate product chunks.
const Life = dynamic<{ ctx: AppContext }>(() => import('./variants/life'));
const Health = dynamic<{ ctx: AppContext }>(() => import('./variants/health'));
const hosts = Object.freeze({ life: Life, health: Health });
export function ApplicationComposition({ ctx }: { ctx: AppContext }) {
    const Host = hosts[ctx.productId];
    return <Host ctx={ctx}/>;
}
