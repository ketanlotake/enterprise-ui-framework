import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useForm, useWatch } from 'react-hook-form';
import {
    applyFieldDefault,
    applyFieldLifecycle,
    applyFormResponse,
    updateFormModel,
} from './form-response';
import {
    DynamicInteractionExample,
    IndependentSectionsExample,
    NestedWorkflowExample,
} from './dynamic-interactions.stories';

test('validated lookup updates field options and branches through an optional local screen', async () => {
    render(<DynamicInteractionExample />);
    fireEvent.change(screen.getByLabelText('Lookup code'), { target: { value: 'extra' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    await waitFor(() => expect(screen.getByLabelText('Available choice')).toHaveValue('extended'));
    expect(screen.queryByRole('option', { name: 'standard' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Additional information' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Value does not meet configured requirements')).toBeVisible();
    fireEvent.change(screen.getByLabelText('Reference'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Selected: extended')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Reference')).toHaveValue('abc');
});

test('changing dependencies invalidates results; mapped errors and unavailable reads stay local', async () => {
    render(<DynamicInteractionExample />);
    const code = screen.getByLabelText('Lookup code');
    fireEvent.change(code, { target: { value: 'normal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    await waitFor(() => expect(screen.getByLabelText('Available choice')).toHaveValue('standard'));
    fireEvent.change(code, { target: { value: 'invalid' } });
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    expect(await screen.findByText('Use a valid lookup code.')).toBeVisible();
    fireEvent.change(code, { target: { value: 'offline' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run lookup' }));
    expect(await screen.findByText('Lookup unavailable. Retry.')).toBeVisible();
    expect(code).toBeEnabled();
});

test('independent reads overlap and repeatable fields remain editable', async () => {
    render(<IndependentSectionsExample />);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh summary' }));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh details' }));
    expect(screen.getByText('Refreshing summary')).toBeVisible();
    expect(screen.getByText('Refreshing details')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Add entry' }));
    fireEvent.change(screen.getByLabelText('Entry 2'), { target: { value: 'Second' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suggest first entry' }));
    expect(screen.getByLabelText('Entry 1')).toHaveValue('Suggested');
    fireEvent.change(screen.getByLabelText('Entry 1'), { target: { value: 'Manual' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suggest first entry' }));
    expect(screen.getByLabelText('Entry 1')).toHaveValue('Manual');
    fireEvent.click(screen.getByRole('button', { name: 'Remove entry 1' }));
    expect(screen.getByLabelText('Entry 1')).toHaveValue('Second');
    expect(await screen.findByText('Summary refreshed')).toBeVisible();
    expect(await screen.findByText('Details refreshed')).toBeVisible();
});

test('child completion returns data and cancellation preserves the parent snapshot', () => {
    render(<NestedWorkflowExample />);
    fireEvent.change(screen.getByLabelText('Parent value'), { target: { value: 'Parent draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open child' }));
    fireEvent.change(screen.getByLabelText('Child value'), { target: { value: 'Discard me' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel child' }));
    expect(screen.getByLabelText('Parent value')).toHaveValue('Parent draft');
    expect(screen.getByText('Child result: None')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Open child' }));
    fireEvent.change(screen.getByLabelText('Child value'), { target: { value: 'Saved child' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review child' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete child' }));
    expect(screen.getByLabelText('Parent value')).toHaveValue('Parent draft');
    expect(screen.getByText('Child result: Saved child')).toBeVisible();
});

test('defaults require an explicit registered field and preserve touched values', () => {
    const { result } = renderHook(() => useForm({ defaultValues: { code: '' } }));
    const form = result.current;
    act(() => {
        expect(applyFieldDefault(form, 'code', 'suggestion', () => true, false)).toBe(false);
        form.register('code');
        expect(applyFieldDefault(form, 'code', 'suggestion', () => true, true)).toBe(true);
        form.setValue('code', 'manual', { shouldTouch: true });
        expect(applyFieldDefault(form, 'code', 'new', () => true, true)).toBe(false);
    });
    expect(form.getValues('code')).toBe('manual');
});

test('field lifecycle preserves or clears only explicitly selected values and errors', () => {
    const { result } = renderHook(() =>
        useForm({ defaultValues: { code: 'original', other: 'keep' } }),
    );
    const form = result.current;
    act(() => {
        form.setError('code', { type: 'service' });
        form.setError('other', { type: 'service' });
        applyFieldLifecycle(form, 'code', { kind: 'retain' });
    });
    expect(form.getValues('code')).toBe('original');
    expect(form.getFieldState('code').error).toBeDefined();
    act(() => {
        applyFieldLifecycle(form, 'code', { kind: 'clear', value: '', clearError: true });
    });
    expect(form.getValues()).toEqual({ code: '', other: 'keep' });
    expect(form.getFieldState('code').error).toBeUndefined();
    expect(form.getFieldState('other').error).toBeDefined();
});

test('cross-field updates validate the final model once and do not overwrite unrelated fields', async () => {
    type Model = { source: string; target: { name: string; code: string }; other: string };
    const resolver = vi.fn(async (values: Model) => ({ values: { ...values }, errors: {} }));
    const { result } = renderHook(() =>
        useForm<Model>({
            defaultValues: { source: '', target: { name: '', code: 'old' }, other: 'keep' },
            resolver,
        }),
    );
    const form = result.current;
    act(() => {
        form.register('source');
        form.register('target.name');
        form.register('target.code');
    });
    await act(async () => {
        await updateFormModel(form, (get, set) => {
            const incoming = 'new';
            set('source', incoming);
            set('target.name', incoming);
            if (get('target.code') === 'old') set('target.code', '');
        });
    });
    expect(form.getValues()).toEqual({
        source: 'new',
        target: { name: 'new', code: '' },
        other: 'keep',
    });
    expect(form.getFieldState('target.name').isDirty).toBe(true);
    expect(form.getFieldState('other').isDirty).toBe(false);
    expect(resolver).toHaveBeenCalledTimes(1);
    expect(resolver.mock.calls[0]?.[0]).toEqual(form.getValues());
    await act(async () => {
        await updateFormModel(form, (get, set) => {
            set('source', get('source'));
        });
    });
    expect(resolver).toHaveBeenCalledTimes(1);
    await act(async () => {
        await applyFormResponse(form, { code: 'validated' }, (response, set, get) => {
            set('target.code', response.code);
            set('target.name', get('source') + '-mapped');
        });
    });
    expect(form.getValues('target')).toEqual({ name: 'new-mapped', code: 'validated' });
    expect(resolver).toHaveBeenCalledTimes(2);
});

test('a failing mapping or overlapping paths leave the existing model unchanged', () => {
    const { result } = renderHook(() =>
        useForm({ defaultValues: { section: { name: 'original' } } }),
    );
    const form = result.current;
    expect(() =>
        updateFormModel(form, (_get, set) => {
            set('section.name', 'partial');
            throw Error('mapping failed');
        }),
    ).toThrow('mapping failed');
    expect(() =>
        updateFormModel(form, (_get, set) => {
            set('section', { name: 'parent' });
            set('section.name', 'child');
        }),
    ).toThrow('Overlapping form model updates');
    expect(form.getValues()).toEqual({ section: { name: 'original' } });
});

test('a configured input event can synchronize independently subscribed fields immediately', async () => {
    function Example() {
        const form = useForm({ defaultValues: { input: '', display: '', manual: 'keep' } });
        const input = useWatch({ control: form.control, name: 'input' });
        const display = useWatch({ control: form.control, name: 'display' });
        return (
            <>
                <input
                    aria-label="Source"
                    value={input}
                    onChange={(event) => {
                        const next = event.target.value;
                        void updateFormModel(form, (_get, set) => {
                            set('input', next);
                            set('display', next.toUpperCase());
                        });
                    }}
                />
                <output aria-label="Dependent">{display}</output>
                <input aria-label="Unrelated" {...form.register('manual')} />
            </>
        );
    }
    render(<Example />);
    fireEvent.change(screen.getByLabelText('Source'), { target: { value: 'new value' } });
    expect(screen.getByLabelText('Dependent')).toHaveTextContent('NEW VALUE');
    expect(screen.getByLabelText('Unrelated')).toHaveValue('keep');
});
