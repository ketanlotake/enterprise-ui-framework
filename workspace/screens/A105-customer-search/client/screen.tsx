'use client';
import { defineScreen, ScreenRuntime, type ScreenProps } from '@company/screen-engine';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { CustomersScreen, type CustomerPresentationFacts } from '@company/customer';
import type { ConditionalPresentationSpec } from '@framework/configuration';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
import { getCustomers, type Customer } from '@company/data-access';
type CustomerSearchInput = undefined;
type CustomerSearchStartData = { customers: Customer[] };
/** Both local search input and the validated customer response drive presentation. */
export const customerSearchPresentation = {
    ids: ['field.filter', 'action.clearFilter'],
    optionalVisibility: ['action.clearFilter'],
    rules: [
        {
            when: ({ backend }) => backend.status !== 'error' && backend.count === 0,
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
            when: ({ backend }) => backend.status !== 'error' && backend.count === 0,
            components: {
                'field.filter': {
                    description:
                        'No policyholders are currently available. Refresh to check again.',
                },
            },
        },
    ],
    guards: [
        {
            when: ({ form, backend }) =>
                !form.filter.trim() || backend.status !== 'success' || !backend.count,
            components: { 'action.clearFilter': { visible: false } },
        },
    ],
} as const satisfies ConditionalPresentationSpec<CustomerPresentationFacts>;

function CustomerSearchContent({
    context,
    startData,
}: ScreenProps<CustomerSearchInput, AppContext, CustomerSearchStartData>) {
    return (
        <CustomersScreen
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
