'use client';
import dynamic from 'next/dynamic';
import type { AppContext, ProductId } from '@workspace/scope';
import type { ApplicationEntryConfiguration } from '@workspace/configuration-types';
type Props = { ctx: AppContext; configuration: ApplicationEntryConfiguration };
// Static import specifiers let Next create separate product chunks.
const Life = dynamic<Props>(() => import('./products/life'));
const Health = dynamic<Props>(() => import('./products/health'));
const hosts = Object.freeze({ life: Life, health: Health } satisfies Record<
    ProductId,
    React.ComponentType<Props>
>);
export function ApplicationComposition({ ctx, configuration }: Props) {
    const Host = hosts[ctx.productId];
    return <Host ctx={ctx} configuration={configuration} />;
}
