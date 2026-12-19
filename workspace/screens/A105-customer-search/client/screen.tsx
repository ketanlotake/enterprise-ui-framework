'use client';
import { defineScreen, ScreenRuntime, type ScreenProps } from '@company/screen-engine';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { CustomersScreen } from '@company/customer';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
import { searchCustomers, CUSTOMER_PAGE_SIZE, type CustomerPage } from '@company/data-access';
type Input = undefined;
type StartData = { page: CustomerPage };
import { customerSearchPresentation } from './presentation';
export { customerSearchPresentation } from './presentation';
function CustomerSearchContent({ context, startData }: ScreenProps<Input, AppContext, StartData>) {
    return (
        <CustomersScreen
            ctx={context.workspace}
            initialPage={startData.page}
            presentation={customerSearchPresentation}
        />
    );
}
export const customerSearchDefinition = defineScreen({
    id: SCREEN_IDS.customers,
    Component: CustomerSearchContent,
    START: async ({ workspace, signal }) => ({
        page: await searchCustomers(
            workspace,
            { query: '', offset: 0, limit: CUSTOMER_PAGE_SIZE },
            signal,
        ),
    }),
});
export function CustomerSearchScreen({
    ctx,
    configuration,
}: {
    ctx: AppContext;
    configuration: PageConfiguration;
}) {
    return (
        <ComponentConfigurationProvider
            screenId={SCREEN_IDS.customers}
            configuration={configuration.components}
        >
            <ScreenTemplateProvider configuration={configuration.template}>
                <ScreenRuntime
                    definition={customerSearchDefinition}
                    workspace={ctx}
                    input={undefined}
                />
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
