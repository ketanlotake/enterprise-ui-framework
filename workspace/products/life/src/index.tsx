"use client";
import { Controller, useFormContext } from 'react-hook-form';
import { MenuItem } from '@mui/material';
import { AppField } from '@company/design-system';
import type { ApplicationInput } from '@company/data-access';
import type { ScreenOverride } from '@company/screen-engine';
export const lifeCoverageOptions = ['10m', '20m'] as const;
export const lifeOverride = { title: 'Life insurance application', operations: [{ kind: 'insertAfter', anchor: 'address', section: { id: 'lifeCoverage', title: 'Life insurance coverage' } }] } satisfies ScreenOverride;
const labels: Readonly<Record<string, string>> = Object.freeze({"10m": "¥10 million", "20m": "¥20 million"});
export const lifeCoverageLabel = (value: string) => labels[value] ?? value;
export function LifeCoverage({ options = lifeCoverageOptions }: { options?: readonly string[] } = {}) {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name="coverage" control={control} render={({ field, fieldState }) => <AppField required select label="Coverage" {...field} error={!!fieldState.error} helperText={fieldState.error?.message}>{options.map(value => <MenuItem key={value} value={value}>{lifeCoverageLabel(value)}</MenuItem>)}</AppField>}/>;
}
