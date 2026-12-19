'use client';
import { defineScreen, ScreenRuntime, type ScreenProps } from '@company/screen-engine';
import { ScreenRenderer } from '@workspace/screen-templates';
import { SCREEN_IDS } from '#workspace/screen-identities';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration, ScreenConfiguration } from '@workspace/configuration-types';
import { getCustomers, type Customer } from '@company/data-access';
import { CustomerSearchComposition } from './composition';
import { customerSearchPresentation } from './rules';
type CustomerSearchInput = ScreenConfiguration<'A105'>['screenActions'];
type CustomerSearchStartData = { customers: Customer[] };
function CustomerSearchContent({
    context,
    startData,
    input,
}: ScreenProps<CustomerSearchInput, AppContext, CustomerSearchStartData>) {
    return (
        <CustomerSearchComposition
            ctx={context.workspace}
            refresh={input.REFRESH}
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
    if (!('REFRESH' in configuration.screenActions))
        throw Error('Customer search actions required');
    return (
        <ScreenRenderer
            screenId={SCREEN_IDS.customers}
            components={configuration.components}
            template={configuration.template}
            sharedComponents={configuration.sharedComponents}
            sharedPresentation={configuration.rules.sharedPresentation}
        >
            <ScreenRuntime
                definition={customerSearchDefinition}
                workspace={ctx}
                input={configuration.screenActions}
            />
        </ScreenRenderer>
    );
}
