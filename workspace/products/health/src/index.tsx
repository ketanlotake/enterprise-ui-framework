"use client";
import { Controller, useFormContext } from 'react-hook-form';
import { MenuItem } from '@mui/material';
import { AppField } from '@company/design-system';
import type { ApplicationInput } from '@company/data-access';
import type { ScreenOverride } from '@company/screen-engine';
export const healthCoverageOptions = ['standard', 'premium'] as const;
export const healthOverride = { title: 'Health insurance application', operations: [{ kind: 'insertAfter', anchor: 'address', section: { id: 'healthCoverage', title: 'Health insurance coverage' } }] } satisfies ScreenOverride;
const labels: Readonly<Record<string, string>> = Object.freeze({"standard": "Standard", "premium": "Premium"});
export const healthCoverageLabel = (value: string) => labels[value] ?? value;
export function HealthCoverage({ options = healthCoverageOptions }: { options?: readonly string[] } = {}) {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name="coverage" control={control} render={({ field, fieldState }) => <AppField required select label="Coverage" {...field} error={!!fieldState.error} helperText={fieldState.error?.message}>{options.map(value => <MenuItem key={value} value={value}>{healthCoverageLabel(value)}</MenuItem>)}</AppField>}/>;
}
