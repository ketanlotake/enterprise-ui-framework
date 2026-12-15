import 'server-only';
import type { ReactNode } from 'react';
import { scopeKey, type AppContext } from '@workspace/scope';
import { TenantApplicationShell } from '@company/platform-shell';
import { resolveTenantPolicy } from '@company/platform-context';
import type { Brand } from '@company/design-system';

/** The authorized page owns its provider lifetime. No second access request in a layout. */
export function TenantProductLayout({
    context,
    brand,
    children,
}: {
    context: AppContext;
    brand?: Brand;
    children: ReactNode;
}) {
    return (
        <TenantApplicationShell
            key={JSON.stringify(scopeKey(context))}
            context={context}
            brand={brand ?? resolveTenantPolicy(context.tenantId, context.productId).brand}
        >
            {children}
        </TenantApplicationShell>
    );
}
