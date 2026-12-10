"use client";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormContext, useFormState } from 'react-hook-form';
import { Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { AppField } from '@company/design-system';
import { ErrorState, LoadingState, SearchListTemplate } from '@company/screen-templates';
import { scopeKey, type AppContext } from '@company/platform-context';
import { getCustomers, type ApplicationInput } from '@company/data-access';
export function CustomerSection() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: ['name', 'email'], exact: true });
    const { ref: nameRef, ...name } = register('name');
    const { ref: emailRef, ...email } = register('email');
    return <><AppField required label="Full name" {...name} inputRef={nameRef} error={!!errors.name} helperText={errors.name?.message}/><AppField required label="Email" type="email" {...email} inputRef={emailRef} error={!!errors.email} helperText={errors.email?.message}/></>;
}
export function AddressSection() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: 'address', exact: true });
    const { ref, ...address } = register('address');
    return <AppField required label="Address" {...address} inputRef={ref} error={!!errors.address} helperText={errors.address?.message}/>;
}
export function CustomersScreen({ ctx }: {
    ctx: AppContext;
}) {
    const [filter, setFilter] = useState('');
    const query = useQuery({ queryKey: ['customers', ...scopeKey(ctx)], queryFn: ({ signal }) => getCustomers(ctx, signal) });
    const rows = (query.data ?? []).filter(c => `${c.name} ${c.email}`.toLowerCase().includes(filter.toLowerCase()));
    return <SearchListTemplate title="Customers" filters={<AppField label="Search customers" value={filter} onChange={e => setFilter(e.target.value)}/>}>{query.isPending ? <LoadingState /> : query.isError ? <ErrorState message="Could not load customers. Refresh to retry."/> : <Table aria-label="Customers"><TableHead><TableRow><TableCell>Name</TableCell><TableCell>Email</TableCell></TableRow></TableHead><TableBody>{rows.map(c => <TableRow key={c.id}><TableCell>{c.name}</TableCell><TableCell>{c.email}</TableCell></TableRow>)}{!rows.length && <TableRow><TableCell colSpan={2}>No customers found.</TableCell></TableRow>}</TableBody></Table>}</SearchListTemplate>;
}

export { InsuredPersonInformation, AgentInformation } from './PartySections';
