'use client';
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
type DashboardInput = { customerCount: ReactNode };
function DashboardContent({ context, input }: ScreenProps<DashboardInput, AppContext>) {
    const workspace = context.workspace;
    return (
        <PageTemplate title="Dashboard">
            <FormSection configId="section.workspace" title="Current workspace">
                <p>
                    Tenant: {workspace.tenantId} · Product: {workspace.productId}
                </p>
                <p>Customer count: {input.customerCount}</p>
                <p>Permissions: {workspace.permissions.join(', ')}</p>
            </FormSection>
        </PageTemplate>
    );
}
const dashboardDefinition = defineScreen({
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
            <ScreenTemplateProvider
                configuration={configuration.template}
                sharedComponents={configuration.sharedComponents}
                sharedPresentation={configuration.rules.sharedPresentation}
            >
                <ScreenRuntime
                    definition={dashboardDefinition}
                    workspace={ctx}
                    input={{ customerCount: count }}
                />
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
