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
type Input = { count: ReactNode };
const labels = {
    en: {
        dashboard: 'Dashboard',
        workspace: 'Current workspace',
        tenant: 'Tenant',
        product: 'Product',
        count: 'Customer count',
        permissions: 'Permissions',
    },
    ja: {
        dashboard: 'ダッシュボード',
        workspace: '現在のワークスペース',
        tenant: 'テナント',
        product: '商品',
        count: '顧客数',
        permissions: '権限',
    },
} as const;
function DashboardContent({ context, input }: ScreenProps<Input, AppContext>) {
    const ctx = context.workspace;
    const text = labels[ctx.locale];
    return (
        <div lang={ctx.locale}>
            <PageTemplate title={text.dashboard}>
                <FormSection configId="section.workspace" title={text.workspace}>
                    <p>
                        {text.tenant}: {ctx.tenantId} · {text.product}: {ctx.productId}
                    </p>
                    <p>
                        {text.count}: {input.count}
                    </p>
                    <p>
                        {text.permissions}: {ctx.permissions.join(', ')}
                    </p>
                </FormSection>
            </PageTemplate>
        </div>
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
