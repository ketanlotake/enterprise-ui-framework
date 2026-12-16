'use client';
import { useState } from 'react';
import {
    AppField,
    AppButton,
    useScreenConfiguration,
    ConditionalPresentation,
    EnterpriseTable,
} from '@company/design-system';
import {
    ErrorState,
    SearchListTemplate,
    ScreenTemplateProvider,
    useScreenTemplate,
} from '@company/screen-templates';
import { ActionRegion, resultAction, useScreenActions } from '@company/screen-engine';
import { tenantPath, type AppContext } from '@workspace/scope';
import type { ConditionalPresentationSpec, ScreenFacts } from '@framework/configuration';
import { getCustomers, type Customer } from '@company/data-access';
export type CustomerPresentationFacts = ScreenFacts<
    { filter: string },
    { count: number | undefined; status: 'pending' | 'success' | 'error' }
>;
export function CustomerSearchComposition({
    ctx,
    initialCustomers,
    presentation,
}: {
    ctx: AppContext;
    initialCustomers: Customer[];
    presentation?: ConditionalPresentationSpec<CustomerPresentationFacts>;
}) {
    const configuredTemplate = useScreenTemplate();
    const [filter, setFilter] = useState('');
    const [customers, setCustomers] = useState(initialCustomers);
    const actions = useScreenActions({
        REFRESH: resultAction({
            execute: (signal) => getCustomers(ctx, signal),
            apply: setCustomers,
            loading: { type: 'section', target: 'results' },
        }),
    });
    const isFetching = actions.busy;
    const status = actions.state.status === 'error' ? 'error' : 'success';
    // Both search templates belong to this screen. An empty successful result needs no
    // separate filter sidebar; keep the last result while refreshing, and restore the
    // authorized configured layout on recovery or failure. The draft filter and action
    // controller live above the layout, so changing templates cannot reset them.
    const effectiveTemplate =
        configuredTemplate.templateId === 'search-side-filter' &&
        status === 'success' &&
        customers.length === 0
            ? { ...configuredTemplate, templateId: 'search-stacked' }
            : configuredTemplate;
    const content = (
        <ScreenTemplateProvider configuration={effectiveTemplate}>
            <CustomerResults
                customers={customers}
                isFetching={isFetching}
                isError={status === 'error'}
                onRefresh={() => void actions.run('REFRESH')}
                filter={filter}
                setFilter={setFilter}
            />
        </ScreenTemplateProvider>
    );
    if (!presentation) return content;
    const facts: CustomerPresentationFacts = {
        form: { filter },
        backend: {
            count: status === 'error' ? undefined : customers.length,
            status: isFetching ? 'pending' : status,
        },
    };
    return (
        <ConditionalPresentation
            scope={ctx}
            ancestry={tenantPath(ctx.tenantId)}
            facts={facts}
            spec={presentation}
        >
            {content}
        </ConditionalPresentation>
    );
}
function CustomerResults({
    customers,
    isFetching,
    isError,
    onRefresh,
    filter,
    setFilter,
}: {
    customers: Customer[];
    isFetching: boolean;
    isError: boolean;
    onRefresh: () => void;
    filter: string;
    setFilter: (value: string) => void;
}) {
    const { screenId, configuration } = useScreenConfiguration();
    const columns = [
        { id: 'name' as const, label: 'Name' },
        { id: 'email' as const, label: 'Email' },
    ]
        .map((col, index) => ({
            ...col,
            index,
            config: configuration[screenId + '.column.' + col.id],
        }))
        .filter((col) => col.id === 'name' || col.config?.visible !== false)
        .sort((a, b) => (a.config?.order ?? a.index * 10) - (b.config?.order ?? b.index * 10));
    const rows = customers.filter((customer) =>
        `${customer.name} ${customer.email}`.toLowerCase().includes(filter.toLowerCase()),
    );
    return (
        <SearchListTemplate
            title="Customers"
            filters={
                <>
                    <AppField
                        configId="field.filter"
                        label="Search customers"
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                    />
                    <AppButton
                        configId="action.clearFilter"
                        configurableVisibility
                        variant="outlined"
                        onClick={() => setFilter('')}
                    >
                        Clear search
                    </AppButton>
                    <AppButton variant="outlined" disabled={isFetching} onClick={onRefresh}>
                        Refresh customers
                    </AppButton>
                </>
            }
        >
            <ActionRegion busy={isFetching} label="Refreshing customers…">
                {isError ? (
                    <ErrorState message="Could not refresh customers. Refresh to retry." />
                ) : customers.length === 0 ? (
                    <p role="status">No customers found.</p>
                ) : (
                    <EnterpriseTable
                        label="Customers"
                        columns={columns.map((col) => ({
                            id: col.id,
                            label: col.config?.label ?? col.label,
                            render: (customer: Customer) => customer[col.id],
                        }))}
                        rows={rows}
                        rowId={(customer) => customer.id}
                        busy={isFetching}
                        empty="No customers found."
                    />
                )}
            </ActionRegion>
        </SearchListTemplate>
    );
}
