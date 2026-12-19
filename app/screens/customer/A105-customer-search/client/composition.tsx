'use client';
import type { ScreenConfiguration } from '#app/configuration/snapshot.ts';
import { useState } from 'react';
import {
    AppField,
    AppButton,
    useScreenConfiguration,
    ConditionalPresentation,
    EnterpriseTable,
} from '#framework/design-system/index.tsx';
import {
    ErrorState,
    SearchListTemplate,
    ScreenTemplateProvider,
    useScreenTemplate,
} from '#app/templates/index.tsx';
import {
    ActionRegion,
    apiAction,
    bindScreenActions,
    useScreenActions,
} from '#framework/screen-engine/index.ts';
import { tenantPath, type AppContext } from '#app/configuration/scope.ts';
import type { ConditionalPresentationSpec, ScreenFacts } from '#framework/configuration/index.ts';
import { getCustomers, type Customer } from '#app/data-access/index.ts';
type CustomerRow = { id: string; displayName: string; emailAddress: string };

function toCustomerRows(customers: Customer[]): CustomerRow[] {
    return customers.map(({ id, name, email }) => ({
        id,
        displayName: name,
        emailAddress: email,
    }));
}

export type CustomerPresentationFacts = ScreenFacts<
    { filter: string },
    { count: number | undefined; status: 'pending' | 'success' | 'error' }
>;
export function CustomerSearchComposition({
    ctx,
    initialCustomers,
    refresh,
    presentation,
}: {
    ctx: AppContext;
    initialCustomers: Customer[];
    refresh: ScreenConfiguration<'A105'>['screenActions']['REFRESH'];
    presentation?: ConditionalPresentationSpec<CustomerPresentationFacts>;
}) {
    const configuredTemplate = useScreenTemplate();
    const [filter, setFilter] = useState('');
    const [customers, setCustomers] = useState(() => toCustomerRows(initialCustomers));
    const actions = useScreenActions(
        bindScreenActions(
            { REFRESH: refresh },
            {
                getCustomers: apiAction({
                    api: getCustomers,
                    input: () => ({ tenantId: ctx.tenantId, productId: ctx.productId }),
                    mapResponse: toCustomerRows,
                    apply: setCustomers,
                    loading: refresh.loading,
                }),
            },
        ),
    );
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
    customers: CustomerRow[];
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
        `${customer.displayName} ${customer.emailAddress}`
            .toLowerCase()
            .includes(filter.toLowerCase()),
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
                            render: (customer: CustomerRow) =>
                                col.id === 'name' ? customer.displayName : customer.emailAddress,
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
