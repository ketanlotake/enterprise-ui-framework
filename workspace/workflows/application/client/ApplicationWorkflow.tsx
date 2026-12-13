'use client';
import { Suspense, useMemo, useRef, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
    workflowResponseSchema,
    type ApplicationInput,
    type WorkflowTransition,
} from '@company/data-access';
import type { AppContext } from '@workspace/scope';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import {
    startApplication,
    applicationTransition,
    type ApplicationEvent,
} from '@workspace/application-workflow';
import { initialPanels, type Panel } from '@workspace/application-sections';
import {
    applicationDefaults,
    WorkflowScreenProvider,
    type ApplicationVariant,
    type WorkflowScreenInput,
    type ComposedView,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { LoadingState } from '@framework/screen-templates';
import { restoreRegistration } from './workflow-actions';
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
    initialView,
    transitionAction,
    resolveVariant,
}: {
    workspace: AppContext;
    initialView: ComposedView;
    transitionAction: (input: WorkflowTransition) => Promise<unknown>;
    resolveVariant: (screen: ActiveScreenConfiguration) => ApplicationVariant;
}) {
    const [journey, setJourney] = useState(() => ({
        navigation: startApplication<ApplicationInput>(),
        ...initialView,
    }));
    const { navigation, screen, view } = journey;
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
            const response = await transitionAction({
                workflowId: current.id,
                version: current.version,
                action,
                data,
            });
            if (
                !response ||
                typeof response !== 'object' ||
                !('view' in response) ||
                !response.view
            )
                throw Error('Missing server-composed view');
            const result = workflowResponseSchema.parse(response);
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
            return { ...result, view: response.view as ReactNode };
        } finally {
            saving.current = false;
        }
    }

    async function submit() {
        if (state.step !== 'confirmation') throw Error('Confirmation required');
        const result = await persist('SUBMIT', 'A103');
        if (!result.receiptId) throw Error('Committed receipt required');
        const receipt = { id: result.receiptId };
        setJourney((current) => ({
            screen: result.screen,
            view: result.view,
            navigation: applicationTransition(current.navigation, {
                type: 'SUBMISSION_RESULT',
                result: { status: 'success', receipt },
                snapshot: state.snapshot,
            }),
        }));
        return receipt;
    }

    async function dispatch(event: ApplicationEvent<ApplicationInput>) {
        let destination: ComposedView = { screen, view };
        switch (event.type) {
            case 'REGISTRATION_COMPLETED':
                destination = await persist('NEXT', 'A102', event.data);
                break;
            case 'BACK':
            case 'EDIT':
                destination = await persist('BACK', 'A101');
                break;
            case 'VIEW_RECEIPT_DETAILS':
                destination = await persist('VIEW_DETAILS', 'A102');
                break;
            case 'BACK_TO_COMPLETION':
                destination = await persist('BACK_TO_COMPLETION', 'A103');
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
            ...destination,
            navigation: applicationTransition(current.navigation, event),
        }));
    }
    let current: WorkflowScreenInput;
    if (state.step === 'registration') {
        if (screen.screenId !== SCREEN_IDS.registration) throw Error('Committed screen mismatch');
        current = {
            screenId: SCREEN_IDS.registration,
            workspace,
            input: {
                methods,
                variant,
                panels,
                invalid,
                initialSection,
                dispatch,
                openPanel,
                setInvalid,
                setPanels,
            },
        };
    } else if (state.step === 'completion' && !navigation.showReceiptDetails) {
        if (screen.screenId !== SCREEN_IDS.completion) throw Error('Committed screen mismatch');
        current = {
            screenId: SCREEN_IDS.completion,
            workspace,
            input: { variant, state, dispatch },
        };
    } else {
        if (screen.screenId !== SCREEN_IDS.confirmation) throw Error('Committed screen mismatch');
        current = {
            screenId: SCREEN_IDS.confirmation,
            workspace,
            input: {
                variant,
                state,
                dispatch,
                submissionUnconfirmed: navigation.submissionUnconfirmed,
                submit,
            },
        };
    }
    return (
        <ComponentConfigurationProvider
            screenId={screen.screenId}
            configuration={screen.components}
        >
            <ScreenTemplateProvider configuration={screen.template}>
                <WorkflowScreenProvider value={current}>
                    <Suspense fallback={<LoadingState />}>{view}</Suspense>
                </WorkflowScreenProvider>
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
