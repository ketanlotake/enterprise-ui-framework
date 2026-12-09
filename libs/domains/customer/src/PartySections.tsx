"use client";
import { useFormContext } from 'react-hook-form';
import { AppField } from '@company/design-system';
import type { ApplicationInput } from '@company/data-access';
export function InsuredPersonInformation() {
    const { register, formState: { errors } } = useFormContext<ApplicationInput>();
    const { ref, ...field } = register('insuredPersonName');
    return <AppField label="Insured person name" {...field} inputRef={ref}
        error={!!errors.insuredPersonName} helperText={errors.insuredPersonName?.message}/>;
}
export function AgentInformation() {
    const { register, formState: { errors } } = useFormContext<ApplicationInput>();
    const { ref, ...field } = register('agentCode');
    return <AppField label="Agent code" {...field} inputRef={ref}
        error={!!errors.agentCode} helperText={errors.agentCode?.message}/>;
}
