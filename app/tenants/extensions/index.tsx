'use client';
import { useFormContext, useFormState } from 'react-hook-form';
import { AppField } from '#framework/design-system/index.tsx';
import type { ApplicationInput } from '#app/data-access/index.ts';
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
