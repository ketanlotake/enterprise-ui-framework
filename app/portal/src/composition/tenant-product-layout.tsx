import 'server-only';
import type { ReactNode } from 'react';
import { scopeKey, type AppContext } from '#app/configuration/scope.ts';
import { TenantApplicationShell } from '#app/shell/index.tsx';
import { resolveTenantPolicy } from '#app/configuration/index.ts';
import type { Brand } from '#framework/design-system/index.tsx';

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
