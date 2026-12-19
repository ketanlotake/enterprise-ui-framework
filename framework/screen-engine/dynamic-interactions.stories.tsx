import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Alert, Button, Stack } from '@mui/material';
import { z } from 'zod';
import {
    configuredFieldIssues,
    resolveConditionalPresentation,
    type ComponentConfiguration,
    type ConditionalPresentationSpec,
} from '#framework/configuration/index.ts';
import { ConfirmationDialog } from '#framework/design-system/index.tsx';
import {
    DocumentTransfer,
    type DocumentReference,
    type DocumentService,
} from './document-transfer';
import { ActionRegion, resultAction, useScreenActions } from './screen-actions';
import {
    applyFieldDefault,
    applyFieldErrors,
    applyFieldLifecycle,
    applyFormResponse,
} from './form-response';
import {
    backScreen,
    enterChildWorkflow,
    leaveChildWorkflow,
    updateActiveWorkflow,
    selectScopedTransition,
    startScreenHistory,
    visitScreen,
} from './workflow-transition';

const meta = { title: 'Platform/Dynamic interactions' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
type Values = { code: string; choice: string; reference: string };
type Step = 'entry' | 'extra' | 'review';
const defaults: Values = { code: '', choice: '', reference: '' };
const scope = { tenantId: 'sample-child', productId: 'sample-plan' };
const ancestry = ['sample-root', scope.tenantId];
const screenId = 'Example';
const responseSchema = z.discriminatedUnion('status', [
    z.object({
        status: z.literal('success'),
        code: z.string(),
        choices: z.array(z.enum(['standard', 'extended'])).min(1),
        extra: z.boolean(),
    }),
    z.object({ status: z.literal('rejected'), codes: z.array(z.string()) }),
]);
type Lookup = Extract<z.infer<typeof responseSchema>, { status: 'success' }>;
const base: ComponentConfiguration = {
    'Example.field.code': { required: true },
    'Example.field.choice': { required: true, options: ['standard', 'extended'] },
};
type Facts = { lookup: Lookup | undefined };
const rules = {
    ids: ['field.choice', 'field.reference'],
    dynamicFields: ['field.choice', 'field.reference'],
    rules: [
        {
            when: ({ lookup }) => Boolean(lookup),
            components: ({ lookup }) => ({ 'field.choice': { options: lookup?.choices ?? [] } }),
        },
        {
            when: ({ lookup }) => Boolean(lookup?.extra),
            components: { 'field.reference': { required: true, minLength: 3 } },
        },
    ],
} satisfies ConditionalPresentationSpec<Facts>;

/** Story fixture only: deterministic, non-financial, no HTTP or business persistence. */
async function mockLookup(code: string) {
    await new Promise<void>((resolve) => setTimeout(resolve, 150));
    if (code === 'offline') throw Error('Unavailable');
    return responseSchema.parse(
        code === 'invalid'
            ? { status: 'rejected', codes: ['invalid-code'] }
            : {
                  status: 'success',
                  code,
                  choices: code === 'extra' ? ['extended'] : ['standard'],
                  extra: code === 'extra',
              },
    );
}

export function DynamicInteractionExample() {
    const form = useForm<Values>({ defaultValues: defaults });
    const code = useWatch({ control: form.control, name: 'code' });
    const choice = useWatch({ control: form.control, name: 'choice' });
    const [lookup, setLookup] = useState<Lookup>();
    const currentLookup = lookup?.code === code ? lookup : undefined;
    const [history, setHistory] = useState(() =>
        startScreenHistory<Step, Values>('entry', defaults),
    );
    const [confirmLeave, setConfirmLeave] = useState(false);
    const [unknownError, setUnknownError] = useState(false);
    const current = history.entries.at(-1)!;
    const configuration = resolveConditionalPresentation(
        base,
        screenId,
        scope,
        ancestry,
        { lookup: currentLookup },
        rules,
    );
    const actions = useScreenActions({
        LOOKUP: resultAction({
            mode: 'latest-read',
            loading: { type: 'section', target: 'lookup' },
            execute: () => mockLookup(code),
            isCurrent: () => form.getValues('code') === code,
            apply: (response) => {
                if (response.status === 'rejected') {
                    setLookup(undefined);
                    setUnknownError(
                        !applyFieldErrors<Values>(form, response.codes, {
                            'invalid-code': { field: 'code', message: 'Use a valid lookup code.' },
                        }),
                    );
                    return;
                }
                setLookup(response);
                setUnknownError(false);
                form.clearErrors();
                applyFormResponse<Values, Lookup>(form, response, (result, set) => {
                    set('choice', result.choices[0] ?? '');
                    set('reference', '');
                });
            },
        }),
    });
    const codeField = form.register('code', { required: 'Enter a code.' });
    function next() {
        if (!currentLookup) return;
        const values = form.getValues();
        const effective = configuredFieldIssues(values, configuration, screenId);
        const applicable = effective.filter(
            (issue) => current.screenId !== 'entry' || issue.path[0] !== 'reference',
        );
        if (applicable.length) {
            for (const issue of applicable) {
                const field = issue.path[0];
                if (field === 'code' || field === 'choice' || field === 'reference')
                    form.setError(field, { type: 'rule', message: issue.message });
            }
            return;
        }
        const target =
            current.screenId === 'extra'
                ? 'review'
                : selectScopedTransition<{ extra: boolean }, Step>(
                      { extra: currentLookup.extra },
                      scope,
                      ancestry,
                      [
                          { target: 'review' },
                          {
                              tenantId: scope.tenantId,
                              when: (facts) => facts.extra,
                              target: 'extra',
                          },
                      ],
                  );
        if (target) setHistory((old) => visitScreen(old, target, values));
    }
    return (
        <Stack spacing={2}>
            <Alert severity="info">
                UI-only fixture. Use normal, extra, invalid or offline as the lookup code.
            </Alert>
            <h2>
                {current.screenId === 'entry'
                    ? 'Lookup'
                    : current.screenId === 'extra'
                      ? 'Additional information'
                      : 'Review'}
            </h2>
            {current.screenId === 'entry' && (
                <>
                    <label>
                        Lookup code{' '}
                        <input
                            {...codeField}
                            onChange={(event) => {
                                void codeField.onChange(event);
                                actions.cancelRead('LOOKUP');
                                actions.clearError('LOOKUP');
                                setLookup(undefined);
                                applyFieldLifecycle(form, 'choice', {
                                    kind: 'clear',
                                    value: '',
                                    clearError: true,
                                });
                                applyFieldLifecycle(form, 'reference', {
                                    kind: 'clear',
                                    value: '',
                                    clearError: true,
                                });
                                form.clearErrors('code');
                                setUnknownError(false);
                            }}
                        />
                    </label>
                    {form.formState.errors.code && (
                        <Alert severity="error">{form.formState.errors.code.message}</Alert>
                    )}
                    <Button
                        type="button"
                        onClick={async () => {
                            if (await form.trigger('code')) {
                                setLookup(undefined);
                                await actions.runResult('LOOKUP');
                            }
                        }}
                    >
                        Run lookup
                    </Button>
                    <ActionRegion
                        busy={actions.isLoading('section', 'lookup')}
                        label="Loading choices…"
                    >
                        {actions.state.status === 'error' && (
                            <Alert severity="error">Lookup unavailable. Retry.</Alert>
                        )}
                        {unknownError && <Alert severity="error">Could not complete lookup.</Alert>}
                        <label>
                            Available choice{' '}
                            <select
                                {...form.register('choice')}
                                disabled={!currentLookup}
                                value={choice}
                            >
                                <option value="">Select</option>
                                {currentLookup &&
                                    configuration['Example.field.choice']?.options?.map((value) => (
                                        <option key={value} value={value}>
                                            {value}
                                        </option>
                                    ))}
                            </select>
                        </label>
                        {form.formState.errors.choice && (
                            <Alert severity="error">{form.formState.errors.choice.message}</Alert>
                        )}
                    </ActionRegion>
                </>
            )}
            {current.screenId === 'extra' && (
                <>
                    <label>
                        Reference{' '}
                        <input
                            {...form.register('reference')}
                            required={configuration['Example.field.reference']?.required}
                        />
                    </label>
                    {form.formState.errors.reference && (
                        <Alert severity="error">{form.formState.errors.reference.message}</Alert>
                    )}
                </>
            )}
            {current.screenId === 'review' && <p>Selected: {current.input.choice}</p>}
            <Stack direction="row" spacing={1}>
                {current.screenId !== 'entry' && (
                    <Button onClick={() => setHistory(backScreen)}>Back</Button>
                )}
                {current.screenId !== 'review' && (
                    <Button
                        variant="contained"
                        disabled={!currentLookup || actions.busy}
                        onClick={next}
                    >
                        Next
                    </Button>
                )}
                <Button onClick={() => setConfirmLeave(true)}>Exit example</Button>
            </Stack>
            <ConfirmationDialog
                open={confirmLeave}
                title="Discard example?"
                message="Local example values will be cleared."
                onCancel={() => setConfirmLeave(false)}
                onConfirm={() => {
                    actions.cancelRead('LOOKUP');
                    form.reset(defaults);
                    setLookup(undefined);
                    setUnknownError(false);
                    setHistory(startScreenHistory<Step, Values>('entry', defaults));
                    setConfirmLeave(false);
                }}
            />
        </Stack>
    );
}
export const ResponseDriven: Story = { render: () => <DynamicInteractionExample /> };

type Rows = { entries: { label: string }[] };

/** Reuse independent controllers: no parallel mutation or new action engine. */
export function IndependentSectionsExample() {
    const form = useForm<Rows>({ defaultValues: { entries: [{ label: '' }] } });
    const rows = useFieldArray({ control: form.control, name: 'entries' });
    const [summary, setSummary] = useState('Not loaded');
    const [details, setDetails] = useState('Not loaded');
    const summaryActions = useScreenActions({
        REFRESH: resultAction({
            mode: 'latest-read',
            loading: { type: 'section', target: 'summary' },
            execute: async () => {
                await mockLookup('normal');
                return 'Summary refreshed';
            },
            apply: setSummary,
        }),
    });
    const detailActions = useScreenActions({
        REFRESH: resultAction({
            mode: 'latest-read',
            loading: { type: 'section', target: 'details' },
            execute: async () => {
                await mockLookup('normal');
                return 'Details refreshed';
            },
            apply: setDetails,
        }),
    });
    return (
        <Stack spacing={2}>
            <ActionRegion busy={summaryActions.busy} label="Refreshing summary">
                <p>{summary}</p>
                <Button onClick={() => void summaryActions.run('REFRESH')}>Refresh summary</Button>
            </ActionRegion>
            <ActionRegion busy={detailActions.busy} label="Refreshing details">
                <p>{details}</p>
                <Button onClick={() => void detailActions.run('REFRESH')}>Refresh details</Button>
            </ActionRegion>
            <form>
                {rows.fields.map((field, index) => (
                    <div key={field.id}>
                        <label>
                            Entry {index + 1}
                            <input {...form.register(`entries.${index}.label`)} />
                        </label>
                        <Button type="button" onClick={() => rows.remove(index)}>
                            Remove entry {index + 1}
                        </Button>
                    </div>
                ))}
                <Button type="button" onClick={() => rows.append({ label: '' })}>
                    Add entry
                </Button>
                <Button
                    type="button"
                    disabled={!rows.fields.length}
                    onClick={() => {
                        applyFieldDefault(
                            form,
                            'entries.0.label',
                            'Suggested',
                            (v) => v === '',
                            rows.fields.length > 0,
                        );
                    }}
                >
                    Suggest first entry
                </Button>
            </form>
        </Stack>
    );
}
export const IndependentSections: Story = { render: () => <IndependentSectionsExample /> };

type NestedStep = 'parent' | 'child-entry' | 'child-review';
type NestedInput = { parent: string; child: string };

export function NestedWorkflowExample() {
    const [stack, setStack] = useState(() => [
        startScreenHistory<NestedStep, NestedInput>('parent', { parent: '', child: '' }),
    ]);
    const active = stack.at(-1)!.entries.at(-1)!;
    const [draft, setDraft] = useState(active.input);
    const parent = active.screenId === 'parent';
    return (
        <Stack spacing={2}>
            <h2>{parent ? 'Parent workflow' : 'Child workflow'}</h2>
            {parent ? (
                <>
                    <label>
                        Parent value
                        <input
                            value={draft.parent}
                            onChange={(event) => setDraft({ ...draft, parent: event.target.value })}
                        />
                    </label>
                    <p>Child result: {draft.child || 'None'}</p>
                    <Button
                        onClick={() => {
                            const child = { ...draft, child: '' };
                            setStack((old) => enterChildWorkflow(old, draft, 'child-entry', child));
                            setDraft(child);
                        }}
                    >
                        Open child
                    </Button>
                </>
            ) : active.screenId === 'child-entry' ? (
                <>
                    <label>
                        Child value
                        <input
                            value={draft.child}
                            onChange={(event) => setDraft({ ...draft, child: event.target.value })}
                        />
                    </label>
                    <Button
                        disabled={!draft.child.trim()}
                        onClick={() =>
                            setStack((old) =>
                                updateActiveWorkflow(old, (history) =>
                                    visitScreen(history, 'child-review', draft),
                                ),
                            )
                        }
                    >
                        Review child
                    </Button>
                </>
            ) : (
                <>
                    <p>Review: {draft.child}</p>
                    <Button
                        onClick={() => setStack((old) => updateActiveWorkflow(old, backScreen))}
                    >
                        Back to child entry
                    </Button>
                    <Button onClick={() => setStack((old) => leaveChildWorkflow(old, draft))}>
                        Complete child
                    </Button>
                </>
            )}
            {!parent && (
                <Button
                    onClick={() => {
                        const next = leaveChildWorkflow(stack);
                        setDraft(next.at(-1)!.entries.at(-1)!.input);
                        setStack(next);
                    }}
                >
                    Cancel child
                </Button>
            )}
        </Stack>
    );
}
export const NestedWorkflow: Story = { render: () => <NestedWorkflowExample /> };

/** Synthetic mounted fixture; never used as an application persistence adapter. */
export function DocumentTransferExample() {
    const [documents, setDocuments] = useState<DocumentReference[]>([]);
    const fixture = useRef(new Map<string, File>());
    const service: DocumentService = {
        async upload(file, signal, report) {
            report(25);
            await mockLookup('normal');
            signal.throwIfAborted();
            const id = crypto.randomUUID();
            fixture.current.set(id, file);
            report(100);
            return { id, name: file.name };
        },
        async download(id, signal) {
            signal.throwIfAborted();
            const file = fixture.current.get(id);
            if (!file) throw Error('Document not found');
            return file;
        },
        async reconcileUpload(_, signal) {
            signal.throwIfAborted();
            return true;
        },
    };
    return (
        <DocumentTransfer
            service={service}
            documents={documents}
            onUploaded={(reference) => setDocuments((old) => [...old, reference])}
            accept={['text/plain', 'application/pdf']}
            maxBytes={1024 * 1024}
        />
    );
}
export const Documents: Story = { render: () => <DocumentTransferExample /> };
