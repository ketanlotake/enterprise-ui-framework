"use client";
import { useFormContext, useFormState } from 'react-hook-form';
import { AppField } from '@company/design-system';
import type { TenantId, ProductId } from '@company/platform-context';
import type { ScreenOverride } from '@company/screen-engine';
import type { ApplicationInput } from '@company/data-access';
export const tenantPolicies: Partial<Record<TenantId, {
    employerRequired: boolean;
}>> = { alpha: { employerRequired: false }, beta: { employerRequired: true } };
export const tenantOverrides: Partial<Record<TenantId, ScreenOverride>> = { alpha: {}, beta: { submitLabel: 'Send for review', operations: [{ kind: 'insertAfter', anchor: 'address', section: { id: 'employment', title: 'Employment information' } }] } };
export const combinationOverrides: Partial<Record<`${TenantId}:${ProductId}`, ScreenOverride>> = { 'beta:health': { title: 'Beta health application' } };
export function EmploymentSection() {
    const { register, control } = useFormContext<ApplicationInput>();
    const { errors } = useFormState({ control, name: 'employer', exact: true });
    const { ref, ...field } = register('employer');
    return <AppField required label="Employer" {...field} inputRef={ref} error={!!errors.employer} helperText={errors.employer?.message}/>;
}
