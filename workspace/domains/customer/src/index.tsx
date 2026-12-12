"use client";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormContext, useFormState } from 'react-hook-form';
import { Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { AppField, AppButton, useScreenConfiguration } from '@company/design-system';
import { ErrorState, LoadingState, SearchListTemplate } from '@company/screen-templates';
import { useScreenActions, ActionRegion } from '@company/screen-engine';
import { scopeKey, type AppContext } from '@workspace/scope';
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
    const {screenId,configuration}=useScreenConfiguration();
    const columns=[{id:'name' as const,label:'Name'},{id:'email' as const,label:'Email'}].map((col,index)=>({...col,index,config:configuration[screenId+'.column.'+col.id]})).filter(col=>col.id==='name'||col.config?.visible!==false).sort((a,b)=>(a.config?.order??a.index*10)-(b.config?.order??b.index*10));
    const query = useQuery({ queryKey: ['customers', ...scopeKey(ctx)], queryFn: ({ signal }) => getCustomers(ctx, signal) });
    const actions = useScreenActions({
        REFRESH: {
            execute: async () => { await query.refetch({ throwOnError: true, cancelRefetch: false }); },
            loading: { type: 'section', target: 'results' }
        }
    });
    const rows = (query.data ?? []).filter(c => `${c.name} ${c.email}`.toLowerCase().includes(filter.toLowerCase()));
    return <SearchListTemplate title="Customers" filters={<><AppField configId="field.filter" label="Search customers" value={filter} onChange={e => setFilter(e.target.value)}/><AppButton variant="outlined" disabled={query.isFetching || actions.busy} onClick={() => void actions.run('REFRESH')}>Refresh customers</AppButton></>}><ActionRegion busy={actions.isLoading('section', 'results')} label="Refreshing customers…">{query.isPending ? <LoadingState /> : query.isError ? <ErrorState message="Could not load customers. Refresh to retry."/> : <Table aria-label="Customers"><TableHead><TableRow>{columns.map(col=><TableCell key={col.id}>{col.config?.label??col.label}</TableCell>)}</TableRow></TableHead><TableBody>{rows.map(c => <TableRow key={c.id}>{columns.map(col=><TableCell key={col.id}>{c[col.id]}</TableCell>)}</TableRow>)}{!rows.length && <TableRow><TableCell colSpan={columns.length}>No customers found.</TableCell></TableRow>}</TableBody></Table>}</ActionRegion></SearchListTemplate>;
}

export { InsuredPersonInformation, AgentInformation } from './PartySections';
