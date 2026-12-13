'use client';
// Input: Authorized AppContext and resolved ApplicationConfiguration.
// Flow: Select the product host by product ID; load its statically declared dynamic chunk.
// Output: The selected product host rendered with the original context and configuration.

import dynamic from 'next/dynamic';
import type { AppContext, ProductId } from '@workspace/scope';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
type Props = { ctx: AppContext; configuration: ApplicationConfiguration };
// Static import specifiers let Next create separate product chunks.
const Life = dynamic<Props>(() => import('./variants/life'));
const Health = dynamic<Props>(() => import('./variants/health'));
const hosts = Object.freeze({ life: Life, health: Health } satisfies Record<
    ProductId,
    React.ComponentType<Props>
>);
export function ApplicationComposition({ ctx, configuration }: Props) {
    const Host = hosts[ctx.productId];
    return <Host ctx={ctx} configuration={configuration} />;
}
