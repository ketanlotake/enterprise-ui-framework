'use client';
// Input: Authorized context, page configuration and scoped query client.
// Flow: Install providers; START fetches the customer query; apply live presentation rules.
// Output: Customer search UI initialized with the fetched customer count.

import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { defineScreen, ScreenRuntime, type ScreenProps } from '@company/screen-engine';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import {
    CustomersScreen,
    customerListOptions,
    type CustomerPresentationFacts,
} from '@company/customer';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { ConditionalPresentationSpec } from '@framework/configuration';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
type Input = { queryClient: QueryClient };
type StartData = { count: number };
/** Local rules: recomputed when the scoped customer query refreshes, not cached globally. */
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
            initialCount={startData.count}
            presentation={customerSearchPresentation}
        />
    );
}
export const customerSearchDefinition = defineScreen({
    id: SCREEN_IDS.customers,
    Component: CustomerSearchContent,
    START: async ({ input, workspace }) => {
        const customers = await input.queryClient.fetchQuery(customerListOptions(workspace));
        return { count: customers.length };
    },
});
export function CustomerSearchScreen({
    ctx,
    configuration,
}: {
    ctx: AppContext;
    configuration: PageConfiguration;
}) {
    const queryClient = useQueryClient();
    return (
        <ComponentConfigurationProvider
            screenId={SCREEN_IDS.customers}
            configuration={configuration.components}
        >
            <ScreenTemplateProvider configuration={configuration.template}>
                <ScreenRuntime
                    definition={customerSearchDefinition}
                    workspace={ctx}
                    input={{ queryClient }}
                />
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
