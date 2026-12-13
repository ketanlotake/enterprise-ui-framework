'use client';
import { defineScreen, ScreenRuntime, type ScreenProps } from '@company/screen-engine';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import {
    CustomersScreen,
    type CustomerPresentationFacts,
} from '@company/customer';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { ConditionalPresentationSpec } from '@framework/configuration';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
import { getCustomers, type Customer } from '@company/data-access';
type Input = undefined;
type StartData = { customers: Customer[] };
/** Local rules: recomputed when the screen-owned customer data refreshes. */
export const customerSearchPresentation = {
    ids: ['field.filter'],
    rules: [
        {
            when: ({ count, status }) => status !== 'error' && count === 0,
            components: {
                'field.filter': {
                    description: 'No customers are currently available. Refresh to check again.',
                    disabled: true,
                },
            },
        },
        {
            tenantId: 'delta-12',
            productId: 'life',
            when: ({ count, status }) => status !== 'error' && count === 0,
            components: {
                'field.filter': {
                    description:
                        'No policyholders are currently available. Refresh to check again.',
                },
            },
        },
    ],
} as const satisfies ConditionalPresentationSpec<CustomerPresentationFacts>;
function CustomerSearchContent({ context, startData }: ScreenProps<Input, AppContext, StartData>) {
    return (
        <CustomersScreen
            ctx={context.workspace}
            initialCustomers={startData.customers}
            presentation={customerSearchPresentation}
        />
    );
}
export const customerSearchDefinition = defineScreen({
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
