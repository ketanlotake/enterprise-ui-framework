'use client';
import {
    defineScreen,
    noInitialization,
    ScreenRuntime,
    type ScreenProps,
} from '#framework/screen-engine/index.ts';
import type { ReactNode } from 'react';
import { PageTemplate, FormSection, ScreenRenderer } from '#app/templates/index.tsx';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import type { AppContext } from '#app/configuration/scope.ts';
import type { PageConfiguration } from '#app/configuration/snapshot.ts';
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
        <ScreenRenderer configuration={configuration}>
            <ScreenRuntime
                definition={dashboardDefinition}
                workspace={ctx}
                input={{ customerCount: count }}
            />
        </ScreenRenderer>
    );
}
