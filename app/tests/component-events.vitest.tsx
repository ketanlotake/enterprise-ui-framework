import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useState } from 'react';
import { z } from 'zod';
import { ComponentConfigurationProvider } from '#framework/design-system/index.tsx';
import { configuredField, type ComponentEventBinding } from '#framework/configuration/index.ts';
import { ConfiguredFormTree, WorkflowSection } from '#app/templates/index.tsx';
import {
    ActionRegion,
    apiAction,
    updateFormModel,
    useScreenActions,
} from '#framework/screen-engine/index.ts';

test('configured events emit normalized payloads after form binding and preserve normal controls', () => {
    const dispatch = vi.fn();
    const nodes = [
        configuredField('code', {
            label: 'Code',
            button: { id: 'action.lookup', label: 'Lookup' },
        }),
        configuredField('option', {
            label: 'Option',
            options: [
                ['x', 'X'],
                ['y', 'Y'],
            ],
        }),
        configuredField('plain', { label: 'Plain' }),
        configuredField('locked', { label: 'Locked' }),
    ];
    const events = [
        { componentId: 'field.code', event: 'onFocus', action: 'FOCUS' },
        { componentId: 'field.code', event: 'onChange', action: 'CHANGE' },
        { componentId: 'field.code', event: 'onClear', action: 'CLEAR' },
        { componentId: 'field.code', event: 'onBlur', action: 'BLUR' },
        { componentId: 'field.option', event: 'onSelect', action: 'SELECT' },
        { componentId: 'field.option', event: 'onFocus', action: 'OPTION_FOCUS' },
        { componentId: 'field.option', event: 'onBlur', action: 'OPTION_BLUR' },
        { componentId: 'field.locked', event: 'onFocus', action: 'LOCKED' },
        { componentId: 'action.lookup', event: 'onClick', action: 'LOOKUP' },
        { componentId: 'section.details', event: 'onExpand', action: 'EXPAND' },
        { componentId: 'section.details', event: 'onCollapse', action: 'COLLAPSE' },
    ] as const satisfies readonly ComponentEventBinding[];
    function Fixture() {
        const form = useForm({
            defaultValues: { code: '', option: 'x', plain: '', locked: 'fixed' },
        });
        const [open, setOpen] = useState(true);
        const values = useWatch({ control: form.control });
        return (
            <FormProvider {...form}>
                <ComponentConfigurationProvider
                    screenId="test"
                    configuration={{
                        'test.field.option': { component: 'radio' },
                        'test.field.locked': { readOnly: true, defaultValue: 'fixed' },
                    }}
                >
                    <ConfiguredFormTree
                        nodes={nodes}
                        events={events}
                        runAction={(id, event) =>
                            dispatch(
                                id,
                                event,
                                form.getValues(),
                                form.getFieldState('code').isTouched,
                            )
                        }
                    />
                    <WorkflowSection
                        configId="section.details"
                        title="Details"
                        icon="shield"
                        open={open}
                        onToggle={() => setOpen(!open)}
                        events={events}
                        runAction={dispatch}
                    >
                        Content
                    </WorkflowSection>
                    <button onClick={() => form.reset()}>Reset model</button>
                    <output aria-label="Plain model">{values.plain}</output>
                </ComponentConfigurationProvider>
            </FormProvider>
        );
    }
    render(<Fixture />);
    const code = screen.getByRole('textbox', { name: 'Code' });
    fireEvent.focus(code);
    expect(dispatch.mock.lastCall?.slice(0, 2)).toEqual([
        'FOCUS',
        { componentId: 'field.code', event: 'onFocus', value: '' },
    ]);
    fireEvent.change(code, { target: { value: '123' } });
    expect(dispatch.mock.lastCall?.slice(0, 3)).toEqual([
        'CHANGE',
        { componentId: 'field.code', event: 'onChange', value: '123' },
        { code: '123', option: 'x', plain: '', locked: 'fixed' },
    ]);
    fireEvent.blur(code);
    expect(dispatch.mock.lastCall?.[0]).toBe('BLUR');
    expect(dispatch.mock.lastCall?.[3]).toBe(true);
    fireEvent.change(code, { target: { value: '' } });
    expect(dispatch.mock.lastCall?.[0]).toBe('CLEAR');
    const x = screen.getByRole('radio', { name: 'X' });
    const y = screen.getByRole('radio', { name: 'Y' });
    fireEvent.focus(x);
    expect(dispatch.mock.lastCall?.[0]).toBe('OPTION_FOCUS');
    fireEvent.click(y);
    expect(dispatch.mock.lastCall?.slice(0, 2)).toEqual([
        'SELECT',
        { componentId: 'field.option', event: 'onSelect', value: 'y' },
    ]);
    const beforeInternalFocus = dispatch.mock.calls.length;
    fireEvent.blur(x, { relatedTarget: y });
    fireEvent.focus(y, { relatedTarget: x });
    expect(dispatch).toHaveBeenCalledTimes(beforeInternalFocus);
    fireEvent.blur(y, { relatedTarget: code });
    expect(dispatch.mock.lastCall?.[0]).toBe('OPTION_BLUR');
    fireEvent.click(screen.getByRole('button', { name: 'Lookup' }));
    expect(dispatch.mock.lastCall?.slice(0, 2)).toEqual([
        'LOOKUP',
        { componentId: 'action.lookup', event: 'onClick' },
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(dispatch.mock.lastCall?.slice(0, 2)).toEqual([
        'COLLAPSE',
        { componentId: 'section.details', event: 'onCollapse', expanded: false },
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(dispatch.mock.lastCall?.slice(0, 2)).toEqual([
        'EXPAND',
        { componentId: 'section.details', event: 'onExpand', expanded: true },
    ]);
    const before = dispatch.mock.calls.length;
    fireEvent.focus(screen.getByRole('textbox', { name: 'Locked' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Plain' }), {
        target: { value: 'still bound' },
    });
    expect(screen.getByLabelText('Plain model')).toHaveTextContent('still bound');
    fireEvent.click(screen.getByRole('button', { name: 'Reset model' }));
    expect(screen.getByLabelText('Plain model')).toBeEmptyDOMElement();
    expect(dispatch).toHaveBeenCalledTimes(before);
});

test('configured blur uses existing cancellable API action and changes two dependent fields', async () => {
    const pending: { input: string; signal: AbortSignal; resolve: (result: unknown) => void }[] =
        [];
    const lookup = (input: string, signal: AbortSignal) =>
        new Promise<unknown>((resolve) => pending.push({ input, signal, resolve }));
    const schema = z.object({ label: z.string(), region: z.string() });
    const nodes = [
        configuredField('code', { label: 'Lookup code' }),
        configuredField('label', { label: 'Result label' }),
        configuredField('region', { label: 'Result region' }),
    ];
    const events = [
        { componentId: 'field.code', event: 'onChange', action: 'INVALIDATE' },
        { componentId: 'field.code', event: 'onBlur', action: 'LOOKUP' },
    ] as const satisfies readonly ComponentEventBinding[];
    function Fixture() {
        const form = useForm({ defaultValues: { code: '', label: '', region: '' } });
        const actions = useScreenActions({
            LOOKUP: apiAction({
                mode: 'latest-read',
                input: () => form.getValues('code'),
                api: async (input, signal) => schema.parse(await lookup(input, signal)),
                apply: (response) => {
                    void updateFormModel(form, (_get, set) => {
                        set('label', response.label);
                        set('region', response.region);
                    });
                },
            }),
        });
        return (
            <FormProvider {...form}>
                <ConfiguredFormTree
                    nodes={nodes}
                    events={events}
                    runAction={(action, event) => {
                        if (action === 'INVALIDATE') {
                            actions.cancelRead('LOOKUP');
                            actions.clearError('LOOKUP');
                            void updateFormModel(form, (_get, set) => {
                                set('label', '');
                                set('region', '');
                            });
                        } else if (
                            action === 'LOOKUP' &&
                            event.event === 'onBlur' &&
                            event.value.trim()
                        ) {
                            void actions.run('LOOKUP');
                        }
                    }}
                />
                <ActionRegion busy={actions.busy}>
                    {actions.state.status === 'error' ? 'Lookup failed' : 'Lookup'}
                </ActionRegion>
            </FormProvider>
        );
    }
    const { unmount } = render(<Fixture />);
    const code = screen.getByRole('textbox', { name: 'Lookup code' });
    fireEvent.change(code, { target: { value: 'first' } });
    fireEvent.blur(code);
    expect(pending[0]?.input).toBe('first');
    expect(screen.getByRole('status')).toHaveTextContent('Processing');
    fireEvent.change(code, { target: { value: 'second' } });
    expect(pending[0]?.signal.aborted).toBe(true);
    fireEvent.blur(code);
    expect(pending[1]?.input).toBe('second');
    await act(async () => pending[0]?.resolve({ label: 'stale', region: 'stale' }));
    expect(screen.getByRole('textbox', { name: 'Result label' })).toHaveValue('');
    await act(async () => pending[1]?.resolve({ label: 'Valid', region: 'North' }));
    await waitFor(() =>
        expect(screen.getByRole('textbox', { name: 'Result label' })).toHaveValue('Valid'),
    );
    expect(screen.getByRole('textbox', { name: 'Result region' })).toHaveValue('North');
    fireEvent.change(code, { target: { value: 'third' } });
    fireEvent.blur(code);
    await act(async () => pending[2]?.resolve({ bad: 'response' }));
    expect(await screen.findByText('Lookup failed')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Result label' })).toHaveValue('');
    fireEvent.blur(code);
    unmount();
    expect(pending[3]?.signal.aborted).toBe(true);
});
