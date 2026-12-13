'use client';
// Input: Authorized context, prepared customer count and page configuration.
// Flow: Install component/template providers; run explicit no-op START; render workspace data.
// Output: Dashboard showing tenant, product, customer count and permissions.

import {
    defineScreen,
    noInitialization,
    ScreenRuntime,
    type ScreenProps,
} from '@company/screen-engine';
import type { ReactNode } from 'react';
import { PageTemplate, FormSection, ScreenTemplateProvider } from '@company/screen-templates';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
type Input = { count: ReactNode };
function DashboardContent({ context, input }: ScreenProps<Input, AppContext>) {
    const ctx = context.workspace;
    return (
        <PageTemplate title="Dashboard">
            <FormSection configId="section.workspace" title="Current workspace">
                <p>
                    Tenant: {ctx.tenantId} · Product: {ctx.productId}
                </p>
                <p>Customer count: {input.count}</p>
                <p>Permissions: {ctx.permissions.join(', ')}</p>
            </FormSection>
        </PageTemplate>
    );
}
export const dashboardDefinition = defineScreen({
    id: SCREEN_IDS.dashboard,
    Component: DashboardContent,
    START: noInitialization,
});
export function DashboardScreen({
    ctx,
    count,
    configuration,
}: {
    ctx: AppContext;
    count: ReactNode;
    configuration: PageConfiguration;
}) {
    return (
        <ComponentConfigurationProvider
            screenId={SCREEN_IDS.dashboard}
            configuration={configuration.components}
        >
            <ScreenTemplateProvider configuration={configuration.template}>
                <ScreenRuntime definition={dashboardDefinition} workspace={ctx} input={{ count }} />
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
