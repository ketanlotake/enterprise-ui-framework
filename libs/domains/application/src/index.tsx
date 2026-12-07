"use client";
import { useForm, FormProvider, useFormContext, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Stack, MenuItem } from '@mui/material';
import { AppButton, AppField } from '@company/design-system';
import { PageTemplate } from '@company/screen-templates';
import { applicationSchema, createApplication, type ApplicationInput } from '@company/data-access';
import { scopeKey, type AppContext } from '@company/platform-context';
import { SectionRenderer, type ScreenConfig, type SectionRegistry } from '@company/screen-engine';
export const baseApplication: ScreenConfig = { id: 'application', title: 'New application', submitLabel: 'Submit application', sections: [{ id: 'customer', title: 'Customer information' }, { id: 'address', title: 'Address' }, { id: 'payment', title: 'Payment' }] };
export function PaymentSection() {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name="payment" control={control} render={({ field }) => <AppField select label="Payment frequency" {...field}><MenuItem value="monthly">Monthly</MenuItem><MenuItem value="annual">Annual</MenuItem></AppField>}/>;
}
export interface ApplicationPolicy {
    coverageOptions: readonly string[];
    employerRequired: boolean;
}
export function ApplicationScreen({ ctx, config, registry, policy }: {
    ctx: AppContext;
    config: ScreenConfig;
    registry: SectionRegistry;
    policy: ApplicationPolicy;
}) {
    const schema = applicationSchema.superRefine((data, issue) => {
        const allowed = policy.coverageOptions;
        if (!allowed.includes(data.coverage))
            issue.addIssue({ code: 'custom', path: ['coverage'], message: 'Select valid coverage' });
        if (policy.employerRequired && !data.employer?.trim())
            issue.addIssue({ code: 'custom', path: ['employer'], message: 'Employer is required' });
    });
    const methods = useForm<ApplicationInput>({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', address: '', coverage: '', employer: '', payment: 'monthly' } });
    const cache = useQueryClient();
    const mutation = useMutation({ mutationFn: (input: ApplicationInput) => createApplication(ctx, input), onSuccess: () => cache.invalidateQueries({ queryKey: ['customers', ...scopeKey(ctx)] }) });
    return <PageTemplate title={config.title}><FormProvider {...methods}><Stack component="form" noValidate spacing={2} onSubmit={methods.handleSubmit(data => mutation.mutate(data))}><SectionRenderer config={config} registry={registry}/>{mutation.isError && <Alert severity="error">Application could not be saved. Check the data and try again.</Alert>}{mutation.isSuccess && <Alert severity="success">Application saved: {mutation.data.id}</Alert>}<AppButton type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Submitting…' : config.submitLabel}</AppButton></Stack></FormProvider></PageTemplate>;
}
