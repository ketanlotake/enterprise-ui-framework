'use client';
// Input: Form context, scoped customer query, initial count and presentation rules.
// Flow: Render shared fields or query customers; derive search facts and filtered results.
// Output: Customer form sections, query options and customer search UI.

import { useState } from 'react';
import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useFormContext, useFormState } from 'react-hook-form';
import { Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import {
    AppField,
    AppButton,
    useScreenConfiguration,
    ConditionalPresentation,
} from '@company/design-system';
import { ErrorState, LoadingState, SearchListTemplate } from '@company/screen-templates';
import { ActionRegion } from '@company/screen-engine';
import { scopeKey, tenantPath, type AppContext } from '@workspace/scope';
import type { ConditionalPresentationSpec } from '@framework/configuration';
import { getCustomers, type Customer, type ApplicationInput } from '@company/data-access';
export function CustomerSection() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: ['name', 'email'], exact: true });
    const { ref: nameRef, ...name } = register('name');
    const { ref: emailRef, ...email } = register('email');
    return (
        <>
            <AppField
                required
                label="Full name"
                {...name}
                inputRef={nameRef}
                error={!!errors.name}
                helperText={errors.name?.message}
            />
            <AppField
                required
                label="Email"
                type="email"
                {...email}
                inputRef={emailRef}
                error={!!errors.email}
                helperText={errors.email?.message}
            />
        </>
    );
}
export function AddressSection() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: 'address', exact: true });
    const { ref, ...address } = register('address');
    return (
        <AppField
            required
            label="Address"
            {...address}
            inputRef={ref}
            error={!!errors.address}
            helperText={errors.address?.message}
        />
    );
}
/** One scoped query contract shared by START and the component. */
export function customerListOptions(ctx: AppContext) {
    return queryOptions({
        queryKey: ['customers', ...scopeKey(ctx)],
        queryFn: ({ signal }) => getCustomers(ctx, signal),
        staleTime: 30_000,
    });
}
export type CustomerPresentationFacts = Readonly<{
    count: number | undefined;
    status: 'pending' | 'success' | 'error';
}>;
export function CustomersScreen({
    ctx,
    initialCount,
    presentation,
}: {
    ctx: AppContext;
    initialCount?: number;
    presentation?: ConditionalPresentationSpec<CustomerPresentationFacts>;
}) {
    const [filter, setFilter] = useState('');
    const query = useQuery(customerListOptions(ctx));
    const content = <CustomerResults query={query} filter={filter} setFilter={setFilter} />;
    if (!presentation) return content;
    const facts: CustomerPresentationFacts = {
        count: query.isError ? undefined : (query.data?.length ?? initialCount),
        status: query.status,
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
    query,
    filter,
    setFilter,
}: {
    query: UseQueryResult<Customer[], Error>;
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
    const rows = (query.data ?? []).filter((c) =>
        `${c.name} ${c.email}`.toLowerCase().includes(filter.toLowerCase()),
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
                        onChange={(e) => setFilter(e.target.value)}
                    />
                    <AppButton
                        variant="outlined"
                        disabled={query.isFetching}
                        onClick={() => void query.refetch({ cancelRefetch: false })}
                    >
                        Refresh customers
                    </AppButton>
                </>
            }
        >
            <ActionRegion busy={query.isFetching && !query.isPending} label="Refreshing customers…">
                {query.isPending ? (
                    <LoadingState />
                ) : query.isError ? (
                    <ErrorState message="Could not load customers. Refresh to retry." />
                ) : (
                    <Table aria-label="Customers">
                        <TableHead>
                            <TableRow>
                                {columns.map((col) => (
                                    <TableCell key={col.id}>
                                        {col.config?.label ?? col.label}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {rows.map((c) => (
                                <TableRow key={c.id}>
                                    {columns.map((col) => (
                                        <TableCell key={col.id}>{c[col.id]}</TableCell>
                                    ))}
                                </TableRow>
                            ))}
                            {!rows.length && (
                                <TableRow>
                                    <TableCell colSpan={columns.length}>
                                        No customers found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </ActionRegion>
        </SearchListTemplate>
    );
}

export { InsuredPersonInformation, AgentInformation } from './PartySections';
