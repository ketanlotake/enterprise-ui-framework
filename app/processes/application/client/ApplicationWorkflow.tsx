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
    applicationViewCheckpointSchema,
    applicationNextSchema,
    type ApplicationViewCheckpoint,
    type ApplicationInput,
    type ApplicationTransition,
} from '#app/data-access/index.ts';
import { ProcessRetryNotice, useProcessTransport } from '#framework/screen-engine/index.ts';
import type { AppContext } from '#app/configuration/scope.ts';
import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';
import type { ComponentConfiguration } from '#framework/configuration/index.ts';
import { ScreenRenderer } from '#app/templates/index.tsx';
import { useScreenConfiguration } from '#framework/design-system/index.tsx';
import type { ActiveBrowserScreenConfiguration } from '#app/configuration/snapshot.ts';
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
    type ApplicationProcess,
} from '#app/processes/application/definition/process.ts';
import { chooseDestination } from '#app/processes/application/definition/rules.ts';
import { processScreen, type ScreenNext } from '#framework/configuration/index.ts';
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
    initialCheckpoint?: ApplicationViewCheckpoint;
    transitionAction: (input: ApplicationTransition) => Promise<unknown>;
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
    const transport = useProcessTransport({
        initial: initialCheckpoint,
        transitionAction,
        parseAcknowledgement: (value) => applicationViewCheckpointSchema.parse(value),
        parseNext: (value): ScreenNext => applicationNextSchema.parse(value),
        onStarted: setWorkflowUrl,
    });

    function persist(
        event:
            | NavigationEvent<ApplicationInput>
            | {
                  type: 'SUBMIT';
                  snapshot: Readonly<ApplicationInput>;
                  screenId?: ApplicationScreenId;
              },
    ) {
        // One name end to end: the event type is the screen action and the transport action.
        const action: ApplicationTransition['action'] = event.type;
        // The current screen's action chooses the destination from its next-screen rules; the
        // server accepts it only if it is on that action's allowed list (ADR-045).
        const requestedScreenId =
            event.screenId ??
            chooseDestination(next[action], {
                tenantId: workspace.tenantId,
                productId: workspace.productId,
                model:
                    event.type === 'NEXT'
                        ? event.data
                        : state.step === 'registration'
                          ? undefined
                          : state.snapshot,
                receiptId: state.step === 'completion' ? state.receiptId : null,
            });
        const data = event.type === 'NEXT' ? event.data : undefined;
        return transport.send(
            { action, data, requestedScreenId },
            ({ acknowledgement: result, view: destination, next: destinationNext }) => {
                // Check the acknowledged destination's business-state prerequisites before
                // accepting its checkpoint. The server, not the screen action, selects the view.
                const committedEvent: ApplicationEvent<ApplicationInput> =
                    event.type === 'SUBMIT'
                        ? {
                              type: 'SUBMISSION_RESULT',
                              result: {
                                  status: 'success',
                                  receipt: { id: result.receiptId ?? '' },
                              },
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
                    expectedNavigation.showReceiptDetails !==
                        committedNavigation.showReceiptDetails ||
                    (expectedNavigation.review.step === 'completion' &&
                        (committedNavigation.review.step !== 'completion' ||
                            expectedNavigation.review.receiptId !==
                                committedNavigation.review.receiptId))
                )
                    throw Error('Committed workflow state mismatch');
                return {
                    screenId: result.screenId,
                    next: destinationNext,
                    view: destination,
                    receiptId: result.receiptId,
                    navigation: committedNavigation,
                    draft:
                        result.screenId === processScreen(steps, 'registration')
                            ? result.model
                            : undefined,
                };
            },
            { requireReceipt: action === 'SUBMIT' },
        );
    }

    async function submit(screenId?: ApplicationScreenId) {
        if (state.step !== 'confirmation') throw Error('Confirmation required');
        transport.rememberRetry(() => submit(screenId));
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
        const original = structuredClone(event);
        transport.rememberRetry(() => dispatch(original));
        const destination = await persist(event);
        const returning =
            destination.navigation.review.step === 'registration' && state.step === 'confirmation';
        setProcess({
            screenId: destination.screenId,
            next: destination.next,
            view: destination.view,
            navigation: destination.navigation,
            draft: destination.draft,
            initialSection: returning && event.type === 'BACK' ? event.sectionId : undefined,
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
            <ProcessRetryNotice
                uncertain={transport.uncertain}
                retrying={transport.retrying}
                onRetry={transport.retry}
            >
                <Suspense fallback={<LoadingState />}>{view}</Suspense>
            </ProcessRetryNotice>
        </WorkflowSessionProvider>
    );
}

/** A server-composed view carries only the props needed by its interactive islands. */
export function ApplicationScreenView({
    configuration,
    coverageRenderer,
    children,
}: {
    configuration: ActiveBrowserScreenConfiguration<ApplicationScreenId>;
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
