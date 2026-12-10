"use client";
import type { ComponentType } from 'react';
import { SCREEN_IDS } from '../../catalogue';
import type { ApplicationComposition } from '@workspace/configuration-types';
import { useFormContext, Controller } from 'react-hook-form';
import { MenuItem } from '@mui/material';
import { AppField } from '@company/design-system';
import { configuredDefaults, configuredFieldIssues, type ComponentConfiguration, type FieldIssue } from '@framework/configuration';
import { applicationSchema, type ApplicationInput } from '@company/data-access';
export type CoverageComponent=ComponentType<{options:readonly string[]}>;
export type RegistrationRenderer=Readonly<{label:string;labelConfigId?:string;Component:ComponentType}>;
export type ReviewRenderer=Readonly<{label:string;registrationSection:string;rows:(data:Readonly<ApplicationInput>)=>readonly (readonly [string,string,string?])[]}>;
export type ProductValidation=(data:Readonly<ApplicationInput>)=>readonly FieldIssue[];
export interface ApplicationVariantOptions {
    readonly composition: ApplicationComposition;
    readonly title: string;
    readonly submitLabel: string;
    readonly coverageTitle: string;
    readonly Coverage: ComponentType<{ options: readonly string[] }>;
    readonly Extra?: ComponentType;
    readonly coverageOptions: readonly string[];
    readonly coverageLabel: (value: string) => string;
    readonly employerRequired: boolean;
    readonly productDefaults?: Partial<ApplicationInput>;
    readonly registrationRenderers:Readonly<Record<string,RegistrationRenderer>>;
    readonly reviewRenderers:Readonly<Record<string,ReviewRenderer>>;
    readonly validateProduct?:ProductValidation;
    readonly configuration?: ComponentConfiguration;
}
// Compile schema and freeze static options once per variant, outside render.
export function defineApplicationVariant(options: ApplicationVariantOptions) {
    const coverageOptions = Object.freeze([...options.coverageOptions]);
    const employerRequired = options.employerRequired;
    const schema = applicationSchema.superRefine((data, issue) => {
        for(const problem of options.validateProduct?.(data)??[])issue.addIssue({code:'custom',...problem});
        for(const problem of configuredFieldIssues(data,options.configuration??{},SCREEN_IDS.registration))issue.addIssue({code:'custom',...problem});
        if (!coverageOptions.includes(data.coverage))
            issue.addIssue({ code: 'custom', path: ['coverage'], message: 'Select valid coverage' });
        if (employerRequired && !data.employer?.trim())
            issue.addIssue({ code: 'custom', path: ['employer'], message: 'Employer is required' });
    });
    return Object.freeze({ ...options, coverageOptions, schema });
}
export type ApplicationVariant = ReturnType<typeof defineApplicationVariant>;
export const defaults: Readonly<ApplicationInput> = Object.freeze({ name: '', email: '', address: '',
    insuredPersonName: '', agentCode: '', coverage: '', employer: '', payment: 'monthly' });
export function applicationDefaults(variant: ApplicationVariant): ApplicationInput {
    return configuredDefaults({ ...defaults, ...structuredClone(variant.productDefaults ?? {}) },variant.configuration??{},SCREEN_IDS.registration);
}
export function PaymentSection() {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name="payment" control={control} render={({ field }) =>
        <AppField select label="Payment frequency" {...field}><MenuItem value="monthly">Monthly</MenuItem><MenuItem value="annual">Annual</MenuItem></AppField>}/>;
}
