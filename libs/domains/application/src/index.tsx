"use client";
import type { ComponentType } from 'react';
import { useForm, FormProvider, useFormContext, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Stack, MenuItem } from '@mui/material';
import { AppButton, AppField } from '@company/design-system';
import { PageTemplate, FormSection } from '@company/screen-templates';
import { CustomerSection, AddressSection, InsuredPersonInformation, AgentInformation } from '@company/customer';
import { applicationSchema, createApplication, type ApplicationInput } from '@company/data-access';
import { scopeKey, type AppContext } from '@company/platform-context';
import { defineScreen, type ScreenProps } from '@company/screen-engine';

export interface ApplicationVariantOptions {
    readonly title: string;
    readonly submitLabel: string;
    readonly coverageTitle: string;
    readonly Coverage: ComponentType<{ options: readonly string[] }>;
    readonly Extra?: ComponentType;
    readonly coverageOptions: readonly string[];
    readonly employerRequired: boolean;
}
// Compile schema and freeze static options once per variant, outside render.
export function defineApplicationVariant(options: ApplicationVariantOptions) {
    const coverageOptions = Object.freeze([...options.coverageOptions]);
    const employerRequired = options.employerRequired;
    const schema = applicationSchema.superRefine((data, issue) => {
        if (!coverageOptions.includes(data.coverage))
            issue.addIssue({ code: 'custom', path: ['coverage'], message: 'Select valid coverage' });
        if (employerRequired && !data.employer?.trim())
            issue.addIssue({ code: 'custom', path: ['employer'], message: 'Employer is required' });
    });
    return Object.freeze({ ...options, coverageOptions, schema });
}
export type ApplicationVariant = ReturnType<typeof defineApplicationVariant>;
const defaults: Readonly<ApplicationInput> = Object.freeze({ name: '', email: '', address: '',
    insuredPersonName: '', agentCode: '', coverage: '', employer: '', payment: 'monthly' });
export function PaymentSection() {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name="payment" control={control} render={({ field }) =>
        <AppField select label="Payment frequency" {...field}><MenuItem value="monthly">Monthly</MenuItem><MenuItem value="annual">Annual</MenuItem></AppField>}/>;
}
// Stateless browser-side service, shared by all mounted screens.
export const applicationService = Object.freeze({ save: createApplication });
export function useInitialController(ctx: AppContext, variant: ApplicationVariant) {
    const methods = useForm<ApplicationInput>({ resolver: zodResolver(variant.schema), defaultValues: { ...defaults } });
    const cache = useQueryClient();
    const mutation = useMutation({ mutationFn: (input: ApplicationInput) => applicationService.save(ctx, input),
        onSuccess: () => cache.invalidateQueries({ queryKey: ['customers', ...scopeKey(ctx)] }) });
    return { methods, mutation };
}
export function ApplicationScreen({ context, input: variant }: ScreenProps<ApplicationVariant>) {
    const { methods, mutation } = useInitialController(context.workspace, variant);
    const { Coverage, Extra } = variant;
    return <PageTemplate title={variant.title}>
        <FormProvider {...methods}>
            <Stack component="form" noValidate spacing={2} onSubmit={methods.handleSubmit(data => mutation.mutate(data))}>
                <FormSection title="Contractor information"><CustomerSection/><AddressSection/></FormSection>
                <FormSection title="Insured person information"><InsuredPersonInformation/></FormSection>
                <FormSection title="Agent information"><AgentInformation/></FormSection>
                <FormSection title={variant.coverageTitle}><Coverage options={variant.coverageOptions}/>{Extra && <Extra/>}</FormSection>
                <FormSection title="Payment"><PaymentSection/></FormSection>
                {mutation.isError && <Alert severity="error">Application could not be saved. Check the data and try again.</Alert>}
                {mutation.isSuccess && <Alert severity="success">Application saved: {mutation.data.id}</Alert>}
                <AppButton type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Submitting…' : variant.submitLabel}</AppButton>
            </Stack>
        </FormProvider>
    </PageTemplate>;
}
export const initialScreenDefinition = defineScreen({ id: 'initial', Component: ApplicationScreen });
