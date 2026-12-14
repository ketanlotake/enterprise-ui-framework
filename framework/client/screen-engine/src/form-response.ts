import type { FieldPath, FieldPathValue, FieldValues, UseFormReturn } from 'react-hook-form';

/** Apply a validated response through explicit typed field mapping, never raw response keys. */
export function applyFormResponse<T extends FieldValues, Result>(
    form: Pick<UseFormReturn<T>, 'setValue'>,
    result: Result,
    map: (
        response: Result,
        set: <Name extends FieldPath<T>>(name: Name, value: FieldPathValue<T, Name>) => void,
    ) => void,
) {
    map(result, (name, value) =>
        form.setValue(name, value, {
            shouldDirty: true,
            shouldValidate: true,
        }),
    );
}

/** Translate only recognized service error codes through caller-owned field and message mappings. */
export function applyFieldErrors<T extends FieldValues>(
    form: Pick<UseFormReturn<T>, 'setError'>,
    codes: readonly string[],
    mapping: Readonly<Record<string, { field: FieldPath<T>; message: string }>>,
): boolean {
    let allMapped = true;
    for (const code of new Set(codes)) {
        if (!Object.hasOwn(mapping, code)) {
            allMapped = false;
            continue;
        }
        const issue = mapping[code]!;
        form.setError(issue.field, { type: 'service', message: issue.message });
    }
    return allMapped;
}

/** Defaults apply only to registered, untouched, pristine fields with eligible current values. */
export function applyFieldDefault<T extends FieldValues, Name extends FieldPath<T>>(
    form: Pick<UseFormReturn<T>, 'getFieldState' | 'getValues' | 'resetField'>,
    name: Name,
    value: FieldPathValue<T, Name>,
    eligible: (current: FieldPathValue<T, Name>) => boolean,
    registered: boolean,
): boolean {
    if (!registered) return false;
    const state = form.getFieldState(name);
    if (state.isDirty || state.isTouched || !eligible(form.getValues(name))) return false;
    form.resetField(name, { defaultValue: value });
    return true;
}

/** The screen owns applicability and explicitly chooses whether to retain or replace a value. */
export function applyFieldLifecycle<T extends FieldValues, Name extends FieldPath<T>>(
    form: Pick<UseFormReturn<T>, 'setValue' | 'clearErrors'>,
    name: Name,
    policy: (
        | { kind: 'retain' }
        | { kind: 'clear'; value: FieldPathValue<T, Name> }
    ) & { clearError?: boolean },
) {
    if (policy.kind === 'clear') form.setValue(name, policy.value, { shouldDirty: true });
    if (policy.clearError) form.clearErrors(name);
}
