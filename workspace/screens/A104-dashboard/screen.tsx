"use client";
import type { ReactNode } from 'react';
import { PageTemplate, FormSection, ScreenTemplateProvider } from '@company/screen-templates';
import { SCREEN_IDS } from '../catalogue';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
export function DashboardScreen({ctx,count,configuration}:{ctx:AppContext;count:ReactNode;configuration:PageConfiguration}) {
    return <ComponentConfigurationProvider screenId={SCREEN_IDS.dashboard} configuration={configuration.components}><ScreenTemplateProvider configuration={configuration.template}><section data-screen-id={SCREEN_IDS.dashboard}><PageTemplate title="Dashboard"><FormSection configId="section.workspace" title="Current workspace"><p>Tenant: {ctx.tenantId} · Product: {ctx.productId}</p><p>Customer count: {count}</p><p>Permissions: {ctx.permissions.join(', ')}</p></FormSection></PageTemplate></section></ScreenTemplateProvider></ComponentConfigurationProvider>;
}
