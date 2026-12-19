'use client';
import { defineScreen, ScreenRuntime, type ScreenProps } from '#framework/screen-engine/index.ts';
import { ScreenRenderer } from '#app/templates/index.tsx';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import type { AppContext } from '#app/configuration/scope.ts';
import type { PageConfiguration, ScreenConfiguration } from '#app/configuration/snapshot.ts';
import { getCustomers, type Customer } from '#app/data-access/index.ts';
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
        <ScreenRenderer configuration={configuration}>
            <ScreenRuntime
                definition={customerSearchDefinition}
                workspace={ctx}
                input={configuration.screenActions}
            />
        </ScreenRenderer>
    );
}
