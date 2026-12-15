'use client';
import type { AppContext } from '@company/platform-context';
import {
    bindScreenActions,
    defineScreen,
    useScreenActions,
    noInitialization,
    ScreenRuntime,
    type ScreenProps,
} from '@company/screen-engine';
import {
    useWorkflowSession,
    useApplicationVariant,
    applicationDefaults,
    premiumCalculationKey,
    type RegistrationInput,
    type RenderedSections,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { APPLICATION_STEPS } from '@workspace/application-workflow';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ApplicationInput } from '@company/data-access';
import { initialPanels, type Panel } from '@workspace/application-sections';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '@company/screen-templates';
import { AppButton, useUnsavedChangesWarning } from '@company/design-system';
import { Alert, Box } from '@mui/material';
import {
    RegistrationCoverage,
    RegistrationProvider,
    renderRegistrationSections,
    type RegistrationConfiguration,
} from './composition';

/** Register local actions; NEXT emits a validated outcome, not a destination screen. */
function useRegistrationActions({
    methods,
    variant,
    dispatch,
    setShowValidationErrors,
    setPanels,
    screenActions,
}: Pick<
    RegistrationInput,
    'methods' | 'variant' | 'dispatch' | 'setShowValidationErrors' | 'setPanels'
> & {
    screenActions: RegistrationConfiguration['screenActions'];
}) {
    const { setPremiumCalculation } = useWorkflowSession(SCREEN_IDS.registration);
    const validateAndContinue = methods.handleSubmit(
        async (data) => {
            setShowValidationErrors(false);
            await dispatch({ type: 'REGISTRATION_COMPLETED', data });
        },
        () => {
            setPanels({ contractor: true, insured: true, agent: true, payment: true });
            setShowValidationErrors(true);
        },
    );
    return useScreenActions(
        bindScreenActions(
            { NEXT: screenActions.NEXT, CLEAR: screenActions.CLEAR },
            {
                validateAndContinue: { execute: () => validateAndContinue() },
                resetRegistration: {
                    execute: () => {
                        setPremiumCalculation(undefined);
                        methods.reset(applicationDefaults(variant));
                        setShowValidationErrors(false);
                        setPanels(initialPanels(variant));
                    },
                },
            },
        ),
    );
}

type RegistrationScreenInput = RegistrationInput & {
    sections: RenderedSections;
    screenActions: RegistrationConfiguration['screenActions'];
    summaryFields?: RegistrationConfiguration['dynamicComponents'][number]['summaryFields'];
};

function RegistrationScreen({ input }: ScreenProps<RegistrationScreenInput, AppContext>) {
    const { methods, variant, showValidationErrors, initialSection, sections } = input;
    const actions = useRegistrationActions(input);
    const { premiumCalculation } = useWorkflowSession(SCREEN_IDS.registration);
    const calculating = premiumCalculation?.status === 'loading';
    useUnsavedChangesWarning(methods.formState.isDirty);
    const fieldsRef = useRef<HTMLDivElement>(null);
    const { submitCount } = methods.formState;
    useEffect(() => {
        if (!showValidationErrors || actions.busy || !submitCount) return;
        fieldsRef.current
            ?.querySelector<HTMLElement>('[aria-invalid="true"]:not([disabled])')
            ?.focus();
    }, [showValidationErrors, actions.busy, submitCount]);
    return (
        <WorkflowFrame
            step={1}
            steps={APPLICATION_STEPS}
            title="Information Registration"
            subtitle="Enter the required information to apply for insurance."
        >
            <FormProvider {...methods}>
                <Box
                    component="form"
                    noValidate
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (!calculating) void actions.run('NEXT');
                    }}
                >
                    <Box ref={fieldsRef} inert={actions.busy} aria-busy={actions.busy}>
                        <WorkflowColumns
                            revealAll={showValidationErrors}
                            initialSection={initialSection}
                            sections={sections}
                            aside={{
                                id: 'coverage',
                                label: 'Coverage',
                                node: (
                                    <RegistrationCoverage
                                        control={methods.control}
                                        variant={variant}
                                        summaryFields={input.summaryFields}
                                    />
                                ),
                            }}
                        />
                    </Box>
                    {showValidationErrors && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                            Please complete or correct the required fields before continuing.
                        </Alert>
                    )}
                    {actions.state.status === 'error' && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                            Could not complete the action. Please try again.
                        </Alert>
                    )}
                    <WorkflowActions>
                        <AppButton
                            configId="action.clear"
                            configurableVisibility
                            variant="outlined"
                            type="button"
                            disabled={actions.busy}
                            onClick={() => void actions.run('CLEAR')}
                        >
                            Clear
                        </AppButton>
                        <AppButton
                            configId="action.next"
                            type="submit"
                            disabled={actions.busy || calculating}
                        >
                            {actions.isLoading('button') ? 'Saving…' : 'Next: Confirmation →'}
                        </AppButton>
                    </WorkflowActions>
                </Box>
            </FormProvider>
        </WorkflowFrame>
    );
}
const initializers = { noInitialization };

