'use client';
import type { AppContext } from '#app/configuration/index.ts';
import {
    defineScreen,
    ScreenRuntime,
    type ScreenProps,
    type ScreenStartContext,
} from '#framework/screen-engine/index.ts';
import {
    useWorkflowSession,
    RegistrationSharedRegion,
    useApplicationVariant,
    applicationDefaults,
    premiumCalculationKey,
    type RegistrationInput,
    type ApplicationVariant,
    type RenderedSections,
} from '#app/processes/application/model.tsx';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ApplicationInput } from '#app/data-access/index.ts';
import { initialPanels, type Panel } from '#app/processes/application/sections.ts';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '#app/templates/index.tsx';
import { AppButton, useUnsavedChangesWarning } from '#framework/design-system/index.tsx';
import { Alert, Box } from '@mui/material';
import { useRegistrationActions } from './actions';
import {
    RegistrationCoverage,
    RegistrationProvider,
    renderRegistrationSections,
    type RegistrationConfiguration,
} from './composition';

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
        <FormProvider {...methods}>
            <WorkflowFrame
                sharedComponents={<RegistrationSharedRegion control={methods.control} />}
                title="Information Registration"
                subtitle="Enter the required information to apply for insurance."
            >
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
            </WorkflowFrame>
        </FormProvider>
    );
}
type RegistrationStartInput = {
    configuration: RegistrationConfiguration;
    variant: ApplicationVariant;
    savedModel?: Readonly<ApplicationInput>;
};

/** The authorized server entry supplies persisted values; START never writes or fetches twice. */
function initializeRegistration({ input }: ScreenStartContext<RegistrationStartInput, AppContext>) {
    return input.savedModel
        ? structuredClone(input.savedModel)
        : applicationDefaults(input.variant);
}
const initializers = { initializeRegistration };

function createRegistrationDefinition(configuration: RegistrationConfiguration) {
    const handler = configuration.screenActions.START.handler;
    if (!Object.hasOwn(initializers, handler)) throw Error('Unregistered screen initializer');
    return defineScreen({
        id: SCREEN_IDS.registration,
        Component: InitializedRegistrationScreen,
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

/** Mount editable controls only after START has selected the initial model. */
function InitializedRegistrationScreen({
    input: { configuration, variant },
    startData,
    context,
}: ScreenProps<RegistrationStartInput, AppContext, ApplicationInput>) {
    const sections = useMemo(() => renderRegistrationSections(configuration), [configuration]);
    const session = useWorkflowSession(SCREEN_IDS.registration);
    const methods = useForm<ApplicationInput>({
        resolver: zodResolver(variant.schema),
        defaultValues: startData,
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
    const { rememberPanels, dispatch: dispatchSession, initialSection, workspace } = session;
    const dispatch = useCallback<RegistrationInput['dispatch']>(
        async (event) => {
            if (event.type === 'REGISTRATION_COMPLETED') rememberPanels(panels);
            await dispatchSession(event);
        },
        [rememberPanels, dispatchSession, panels],
    );
    const togglePanel = useCallback<RegistrationInput['togglePanel']>(
        (panel) => setPanels((previous) => ({ ...previous, [panel]: !previous[panel] })),
        [],
    );
    // Stable input and provider value: sections re-render on their own state, not on every
    // parent render (fewer re-renders of every registration control).
    const input = useMemo<RegistrationInput>(
        () => ({
            methods,
            variant,
            panels,
            showValidationErrors,
            initialSection,
            dispatch,
            togglePanel,
            setShowValidationErrors,
            setPanels,
        }),
        [methods, variant, panels, showValidationErrors, initialSection, dispatch, togglePanel],
    );
    const registration = useMemo(() => ({ workspace, input }), [workspace, input]);
    const screenInput = useMemo(
        () => ({
            ...input,
            sections,
            screenActions: configuration.screenActions,
            summaryFields: coverageSection?.summaryFields,
        }),
        [input, sections, configuration.screenActions, coverageSection?.summaryFields],
    );
    if (session.navigation.review.step !== 'registration')
        throw Error('Registration state mismatch');
    return (
        <RegistrationProvider value={registration}>
            {session.premiumCalculation?.inputKey && <InvalidateCalculation methods={methods} />}
            <RegistrationScreen context={context} startData={undefined} input={screenInput} />
        </RegistrationProvider>
    );
}

/** The server supplies current-screen data; START initializes the mounted form. */
export function RegistrationEntry({ configuration }: { configuration: RegistrationConfiguration }) {
    const definition = useMemo(() => createRegistrationDefinition(configuration), [configuration]);
    const session = useWorkflowSession(SCREEN_IDS.registration);
    const variant = useApplicationVariant();
    return (
        <ScreenRuntime
            definition={definition}
            workspace={session.workspace}
            input={{ configuration, variant, savedModel: session.draft }}
        />
    );
}

export type { RegistrationConfiguration } from './composition';
