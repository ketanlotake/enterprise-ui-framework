'use client';
import {
    createContext,
    Suspense,
    useCallback,
    useContext,
    useLayoutEffect,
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
} from '#app/data-access/index.ts';
import { validateCommittedDestination } from '#framework/screen-engine/index.ts';
import { SESSION_EXPIRED_EVENT } from '#framework/contracts/index.ts';
import type { AppContext } from '#app/configuration/scope.ts';
import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';
import type { ComponentConfiguration } from '#framework/configuration/index.ts';
import { ScreenRenderer } from '#app/templates/index.tsx';
import { useScreenConfiguration } from '#framework/design-system/index.tsx';
import type { ActiveScreenConfiguration } from '#app/configuration/snapshot.ts';
import {
    startApplication,
    restoreApplication,
    applicationTransition,
    applyCommittedApplicationTransition,
    type ApplicationEvent,
    type NavigationEvent,
    type ApplicationNavigation,
} from '#app/processes/application/workflow.ts';
import type { Panel } from '#app/processes/application/sections.ts';
import {
    WorkflowSessionProvider,
    useWorkflowSession,
    ApplicationVariantProvider,
    type ApplicationVariant,
    type PremiumCalculationService,
    type PremiumCalculationState,
} from '#app/processes/application/model.tsx';
import {
    applicationProcess,
    processScreen,
    type ApplicationProcess,
} from '#app/processes/application/definition/process.ts';
import { chooseDestination, type ScreenNext } from '#app/processes/application/definition/rules.ts';
import { Alert, Box, Button } from '@mui/material';
import { LoadingState } from '#framework/layout-primitives/index.tsx';
export {
    defineApplicationVariant,
    StandardCoverage,
    type ApplicationVariant,
    type CoverageComponent,
    type ProductDesign,
    type PanelExtensions,
    type PanelExtension,
    type ProductValidation,
} from '#app/processes/application/model.tsx';

type ResolveBindings = (
    configuration: ComponentConfiguration,
    coverageRenderer?: string,
) => ApplicationVariant;
const ProductBindings = createContext<ResolveBindings | null>(null);
export const ProductBindingProvider = ProductBindings.Provider;

type Process = {
    navigation: ApplicationNavigation<ApplicationInput>;
    screenId: ApplicationScreenId;
    /** The current screen's next-screen lists only (ADR-045). */
    next: ScreenNext;
    view: ReactNode;
    draft?: Readonly<ApplicationInput>;
    initialSection?: string;
};

/** Native history updates retain the mounted RSC process; only the opaque ID is in the URL. */
function setWorkflowUrl(workflowId?: string) {
    const url = new URL(window.location.href);
    if (!url.pathname.endsWith('/application')) return;
    if (workflowId) url.searchParams.set('workflowId', workflowId);
    else url.searchParams.delete('workflowId');
    window.history.replaceState(null, '', url);
}

/** The screen action whose next-screen list a workflow event uses (ADR-045). */
function screenAction(type: NavigationEvent<ApplicationInput>['type'] | 'SUBMIT') {
    switch (type) {
        case 'REGISTRATION_COMPLETED':
            return 'NEXT';
        case 'SUBMIT':
            return 'SUBMIT';
        case 'VIEW_RECEIPT_DETAILS':
            return 'DETAILS';
        case 'BACK':
        case 'EDIT':
        case 'BACK_TO_COMPLETION':
            return 'BACK';
    }
}

