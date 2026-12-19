'use client';
import { useEffect, useRef, useState } from 'react';
import { useFormContext, useFormState } from 'react-hook-form';
import { Table, TableBody, TableCell, TableHead, TableRow, Stack, Typography } from '@mui/material';
import {
    AppField,
    AppButton,
    useScreenConfiguration,
    ConditionalPresentation,
    ConditionalComponent,
} from '@company/design-system';
import { ErrorState, SearchListTemplate } from '@company/screen-templates';
import { ActionRegion } from '@company/screen-engine';
import { tenantPath, type AppContext } from '@workspace/scope';
import type { ConditionalPresentationSpec, ScreenFacts } from '@framework/configuration';
import {
    searchCustomers,
    CUSTOMER_PAGE_SIZE,
    type CustomerPage,
    type ApplicationInput,
} from '@company/data-access';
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
export type CustomerPresentationFacts = ScreenFacts<
    { filter: string },
    { count: number | undefined; status: 'pending' | 'success' | 'error' }
>;
export function CustomersScreen({
    ctx,
    initialPage,
    presentation,
}: {
    ctx: AppContext;
    initialPage: CustomerPage;
    presentation?: ConditionalPresentationSpec<CustomerPresentationFacts>;
}) {
    const [filter, setFilter] = useState('');
    const [data, setData] = useState(initialPage);
    const [status, setStatus] = useState<'success' | 'error'>('success');
    const [isFetching, setFetching] = useState(false);
    const active = useRef<AbortController | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(
        () => () => {
            clearTimeout(timer.current);
            active.current?.abort();
        },
        [],
    );
    function cancel() {
        clearTimeout(timer.current);
        active.current?.abort();
        active.current = null;
    }
    async function load(query: string, offset: number) {
        cancel();
        const controller = new AbortController();
        active.current = controller;
        setFetching(true);
        try {
            const page = await searchCustomers(
                ctx,
                { query, offset, limit: CUSTOMER_PAGE_SIZE },
                controller.signal,
            );
            if (!controller.signal.aborted) {
                setData(page);
                setStatus('success');
            }
        } catch {
            if (!controller.signal.aborted) setStatus('error');
        } finally {
            if (active.current === controller) {
                active.current = null;
                setFetching(false);
            }
        }
    }
    function updateFilter(value: string) {
        const query = value.slice(0, 200);
        setFilter(query);
        cancel();
        setFetching(true);
        timer.current = setTimeout(() => void load(query, 0), 250);
    }
    const content = (
        <CustomerResults
            data={data}
            isFetching={isFetching}
            isError={status === 'error'}
            onRefresh={() => load(filter, 0)}
            onPage={(offset) => load(filter, offset)}
            filter={filter}
            setFilter={updateFilter}
        />
    );
    if (!presentation) return content;
    const facts: CustomerPresentationFacts = {
        form: { filter },
        backend: {
            count: status === 'error' ? undefined : data.totalCustomers,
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
    data,
    isFetching,
    isError,
    onRefresh,
    onPage,
    filter,
    setFilter,
}: {
    data: CustomerPage;
    isFetching: boolean;
    isError: boolean;
    onRefresh: () => Promise<void>;
    onPage: (offset: number) => Promise<void>;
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
    const rows = data.items;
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
                    <ConditionalComponent configId="action.clearFilter">
                        <AppButton
                            configId="action.clearFilter"
                            configurableVisibility
                            variant="outlined"
                            onClick={() => setFilter('')}
                        >
                            Clear search
                        </AppButton>
                    </ConditionalComponent>
                    <AppButton
                        variant="outlined"
                        disabled={isFetching}
                        onClick={() => void onRefresh()}
                    >
                        Refresh customers
                    </AppButton>
                </>
            }
        >
            <ActionRegion busy={isFetching} label="Refreshing customers…">
                {isError ? (
                    <ErrorState message="Could not load customers. Refresh to retry." />
                ) : (
                    <Stack spacing={1}>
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
                        <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            justifyContent="flex-end"
                        >
                            <Typography role="status" variant="body2">
                                {data.total ? Math.min(data.offset + 1, data.total) : 0}–
                                {Math.min(data.offset + rows.length, data.total)} of {data.total}
                            </Typography>
                            <AppButton
                                configId="action.previousPage"
                                variant="outlined"
                                disabled={isFetching || data.offset === 0}
                                onClick={() => void onPage(Math.max(0, data.offset - data.limit))}
                            >
                                Previous page
                            </AppButton>
                            <AppButton
                                configId="action.nextPage"
                                variant="outlined"
                                disabled={
                                    isFetching ||
                                    data.offset + data.limit >= data.total ||
                                    data.offset + data.limit > 100000
                                }
                                onClick={() => void onPage(data.offset + data.limit)}
                            >
                                Next page
                            </AppButton>
                        </Stack>
                    </Stack>
                )}
            </ActionRegion>
        </SearchListTemplate>
    );
}

export { InsuredPersonInformation, AgentInformation } from './PartySections';
