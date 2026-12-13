'use client';
// Input: Health coverage value or supported coverage options and form context.
// Flow: Resolve display labels and bind the coverage control to the application form.
// Output: Health coverage options, label helper and React input.

import { Controller, useFormContext } from 'react-hook-form';
import { MenuItem } from '@mui/material';
import { AppField } from '@company/design-system';
import type { ApplicationInput } from '@company/data-access';
export const healthCoverageOptions = ['standard', 'premium'] as const;
const labels: Readonly<Record<string, string>> = Object.freeze({
    standard: 'Standard',
    premium: 'Premium',
});
export const healthCoverageLabel = (value: string) => labels[value] ?? value;
export function HealthCoverage({
    options = healthCoverageOptions,
}: { options?: readonly string[] } = {}) {
    const { control } = useFormContext<ApplicationInput>();
    return (
        <Controller
            name="coverage"
            control={control}
            render={({ field, fieldState }) => (
                <AppField
                    required
                    select
                    label="Coverage"
                    {...field}
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                >
                    {options.map((value) => (
                        <MenuItem key={value} value={value}>
                            {healthCoverageLabel(value)}
                        </MenuItem>
                    ))}
                </AppField>
            )}
        />
    );
}
