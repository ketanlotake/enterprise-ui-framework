'use client';
// Input: Shared application form context.
// Flow: Bind tenant-specific employment fields to the form.
// Output: EmploymentSection extension component.

import { useFormContext, useFormState } from 'react-hook-form';
import { AppField } from '@company/design-system';
import type { ApplicationInput } from '@company/data-access';
export function EmploymentSection() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: 'employer', exact: true });
    const { ref, ...field } = register('employer');
    return (
        <AppField
            required
            label="Employer"
            {...field}
            inputRef={ref}
            error={!!errors.employer}
            helperText={errors.employer?.message}
        />
    );
}
