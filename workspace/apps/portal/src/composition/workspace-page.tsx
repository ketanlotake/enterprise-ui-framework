import 'server-only';
import type { ReactNode } from 'react';
import { scopeKey, type AppContext } from '@workspace/scope';
import { PlatformProviders } from '@company/platform-shell';
import { resolveTenantPolicy } from '@company/platform-context';
import type { Brand } from '@company/design-system';

/** The authorized page owns its provider lifetime. No second access request in a layout. */
export function WorkspacePage({
    ctx,
    brand,
    children,
}: {
    ctx: AppContext;
    brand?: Brand;
    children: ReactNode;
}) {
    return (
        <PlatformProviders
            key={JSON.stringify(scopeKey(ctx))}
            ctx={ctx}
            brand={brand ?? resolveTenantPolicy(ctx.tenantId, ctx.productId).brand}
        >
            {children}
        </PlatformProviders>
    );
}
