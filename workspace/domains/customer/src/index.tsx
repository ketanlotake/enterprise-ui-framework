'use client';
import { useEffect, useRef, useState } from 'react';
import { useFormContext, useFormState } from 'react-hook-form';
import { Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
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
export type CustomerPresentationFacts = ScreenFacts<
    { filter: string },
    { count: number | undefined; status: 'pending' | 'success' | 'error' }
>;
export function CustomersScreen({
    ctx,
    initialCustomers,
    presentation,
}: {
    ctx: AppContext;
    initialCustomers: Customer[];
    presentation?: ConditionalPresentationSpec<CustomerPresentationFacts>;
}) {
    const [filter, setFilter] = useState('');
    const [data, setData] = useState(initialCustomers);
    const [status, setStatus] = useState<'success' | 'error'>('success');
    const [isFetching, setFetching] = useState(false);
    const active = useRef<AbortController | null>(null);
    useEffect(() => () => active.current?.abort(), []);
    async function refetch() {
        if (active.current) return;
        const controller = new AbortController();
        active.current = controller;
        setFetching(true);
        try {
            const customers = await getCustomers(ctx, controller.signal);
            if (!controller.signal.aborted) {
                setData(customers);
                setStatus('success');
            }
        } catch {
            if (!controller.signal.aborted) {
                setData([]);
                setStatus('error');
            }
        } finally {
            if (active.current === controller) active.current = null;
            if (!controller.signal.aborted) setFetching(false);
        }
    }
    const content = (
        <CustomerResults
            data={data}
            isFetching={isFetching}
            isError={status === 'error'}
            onRefresh={refetch}
            filter={filter}
            setFilter={setFilter}
        />
    );
    if (!presentation) return content;
    const facts: CustomerPresentationFacts = {
        form: { filter },
        backend: {
            count: status === 'error' ? undefined : data.length,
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
    filter,
    setFilter,
}: {
    data: Customer[];
    isFetching: boolean;
    isError: boolean;
    onRefresh: () => Promise<void>;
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
    const rows = data.filter((c) =>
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