function createRegistrationDefinition(configuration: RegistrationConfiguration) {
    const handler = configuration.screenActions.START.handler;
    if (!Object.hasOwn(initializers, handler)) throw Error('Unregistered screen initializer');
    return defineScreen({
        id: SCREEN_IDS.registration,
        Component: RegistrationScreen,
        START: initializers[handler],
    });
}

/** Subscribe only while a calculation exists; edits permanently invalidate its result. */
function InvalidateCalculation({ methods }: { methods: RegistrationInput['methods'] }) {
    const session = useWorkflowSession(SCREEN_IDS.registration);
    const { premiumCalculation, setPremiumCalculation } = session;
    const values = useWatch({ control: methods.control, defaultValue: methods.getValues() });
    useEffect(() => {
        if (
            premiumCalculation?.inputKey &&
            premiumCalculation.inputKey !== premiumCalculationKey(values)
        )
            setPremiumCalculation((current) =>
                current === premiumCalculation ? undefined : current,
            );
    }, [values, premiumCalculation, setPremiumCalculation]);
    return null;
}

/** The server supplies data; the client builds the section elements. */
export function RegistrationEntry({ configuration }: { configuration: RegistrationConfiguration }) {
    const sections = useMemo(() => renderRegistrationSections(configuration), [configuration]);
    const definition = useMemo(() => createRegistrationDefinition(configuration), [configuration]);
    const session = useWorkflowSession(SCREEN_IDS.registration);
    const variant = useApplicationVariant();
    const methods = useForm<ApplicationInput>({
        resolver: zodResolver(variant.schema),
        defaultValues: session.draft
            ? structuredClone(session.draft)
            : applicationDefaults(variant),
        shouldUnregister: false,
        shouldFocusError: false,
    });
    const [panels, setPanels] = useState(() => {
        const previous = session.registrationPanels ?? initialPanels(variant);
        const panel = (Object.keys(previous) as Panel[]).find(
            (key) => 'section.' + key === session.initialSection,
        );
        return panel ? { ...previous, [panel]: true } : { ...previous };
    });
    const [showValidationErrors, setShowValidationErrors] = useState(false);
    const coverageSection = configuration.dynamicComponents.find(({ id }) => id === 'coverage');
    if (session.navigation.review.step !== 'registration')
        throw Error('Registration state mismatch');
    const input: RegistrationInput = {
        methods,
        variant,
        panels,
        showValidationErrors,
        initialSection: session.initialSection,
        dispatch: async (event) => {
            if (event.type === 'REGISTRATION_COMPLETED') session.rememberPanels(panels);
            await session.dispatch(event);
        },
        togglePanel: (panel) =>
            setPanels((previous) => ({ ...previous, [panel]: !previous[panel] })),
        setShowValidationErrors,
        setPanels,
    };
    return (
        <RegistrationProvider value={{ workspace: session.workspace, input }}>
            {session.premiumCalculation?.inputKey && <InvalidateCalculation methods={methods} />}
            <ScreenRuntime
                definition={definition}
                workspace={session.workspace}
                input={{
                    ...input,
                    sections,
                    screenActions: configuration.screenActions,
                    summaryFields: coverageSection?.summaryFields,
                }}
            />
        </RegistrationProvider>
    );
}

export type { RegistrationConfiguration } from './composition';
