'use client';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
    transitionApplication,
    type ApplicationInput,
    type WorkflowTransition,
} from '@company/data-access';
import type { AppContext } from '@workspace/scope';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import {
    ScreenRuntime,
    lazyScreen,
    preloadWhenIdle,
    type ScreenDefinition,
} from '@company/screen-engine';
import {
    startApplication,
    applicationTransition,
    type ApplicationEvent,
} from '@workspace/application-workflow';
import { initialPanels, type Panel } from '@workspace/application-sections';
import { applicationDefaults, type ApplicationVariant } from '@workspace/application-model';
import { registrationDefinition } from '@workspace/screen-registration';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { LoadingState } from '@framework/screen-templates';
import { restoreRegistration } from './workflow-actions';
const confirmation = lazyScreen(SCREEN_IDS.confirmation, () =>
    import('@workspace/screen-confirmation').then((m) => m.confirmationDefinition),
);
const completion = lazyScreen(SCREEN_IDS.completion, () =>
    import('@workspace/screen-completion').then((m) => m.completionDefinition),
);
const confirmationDefinition = confirmation.definition,
    completionDefinition = completion.definition;
export {
    defineApplicationVariant,
    StandardCoverage,
    type ApplicationVariant,
    type CoverageComponent,
    type ProductDesign,
    type PanelExtensions,
    type PanelExtension,
    type ProductValidation,
} from '@workspace/application-model';
export function ApplicationWorkflow({
    workspace,
    initialScreen,
    resolveVariant,
}: {
    workspace: AppContext;
    initialScreen: ActiveScreenConfiguration;
    resolveVariant: (screen: ActiveScreenConfiguration) => ApplicationVariant;
}) {
    const [journey, setJourney] = useState(() => ({
        navigation: startApplication<ApplicationInput>(),
        screen: initialScreen,
    }));
    const { navigation, screen } = journey;
    const variant = useMemo(() => resolveVariant(screen), [resolveVariant, screen]);
    const methods = useForm<ApplicationInput>({
        resolver: zodResolver(variant.schema),
        defaultValues: applicationDefaults(variant),
        shouldUnregister: false,
        shouldFocusError: false,
    });
    const state = navigation.review;
    const [panels, setPanels] = useState(() => initialPanels(variant));
    const [invalid, setInvalid] = useState(false);
    const [initialSection, setInitialSection] = useState<string | undefined>(undefined);
    useEffect(() => {
        if (state.step === 'registration') return preloadWhenIdle(confirmation.preload);
        if (state.step === 'confirmation') return preloadWhenIdle(completion.preload);
    }, [state.step]);
    const openPanel = (panel: Panel) => setPanels((old) => ({ ...old, [panel]: !old[panel] }));
    const checkpoint = useRef<{ id: string; version: number } | undefined>(undefined);
    const saving = useRef(false);

    async function persist(
        action: WorkflowTransition['action'],
        target: 'A101' | 'A102' | 'A103',
        data?: ApplicationInput,
    ) {
        if (saving.current) throw Error('Workflow transition already executing');
        saving.current = true;
        const current = (checkpoint.current ??= { id: crypto.randomUUID(), version: 0 });
        try {
            const result = await transitionApplication(workspace, {
                workflowId: current.id,
                version: current.version,
                action,
                data,
            });
            if (
                result.workflowId !== current.id ||
                result.version !== current.version + 1 ||
                result.screenId !== target ||
                (action === 'SUBMIT' && !result.receiptId)
            )
                throw Error('Invalid workflow acknowledgement');
            // Validate the destination's registered renderers before advancing the checkpoint.
            resolveVariant(result.screen);
            checkpoint.current = { id: current.id, version: result.version };
            return result;
        } finally {
            saving.current = false;
        }
    }

    async function submit() {
        if (state.step !== 'confirmation') throw Error('Confirmation required');
        const result = await persist('SUBMIT', 'A103');
        const receipt = { id: result.receiptId! };
        setJourney((current) => ({
            screen: result.screen,
            navigation: applicationTransition(current.navigation, {
                type: 'SUBMISSION_RESULT',
                result: { status: 'success', receipt },
                snapshot: state.snapshot,
            }),
        }));
        return receipt;
    }

    async function dispatch(event: ApplicationEvent<ApplicationInput>) {
        let destination = screen;
        switch (event.type) {
            case 'REGISTRATION_COMPLETED':
                destination = (await persist('NEXT', 'A102', event.data)).screen;
                break;
            case 'BACK':
            case 'EDIT':
                destination = (await persist('BACK', 'A101')).screen;
                break;
            case 'VIEW_RECEIPT_DETAILS':
                destination = (await persist('VIEW_DETAILS', 'A102')).screen;
                break;
            case 'BACK_TO_COMPLETION':
                destination = (await persist('BACK_TO_COMPLETION', 'A103')).screen;
                break;
            case 'SUBMISSION_RESULT':
                if (event.result.status === 'success') return; // submit() owns committed success.
                break;
        }
        // Navigation side effects are owned here; the transition itself is pure.
        if ((event.type === 'EDIT' || event.type === 'BACK') && state.step === 'confirmation') {
            const sectionId = event.type === 'EDIT' ? event.sectionId : undefined;
            restoreRegistration({
                snapshot: state.snapshot,
                sectionId,
                methods,
                setInvalid,
                setInitialSection,
                setPanels,
            });
        }
        setJourney((current) => ({
            screen: destination,
            navigation: applicationTransition(current.navigation, event),
        }));
    }
    const configuration = screen.components;
    if (state.step === 'registration')
        return (
            <WorkflowScreen
                definition={registrationDefinition}
                workspace={workspace}
                configuration={configuration}
                template={screen.template}
                input={{
                    methods,
                    variant,
                    panels,
                    invalid,
                    initialSection,
                    dispatch,
                    openPanel,
                    setInvalid,
                    setPanels,
                }}
            />
        );
    if (state.step === 'completion' && !navigation.showReceiptDetails)
        return (
            <WorkflowScreen
                definition={completionDefinition}
                workspace={workspace}
                configuration={configuration}
                template={screen.template}
                input={{ variant, state, dispatch }}
            />
        );
    return (
        <WorkflowScreen
            definition={confirmationDefinition}
            workspace={workspace}
            configuration={configuration}
            template={screen.template}
            input={{
                variant,
                state,
                dispatch,
                submissionUnconfirmed: navigation.submissionUnconfirmed,
                submit,
            }}
        />
    );
}

/** Shared provider composition; each screen retains its own typed input and START. */
function WorkflowScreen<Input, Data>({
    definition,
    workspace,
    configuration,
    template,
    input,
}: {
    definition: ScreenDefinition<Input, AppContext, Data>;
    workspace: AppContext;
    configuration: ActiveScreenConfiguration['components'];
    template: ActiveScreenConfiguration['template'];
    input: Input;
}) {
    return (
        <ComponentConfigurationProvider screenId={definition.id} configuration={configuration}>
            <ScreenTemplateProvider configuration={template}>
                <Suspense fallback={<LoadingState />}>
                    <ScreenRuntime
                        key={definition.id}
                        definition={definition}
                        workspace={workspace}
                        input={input}
                    />
                </Suspense>
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
