"use client";
import { PageTemplate, FormSection, ScreenTemplateProvider } from '@company/screen-templates';
import { SCREEN_IDS } from '../catalogue';
import { ComponentConfigurationProvider } from '@framework/design-system';
import { resolvePresentation, resolveScreenTemplate, type AppContext } from '@company/platform-context';
export function DashboardScreen({ctx,count}:{ctx:AppContext;count:number}) {
    return <ComponentConfigurationProvider screenId={SCREEN_IDS.dashboard} configuration={resolvePresentation(ctx.tenantId,ctx.productId)}><ScreenTemplateProvider configuration={resolveScreenTemplate(ctx.tenantId,ctx.productId,SCREEN_IDS.dashboard)}><section data-screen-id={SCREEN_IDS.dashboard}><PageTemplate title="Dashboard"><FormSection configId="section.workspace" title="Current workspace"><p>Tenant: {ctx.tenantId} · Product: {ctx.productId}</p><p>Customer count: {count}</p><p>Permissions: {ctx.permissions.join(', ')}</p></FormSection></PageTemplate></section></ScreenTemplateProvider></ComponentConfigurationProvider>;
}
