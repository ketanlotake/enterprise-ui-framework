"use client";
import { Controller, useFormContext } from 'react-hook-form';
import { MenuItem } from '@mui/material';
import { AppField } from '@company/design-system';
import type { ApplicationInput } from '@company/data-access';
import type { ScreenOverride } from '@company/screen-engine';
export const lifeCoverageOptions = ['10m', '20m'] as const;
export const lifeOverride = { title: 'Life insurance application', operations: [{ kind: 'insertAfter', anchor: 'address', section: { id: 'lifeCoverage', title: 'Life insurance coverage' } }] } satisfies ScreenOverride;
export function LifeCoverage() {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name="coverage" control={control} render={({ field, fieldState }) => <AppField select label="Coverage" {...field} error={!!fieldState.error} helperText={fieldState.error?.message}><MenuItem value="10m">¥10 million</MenuItem><MenuItem value="20m">¥20 million</MenuItem></AppField>}/>;
}
