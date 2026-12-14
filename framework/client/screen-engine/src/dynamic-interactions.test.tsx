import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useForm } from 'react-hook-form';
import { applyFieldDefault, applyFieldLifecycle } from './form-response';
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
