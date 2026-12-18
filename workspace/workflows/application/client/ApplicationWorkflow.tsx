'use client';
import {
    createContext,
    Suspense,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import {
    workflowViewCheckpointSchema,
    type WorkflowViewCheckpoint,
    type ApplicationInput,
    type WorkflowTransition,
} from '@company/data-access';
import { validateCommittedDestination } from '@company/screen-engine';
import { SESSION_EXPIRED_EVENT } from '@framework/contracts';
import type { AppContext } from '@workspace/scope';
import type { ApplicationScreenId } from '#workspace/screen-identities';
import type {
    ComponentConfiguration,
    ResolvedTemplate,
    ComposedSection,
    DeclarativePresentationSpec,
} from '@framework/configuration';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import {
    startApplication,
    restoreApplication,
    applicationTransition,
    applyCommittedApplicationTransition,
    type ApplicationEvent,
    type NavigationEvent,
    type ApplicationNavigation,
} from '@workspace/application-workflow';
import type { Panel } from '@workspace/application-sections';
import {
    WorkflowSessionProvider,
    useWorkflowSession,
    ApplicationVariantProvider,
    type ApplicationVariant,
    type PremiumCalculationService,
    type PremiumCalculationState,
} from '@workspace/application-model';
import { APPLICATION_SCREEN_IDS, SCREEN_IDS } from '#workspace/screen-identities';
import { Alert, Box, Button } from '@mui/material';
import { LoadingState } from '@framework/screen-templates';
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

type ResolveBindings = (
    configuration: ComponentConfiguration,
    coverageRenderer?: string,
) => ApplicationVariant;
const ProductBindings = createContext<ResolveBindings | null>(null);
export const ProductBindingProvider = ProductBindings.Provider;

type Journey = {
    navigation: ApplicationNavigation<ApplicationInput>;
    screenId: ApplicationScreenId;
    view: ReactNode;
    draft?: Readonly<ApplicationInput>;
    initialSection?: string;
};

/** Native history updates retain the mounted RSC journey; only the opaque ID is in the URL. */
function setWorkflowUrl(workflowId?: string) {
    const url = new URL(window.location.href);
    if (!url.pathname.endsWith('/application')) return;
    if (workflowId) url.searchParams.set('workflowId', workflowId);
    else url.searchParams.delete('workflowId');
    window.history.replaceState(null, '', url);
}

export function ApplicationWorkflow({
    workspace,
    initialView,
    initialCheckpoint,
    transitionAction,
    calculatePremium,
}: {
    workspace: AppContext;
    initialView: ReactNode;
    initialCheckpoint?: WorkflowViewCheckpoint;
    transitionAction: (input: WorkflowTransition) => Promise<unknown>;
    calculatePremium?: PremiumCalculationService;
}) {
    const [journey, setJourney] = useState<Journey>(() => ({
        navigation: initialCheckpoint
            ? restoreApplication(initialCheckpoint)
            : startApplication<ApplicationInput>(),
        screenId: initialCheckpoint?.screenId ?? SCREEN_IDS.registration,
        view: initialView,
        draft:
            initialCheckpoint?.screenId === SCREEN_IDS.registration
                ? initialCheckpoint.model
                : undefined,
    }));
    const { navigation, screenId, view, draft, initialSection } = journey;
    const state = navigation.review;
    const [registrationPanels, rememberPanels] = useState<Record<Panel, boolean>>();
    const [premiumCalculation, setPremiumCalculation] = useState<PremiumCalculationState>();
    const checkpoint = useRef<{ id: string; version: number } | undefined>(
        initialCheckpoint
            ? { id: initialCheckpoint.workflowId, version: initialCheckpoint.version }
            : undefined,
    );
    const pending = useRef<WorkflowTransition | undefined>(undefined);
    const retryOperation = useRef<(() => Promise<unknown>) | undefined>(undefined);
    const [uncertain, setUncertain] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const saving = useRef(false);

    async function persist(
        event:
            | NavigationEvent<ApplicationInput>
            | {
                  type: 'SUBMIT';
                  snapshot: Readonly<ApplicationInput>;
                  screenId?: ApplicationScreenId;
              },
    ) {
        let action: WorkflowTransition['action'];
        switch (event.type) {
            case 'REGISTRATION_COMPLETED':
                action = 'NEXT';
                break;
            case 'BACK':
            case 'EDIT':
                action = 'BACK';
                break;
            case 'VIEW_RECEIPT_DETAILS':
                action = 'VIEW_DETAILS';
                break;
            case 'BACK_TO_COMPLETION':
                action = 'BACK_TO_COMPLETION';
                break;
            case 'SUBMIT':
                action = 'SUBMIT';
                break;
        }
        if (saving.current) throw Error('Workflow transition already executing');
        saving.current = true;
        const current = (checkpoint.current ??= { id: crypto.randomUUID(), version: 0 });
        const data = event.type === 'REGISTRATION_COMPLETED' ? event.data : undefined;
        const request = {
            workflowId: current.id,
            version: current.version,
            action,
            data,
            ...(event.screenId === undefined ? {} : { requestedScreenId: event.screenId }),
        };
        const replay = pending.current !== undefined;
        try {
            if (pending.current && JSON.stringify(request) !== JSON.stringify(pending.current))
                throw Error('Resolve the pending workflow operation before changing it');
            const exact = (pending.current ??= structuredClone(request));
            // Preserve only the opaque ID even if the first write's response is lost.
            if (current.version === 0) setWorkflowUrl(current.id);
            const response = await transitionAction(exact);
            if (
                response &&
                typeof response === 'object' &&
                'rejected' in response &&
                response.rejected === true
            ) {
                if (!replay) {
                    pending.current = undefined;
                    retryOperation.current = undefined;
                    if (current.version === 0) setWorkflowUrl();
                }
                throw Error('Workflow validation rejected');
            }
            if (
                response &&
                typeof response === 'object' &&
                'sessionExpired' in response &&
                response.sessionExpired === true
            ) {
                if (!replay) {
                    pending.current = undefined;
                    retryOperation.current = undefined;
                    if (current.version === 0) setWorkflowUrl();
                }
                window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
                throw Error('Session expired');
            }
            if (
                !response ||
                typeof response !== 'object' ||
                !('view' in response) ||
                !response.view
            )
                throw Error('Missing server-composed view');
            const { view: destination, ...acknowledgement } = response;
            const result = workflowViewCheckpointSchema.parse(acknowledgement);
            validateCommittedDestination(result, {
                workflowId: current.id,
                version: current.version,
                targets: event.screenId === undefined ? APPLICATION_SCREEN_IDS : [event.screenId],
                requireReceipt: action === 'SUBMIT',
            });
            // Check the acknowledged destination's business-state prerequisites before
            // accepting its checkpoint. The server, not the screen action, selects the view.
            const committedEvent: ApplicationEvent<ApplicationInput> =
                event.type === 'SUBMIT'
                    ? {
                          type: 'SUBMISSION_RESULT',
                          result: { status: 'success', receipt: { id: result.receiptId ?? '' } },
                          snapshot: event.snapshot,
                      }
                    : event;
            const expectedNavigation = applyCommittedApplicationTransition(
                navigation,
                committedEvent,
                result.screenId,
            );
            const committedNavigation = restoreApplication(result);
            if (
                expectedNavigation.review.step !== committedNavigation.review.step ||
                expectedNavigation.showReceiptDetails !== committedNavigation.showReceiptDetails ||
                (expectedNavigation.review.step === 'completion' &&
                    (committedNavigation.review.step !== 'completion' ||
                        expectedNavigation.review.receiptId !==
                            committedNavigation.review.receiptId))
            )
                throw Error('Committed workflow state mismatch');
            checkpoint.current = { id: current.id, version: result.version };
            pending.current = undefined;
            retryOperation.current = undefined;
            setUncertain(false);
            return {
                screenId: result.screenId,
                view: destination as ReactNode,
                receiptId: result.receiptId,
                navigation: committedNavigation,
                draft: result.screenId === SCREEN_IDS.registration ? result.model : undefined,
            };
        } catch (error) {
            setUncertain(Boolean(pending.current));
            throw error;
        } finally {
            saving.current = false;
        }
    }

    async function submit(screenId?: ApplicationScreenId) {
        if (state.step !== 'confirmation') throw Error('Confirmation required');
        if (!pending.current) retryOperation.current = () => submit(screenId);
        const result = await persist({ type: 'SUBMIT', snapshot: state.snapshot, screenId });
        if (!result.receiptId) throw Error('Committed receipt required');
        setJourney({ screenId: result.screenId, view: result.view, navigation: result.navigation });
        return { id: result.receiptId };
    }

    async function dispatch(event: ApplicationEvent<ApplicationInput>) {
        if (event.type === 'SUBMISSION_RESULT') {
            if (event.result.status === 'unconfirmed')
                setJourney((current) => ({
                    ...current,
                    navigation: applicationTransition(current.navigation, event),
                }));
            return;
        }
        if (!pending.current) {
            const original = structuredClone(event);
            retryOperation.current = () => dispatch(original);
        }
        const destination = await persist(event);
        const returning =
            destination.navigation.review.step === 'registration' && state.step === 'confirmation';
        setJourney({
            screenId: destination.screenId,
            view: destination.view,
            navigation: destination.navigation,
            draft: destination.draft,
            initialSection: returning && event.type === 'EDIT' ? event.sectionId : undefined,
        });
    }

    return (
        <WorkflowSessionProvider
            value={{
                workspace,
                navigation,
                screenId,
                draft,
                initialSection,
                dispatch,
                submit,
                registrationPanels,
                rememberPanels,
                calculatePremium,
                premiumCalculation,
                setPremiumCalculation,
            }}
        >
            {uncertain && (
                <Alert
                    severity="warning"
                    action={
                        <Button
                            color="inherit"
                            disabled={retrying}
                            onClick={async () => {
                                setRetrying(true);
                                try {
                                    await retryOperation.current?.();
                                } catch {
                                    /* preserve the original pending operation */
                                } finally {
                                    setRetrying(false);
                                }
                            }}
                        >
                            Retry saved operation
                        </Button>
                    }
                >
                    The previous operation may have been saved. Retry the original operation without
                    changing it. Reopening this workflow URL retrieves the last committed progress,
                    but unsaved edits and the pending retry payload are lost.
                </Alert>
            )}
            <Box inert={uncertain}>
                <Suspense fallback={<LoadingState />}>{view}</Suspense>
            </Box>
        </WorkflowSessionProvider>
    );
}

/** A server-composed view carries only the props needed by its interactive islands. */
export function ApplicationScreenView({
    screenId,
    template,
    components,
    sharedComponents,
    sharedPresentation,
    coverageRenderer,
    children,
}: {
    screenId: ApplicationScreenId;
    template: ResolvedTemplate;
    components: ComponentConfiguration;
    sharedComponents: readonly ComposedSection[];
    sharedPresentation?: DeclarativePresentationSpec;
    coverageRenderer?: string;
    children: ReactNode;
}) {
    useWorkflowSession(screenId);
    const bind = useContext(ProductBindings);
    if (!bind) throw Error('Product UI bindings required');
    const variant = useMemo(
        () => bind(components, coverageRenderer),
        [bind, components, coverageRenderer],
    );
    return (
        <ComponentConfigurationProvider screenId={screenId} configuration={components}>
            <ScreenTemplateProvider
                configuration={template}
                sharedComponents={sharedComponents}
                sharedPresentation={sharedPresentation}
            >
                <ApplicationVariantProvider value={variant}>{children}</ApplicationVariantProvider>
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