export function ApplicationWorkflow({
    workspace,
    initialView,
    initialCheckpoint,
    transitionAction,
    calculatePremium,
    processDefinition: steps = applicationProcess,
    next: initialNext,
}: {
    workspace: AppContext;
    initialView: ReactNode;
    initialCheckpoint?: WorkflowViewCheckpoint;
    transitionAction: (input: WorkflowTransition) => Promise<unknown>;
    calculatePremium?: PremiumCalculationService;
    /** The scope's resolved process; the base process when no variant applies. */
    processDefinition?: ApplicationProcess;
    /** Next-screen lists of the initial screen's actions; each step brings the next one's. */
    next: ScreenNext;
}) {
    const [processDefinition, setProcess] = useState<Process>(() => ({
        navigation: initialCheckpoint
            ? restoreApplication(initialCheckpoint, steps)
            : startApplication<ApplicationInput>(),
        screenId: initialCheckpoint?.screenId ?? processScreen(steps, 'registration'),
        next: initialNext,
        view: initialView,
        draft:
            initialCheckpoint?.screenId === processScreen(steps, 'registration')
                ? initialCheckpoint.model
                : undefined,
    }));
    const { navigation, screenId, next, view, draft, initialSection } = processDefinition;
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
        // The current screen's action chooses the destination from its next-screen rules; the
        // server accepts it only if it is on that action's allowed list (ADR-045).
        const requestedScreenId =
            event.screenId ??
            chooseDestination(next[screenAction(event.type)], {
                tenantId: workspace.tenantId,
                productId: workspace.productId,
                model:
                    event.type === 'REGISTRATION_COMPLETED'
                        ? event.data
                        : state.step === 'registration'
                          ? undefined
                          : state.snapshot,
                receiptId: state.step === 'completion' ? state.receiptId : null,
            });
        if (saving.current) throw Error('Workflow transition already executing');
        saving.current = true;
        const current = (checkpoint.current ??= { id: crypto.randomUUID(), version: 0 });
        const data = event.type === 'REGISTRATION_COMPLETED' ? event.data : undefined;
        const request = {
            workflowId: current.id,
            version: current.version,
            action,
            data,
            requestedScreenId,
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
                !response.view ||
                !('next' in response) ||
                !response.next
            )
                throw Error('Missing server-composed view or next-screen lists');
            const {
                view: destination,
                next: destinationNext,
                ...acknowledgement
            } = response as { view: unknown; next: ScreenNext };
            const result = workflowViewCheckpointSchema.parse(acknowledgement);
            validateCommittedDestination(result, {
                workflowId: current.id,
                version: current.version,
                targets: [requestedScreenId],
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
                steps,
            );
            const committedNavigation = restoreApplication(result, steps);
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
                next: destinationNext,
                view: destination as ReactNode,
                receiptId: result.receiptId,
                navigation: committedNavigation,
                draft:
                    result.screenId === processScreen(steps, 'registration')
                        ? result.model
                        : undefined,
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
        setProcess({
            screenId: result.screenId,
            next: result.next,
            view: result.view,
            navigation: result.navigation,
        });
        return { id: result.receiptId };
    }

    async function dispatch(event: ApplicationEvent<ApplicationInput>) {
        if (event.type === 'SUBMISSION_RESULT') {
            if (event.result.status === 'unconfirmed')
                setProcess((current) => ({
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
        setProcess({
            screenId: destination.screenId,
            next: destination.next,
            view: destination.view,
            navigation: destination.navigation,
            draft: destination.draft,
            initialSection: returning && event.type === 'EDIT' ? event.sectionId : undefined,
        });
    }

    // Screens get stable dispatch/submit handles that always call this render's logic, so the
    // session value changes only when process facts change, not on retry or warning state.
    const handlers = useRef({ dispatch, submit });
    useLayoutEffect(() => {
        handlers.current = { dispatch, submit };
    });
    const stableDispatch = useCallback(
        (event: ApplicationEvent<ApplicationInput>) => handlers.current.dispatch(event),
        [],
    );
    const stableSubmit = useCallback(
        (screenId?: ApplicationScreenId) => handlers.current.submit(screenId),
        [],
    );
    const session = useMemo(
        () => ({
            workspace,
            processDefinition: steps,
            navigation,
            screenId,
            draft,
            initialSection,
            dispatch: stableDispatch,
            submit: stableSubmit,
            registrationPanels,
            rememberPanels,
            calculatePremium,
            premiumCalculation,
            setPremiumCalculation,
        }),
        [
            workspace,
            steps,
            navigation,
            screenId,
            draft,
            initialSection,
            stableDispatch,
            stableSubmit,
            registrationPanels,
            calculatePremium,
            premiumCalculation,
        ],
    );

    return (
        <WorkflowSessionProvider value={session}>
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
    configuration,
    coverageRenderer,
    children,
}: {
    configuration: ActiveScreenConfiguration;
    coverageRenderer?: string;
    children: ReactNode;
}) {
    useWorkflowSession(configuration.screenId);
    return (
        <ScreenRenderer configuration={configuration} orderedSections>
            <BoundApplicationVariant coverageRenderer={coverageRenderer}>
                {children}
            </BoundApplicationVariant>
        </ScreenRenderer>
    );
}

function BoundApplicationVariant({
    coverageRenderer,
    children,
}: {
    coverageRenderer?: string;
    children: ReactNode;
}) {
    const { configuration: components } = useScreenConfiguration();
    const bind = useContext(ProductBindings);
    if (!bind) throw Error('Product UI bindings required');
    const variant = useMemo(
        () => bind(components, coverageRenderer),
        [bind, components, coverageRenderer],
    );
    return <ApplicationVariantProvider value={variant}>{children}</ApplicationVariantProvider>;
}
