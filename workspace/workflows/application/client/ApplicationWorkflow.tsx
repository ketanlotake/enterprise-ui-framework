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
    workflowViewAcknowledgementSchema,
    type ApplicationInput,
    type WorkflowTransition,
    type WorkflowResume,
} from '@company/data-access';
import type { AppContext } from '@workspace/scope';
import type { ApplicationScreenId } from '#workspace/screen-identities';
import type { ComponentConfiguration, ResolvedTemplate } from '@framework/configuration';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import {
    startApplication,
    beginReview,
    finishReview,
    applicationTransition,
    type ApplicationEvent,
    type ApplicationNavigation,
} from '@workspace/application-workflow';
import type { Panel } from '@workspace/application-sections';
import {
    WorkflowSessionProvider,
    useWorkflowSession,
    ApplicationVariantProvider,
    type ApplicationVariant,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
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

/** Only the opaque ID goes into the URL. No customer data in browser storage. */
function rememberWorkflowId(workspace: AppContext, id?: string) {
    const url = new URL(window.location.href);
    if (
        url.pathname !==
        '/' + encodeURIComponent(workspace.tenantId) + '/' + workspace.productId + '/application'
    )
        return;
    if (id) url.searchParams.set('workflow', id);
    else url.searchParams.delete('workflow');
    window.history.replaceState(null, '', url);
}

function initialJourney(view: ReactNode, resume?: WorkflowResume): Journey {
    if (!resume)
        return {
            navigation: startApplication<ApplicationInput>(),
            screenId: SCREEN_IDS.registration,
            view,
        };
    if (resume.step === 'registration')
        return {
            navigation: startApplication<ApplicationInput>(),
            screenId: resume.screenId,
            view,
            draft: resume.data,
        };
    const review = beginReview(resume.data);
    return {
        navigation: {
            review: resume.receiptId ? finishReview(review, resume.receiptId) : review,
            showReceiptDetails: resume.step === 'details',
        },
        screenId: resume.screenId,
        view,
    };
}

export function ApplicationWorkflow({
    workspace,
    initialView,
    transitionAction,
    resume,
}: {
    workspace: AppContext;
    initialView: ReactNode;
    transitionAction: (input: WorkflowTransition) => Promise<unknown>;
    resume?: WorkflowResume;
}) {
    const [journey, setJourney] = useState<Journey>(() => initialJourney(initialView, resume));
    const { navigation, screenId, view, draft, initialSection } = journey;
    const state = navigation.review;
    const [registrationPanels, rememberPanels] = useState<Record<Panel, boolean>>();
    const checkpoint = useRef<{ id: string; version: number } | undefined>(
        resume ? { id: resume.workflowId, version: resume.version } : undefined,
    );
    const pending = useRef<WorkflowTransition | undefined>(undefined);
    const retryOperation = useRef<(() => Promise<unknown>) | undefined>(undefined);
    const [uncertain, setUncertain] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const saving = useRef(false);

    async function persist(
        action: WorkflowTransition['action'],
        target: ApplicationScreenId,
        data?: ApplicationInput,
    ) {
        if (saving.current) throw Error('Workflow transition already executing');
        saving.current = true;
        const current = (checkpoint.current ??= { id: crypto.randomUUID(), version: 0 });
        const request = { workflowId: current.id, version: current.version, action, data };
        const replay = pending.current !== undefined;
        try {
            if (pending.current && JSON.stringify(request) !== JSON.stringify(pending.current))
                throw Error('Resolve the pending workflow operation before changing it');
            const exact = (pending.current ??= structuredClone(request));
            if (current.version === 0) rememberWorkflowId(workspace, current.id);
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
                    if (current.version === 0) rememberWorkflowId(workspace);
                }
                throw Error('Workflow validation rejected');
            }
            if (
                !response ||
                typeof response !== 'object' ||
                !('view' in response) ||
                !response.view
            )
                throw Error('Missing server-composed view');
            const { view: destination, ...acknowledgement } = response;
            const result = workflowViewAcknowledgementSchema.parse(acknowledgement);
            if (
                result.workflowId !== current.id ||
                result.version !== current.version + 1 ||
                result.screenId !== target ||
                (action === 'SUBMIT' && !result.receiptId)
            )
                throw Error('Invalid workflow acknowledgement');
            checkpoint.current = { id: current.id, version: result.version };
            pending.current = undefined;
            retryOperation.current = undefined;
            setUncertain(false);
            return {
                screenId: result.screenId,
                view: destination as ReactNode,
                receiptId: result.receiptId,
            };
        } catch (error) {
            setUncertain(Boolean(pending.current));
            throw error;
        } finally {
            saving.current = false;
        }
    }

    async function submit() {
        if (state.step !== 'confirmation') throw Error('Confirmation required');
        if (!pending.current) retryOperation.current = submit;
        const result = await persist('SUBMIT', SCREEN_IDS.completion);
        if (!result.receiptId) throw Error('Committed receipt required');
        const receipt = { id: result.receiptId };
        setJourney((current) => ({
            screenId: result.screenId,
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
        if (event.type !== 'SUBMISSION_RESULT' && !pending.current) {
            const original = structuredClone(event);
            retryOperation.current = () => dispatch(original);
        }
        let destination = { screenId, view };
        switch (event.type) {
            case 'REGISTRATION_COMPLETED':
                destination = await persist('NEXT', SCREEN_IDS.confirmation, event.data);
                break;
            case 'BACK':
            case 'EDIT':
                destination = await persist('BACK', SCREEN_IDS.registration);
                break;
            case 'VIEW_RECEIPT_DETAILS':
                destination = await persist('VIEW_DETAILS', SCREEN_IDS.confirmation);
                break;
            case 'BACK_TO_COMPLETION':
                destination = await persist('BACK_TO_COMPLETION', SCREEN_IDS.completion);
                break;
            case 'SUBMISSION_RESULT':
                if (event.result.status === 'success') return;
                break;
        }
        const returning =
            (event.type === 'EDIT' || event.type === 'BACK') && state.step === 'confirmation';
        setJourney((current) => ({
            ...destination,
            navigation: applicationTransition(current.navigation, event),
            draft: returning ? state.snapshot : undefined,
            initialSection: returning && event.type === 'EDIT' ? event.sectionId : undefined,
        }));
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
                    The previous operation may have been saved. Retry the original operation or
                    reload this workflow to recover its last committed position.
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
    coverageRenderer,
    children,
}: {
    screenId: ApplicationScreenId;
    template: ResolvedTemplate;
    components: ComponentConfiguration;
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
            <ScreenTemplateProvider configuration={template}>
                <ApplicationVariantProvider value={variant}>{children}</ApplicationVariantProvider>
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
