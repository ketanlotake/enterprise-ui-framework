'use client';
// Input: Shared application form context.
// Flow: Bind insured-person and agent fields to the existing form.
// Output: Reusable party information sections.

import { useFormContext, useFormState } from 'react-hook-form';
import { AppField } from '@company/design-system';
import type { ApplicationInput } from '@company/data-access';
export function InsuredPersonInformation() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: 'insuredPersonName', exact: true });
    const { ref, ...field } = register('insuredPersonName');
    return (
        <AppField
            required
            label="Insured person name"
            {...field}
            inputRef={ref}
            error={!!errors.insuredPersonName}
            helperText={errors.insuredPersonName?.message}
        />
    );
}
export function AgentInformation() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: 'agentCode', exact: true });
    const { ref, ...field } = register('agentCode');
    return (
        <AppField
            required
            label="Agent code"
            {...field}
            inputRef={ref}
            error={!!errors.agentCode}
            helperText={errors.agentCode?.message}
        />
    );
}
