import type { FieldPath, FieldPathValue, FieldValues, UseFormReturn } from 'react-hook-form';

type ModelGetter<T extends FieldValues> = <Name extends FieldPath<T>>(
    name: Name,
) => FieldPathValue<T, Name>;
type ModelSetter<T extends FieldValues> = <Name extends FieldPath<T>>(
    name: Name,
    value: Exclude<FieldPathValue<T, Name>, undefined>,
) => void;
type ModelForm<T extends FieldValues> = Pick<
    UseFormReturn<T>,
    'getValues' | 'setValue' | 'trigger'
>;

/**
 * Apply an explicit cross-field update to the mounted form model.
 * Plan synchronously before writing; read existing values and select dependent fields in
 * the caller's typed business rule. Validate the changed fields together after all writes.
 * The form remains the only model; there is no event bus or recursive rule execution.
 */
export function updateFormModel<T extends FieldValues>(
    form: ModelForm<T>,
    update: (get: ModelGetter<T>, set: ModelSetter<T>) => undefined,
    validate: readonly FieldPath<T>[] = [],
): Promise<boolean> {
    const writes = new Map<FieldPath<T>, () => void>();
    update(
        (name) => form.getValues(name),
        (name, value) => {
            if (Object.is(form.getValues(name), value)) {
                writes.delete(name);
                return;
            }
            writes.set(name, () => form.setValue(name, value, { shouldDirty: true }));
        },
    );
    // Reject ambiguous parent/child writes before mutating any values.
    const names = [...writes.keys()];
    if (names.some((name) => names.some((other) => other.startsWith(name + '.'))))
        throw Error('Overlapping form model updates');
    for (const write of writes.values()) write();
    const affected = [...new Set([...names, ...validate])];
    return affected.length ? form.trigger(affected) : Promise.resolve(true);
}

/** Map a validated response using the same typed, batched cross-field update path. */
export function applyFormResponse<T extends FieldValues, Result>(
    form: ModelForm<T>,
    result: Result,
    map: (response: Result, set: ModelSetter<T>, get: ModelGetter<T>) => undefined,
) {
    return updateFormModel(form, (get, set) => map(result, set, get));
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
    policy: ({ kind: 'retain' } | { kind: 'clear'; value: FieldPathValue<T, Name> }) & {
        clearError?: boolean;
    },
) {
    if (policy.kind === 'clear') form.setValue(name, policy.value, { shouldDirty: true });
    if (policy.clearError) form.clearErrors(name);
}
