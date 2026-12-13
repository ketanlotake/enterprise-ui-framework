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
