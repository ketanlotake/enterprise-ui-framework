'use client';
import { defineScreen, ScreenRuntime, type ScreenProps } from '@company/screen-engine';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
import { getCustomers, type Customer } from '@company/data-access';
import { CustomerSearchComposition } from './composition';
import { customerSearchPresentation } from './presentation';
type CustomerSearchInput = undefined;
type CustomerSearchStartData = { customers: Customer[] };
function CustomerSearchContent({
    context,
    startData,
}: ScreenProps<CustomerSearchInput, AppContext, CustomerSearchStartData>) {
    return (
        <CustomerSearchComposition
            ctx={context.workspace}
            initialCustomers={startData.customers}
            presentation={customerSearchPresentation}
        />
    );
}
const customerSearchDefinition = defineScreen({
    id: SCREEN_IDS.customers,
    Component: CustomerSearchContent,
    START: async ({ workspace, signal }) => ({
        customers: await getCustomers(workspace, signal),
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
            <ScreenTemplateProvider
                configuration={configuration.template}
                sharedComponents={configuration.sharedComponents}
                sharedPresentation={configuration.sharedPresentation}
            >
                <ScreenRuntime
                    definition={customerSearchDefinition}
                    workspace={ctx}
                    input={undefined}
                />
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
