'use client';
import {
    createContext,
    useContext,
    type ComponentType,
    type Dispatch,
    type SetStateAction,
} from 'react';
import { z } from 'zod';
import { SCREEN_IDS, type ApplicationScreenId } from '#app/screens/catalogue/identities.ts';
import type { AppContext } from '#app/configuration/scope.ts';
import type { ProcessEntryConfiguration } from '#app/configuration/snapshot.ts';
import {
    useFormContext,
    Controller,
    useWatch,
    type Control,
    type DeepPartial,
    type UseFormReturn,
} from 'react-hook-form';
import { MenuItem } from '@mui/material';
import { AppField, useComponentPresentation } from '#framework/design-system/index.tsx';
import { ProgressIndicator } from '#framework/layout-primitives/index.tsx';
import {
    SharedComponents,
    useScreenTemplate,
    useSharedComponentConfiguration,
    type SharedComponentRenderer,
} from '#app/templates/index.tsx';
import { tenantPath } from '#app/configuration/scope.ts';
import type { ApplicationProcess } from '#app/processes/application/definition/process.ts';
/** What opening the application process resolves: the shared entry with its own types. */
export type ApplicationEntryConfiguration = ProcessEntryConfiguration<
    ApplicationProcess,
    ApplicationScreenId
>;
import { applicationProgress } from './workflow';
import {
    configuredDefaults,
    configuredFieldIssues,
    type ComponentConfiguration,
    type DeclarativePresentationSpec,
    type ConfiguredComponent,
    type ComponentEventBinding,
    type FieldIssue,
} from '#framework/configuration/index.ts';
import { applicationSchema, type ApplicationInput } from '#app/data-access/index.ts';
import type { ApplicationEvent, ApplicationNavigation, ReviewState } from './workflow';
import type { TemplateSection } from '#app/templates/index.tsx';

export type RegistrationInput = {
    methods: UseFormReturn<ApplicationInput>;
    variant: ApplicationVariant;
    panels: Record<ApplicationPanel, boolean>;
    showValidationErrors: boolean;
    initialSection?: string;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
    togglePanel: (panel: ApplicationPanel) => void;
    setShowValidationErrors: (value: boolean) => void;
    setPanels: (value: Record<ApplicationPanel, boolean>) => void;
};
export type ConfirmationInput = {
    variant: ApplicationVariant;
    state: Exclude<ReviewState<ApplicationInput>, { step: 'registration' }>;
    submissionUnconfirmed?: boolean;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
    submit: (screenId?: ApplicationScreenId) => Promise<{ id: string }>;
    processDefinition: ApplicationProcess;
};
export type CompletionInput = {
    variant: ApplicationVariant;
    state: Extract<ReviewState<ApplicationInput>, { step: 'completion' }>;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
};
export type ProductPresentation = Pick<
    ApplicationEntryConfiguration['policy'],
    'title' | 'coverageOptions' | 'employerRequired' | 'submitLabel'
>;
export type RenderedSections = readonly TemplateSection[];

export type CoverageComponent = ComponentType<{ options: readonly string[] }>;
export type RegistrationRenderer = Readonly<{
    Component: ComponentType<{
        workspace: AppContext;
        presentation?: DeclarativePresentationSpec;
        nodes?: readonly ConfiguredComponent[];
        events?: readonly ComponentEventBinding[];
    }>;
}>;
export type ReviewRows = (
    data: Readonly<ApplicationInput>,
) => readonly (readonly [string, string, string?])[];
export type ProductDesign = Readonly<{
    input: RegistrationRenderer;
    review: Readonly<{ label: string; rows: ReviewRows }>;
}>;
export type ApplicationPanel = 'contractor' | 'insured' | 'agent' | 'payment';
/** Add only the genuinely different fields to a common panel, with a matching review projection. */
export type PanelExtension = Readonly<{ Fields: ComponentType; reviewRows: ReviewRows }>;
export type PanelExtensions = Readonly<Partial<Record<ApplicationPanel, PanelExtension>>>;
export type ProductValidation = (data: Readonly<ApplicationInput>) => readonly FieldIssue[];
export interface ApplicationVariantOptions {
    readonly title: string;
    readonly submitLabel: string;
    readonly coverageTitle: string;
    readonly Coverage: ComponentType<{ options: readonly string[] }>;
    readonly Extra?: ComponentType;
    readonly coverageOptions: readonly string[];
    readonly coverageLabel: (value: string) => string;
    readonly employerRequired: boolean;
    readonly productDefaults?: Partial<ApplicationInput>;
    readonly design?: ProductDesign;
    readonly panelExtensions?: PanelExtensions;
    readonly validateProduct?: ProductValidation;
    readonly configuration?: ComponentConfiguration;
}
// Compile schema and freeze static options once per variant, outside render.
export function defineApplicationVariant(options: ApplicationVariantOptions) {
    const coverageOptions = Object.freeze([...options.coverageOptions]);
    const employerRequired = options.employerRequired;
    const schema = applicationSchema.superRefine((data, issue) => {
        for (const problem of options.validateProduct?.(data) ?? [])
            issue.addIssue({ code: 'custom', ...problem });
        for (const problem of configuredFieldIssues(
            data,
            options.configuration ?? {},
            SCREEN_IDS.registration,
        ))
            issue.addIssue({ code: 'custom', ...problem });
        if (!coverageOptions.includes(data.coverage))
            issue.addIssue({
                code: 'custom',
                path: ['coverage'],
                message: 'Select valid coverage',
            });
        if (employerRequired && !data.employer?.trim())
            issue.addIssue({ code: 'custom', path: ['employer'], message: 'Employer is required' });
    });
    return Object.freeze({ ...options, coverageOptions, schema });
}
export type ApplicationVariant = ReturnType<typeof defineApplicationVariant>;
export const defaults: Readonly<ApplicationInput> = Object.freeze({
    name: '',
    email: '',
    address: '',
    insuredPersonName: '',
    agentCode: '',
    coverage: '',
    employer: '',
    payment: 'monthly',
});
export function applicationDefaults(variant: ApplicationVariant): ApplicationInput {
    return configuredDefaults(
        { ...defaults, ...structuredClone(variant.productDefaults ?? {}) },
        variant.configuration ?? {},
        SCREEN_IDS.registration,
    );
}
/** Default coverage for products with only different options and labels. */
export function StandardCoverage({
    options,
    label,
}: {
    options: readonly string[];
    label: (value: string) => string;
}) {
    const { control } = useFormContext<ApplicationInput>();
    return (
        <Controller
            name="coverage"
            control={control}
            render={({ field, fieldState }) => (
                <AppField
                    required
                    select
                    label="Coverage"
                    {...field}
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                >
                    {options.map((value) => (
                        <MenuItem key={value} value={value}>
                            {label(value)}
                        </MenuItem>
                    ))}
                </AppField>
            )}
        />
    );
}

/** Provisional UI calculation result contract; not a production insurer API contract. */
export const premiumCalculationSchema = z.object({
    insuredAmount: z.number().positive(),
    premiumAmount: z.number().positive(),
    currency: z.enum(['JPY', 'USD', 'AUD']),
    exchangeRate: z.number().positive().nullable(),
    crossRate: z.number().positive().nullable(),
    accumulationRate: z.number().nonnegative().nullable(),
});
export type PremiumCalculation = Readonly<z.infer<typeof premiumCalculationSchema>>;
export type PremiumCalculationService = (
    input: Readonly<ApplicationInput>,
    signal: AbortSignal,
) => Promise<unknown>;
export type PremiumCalculationState = Readonly<
    | { status: 'loading'; inputKey: string }
    | { status: 'ready'; inputKey: string; result: PremiumCalculation }
    | { status: 'error'; inputKey?: string }
>;

/** Compare canonical validated values, including every potentially quote-dependent input. */
export function premiumCalculationKey(input: unknown): string | undefined {
    const parsed = applicationSchema.safeParse(input);
    return parsed.success ? JSON.stringify(parsed.data) : undefined;
}

/** Mounted process state shared with the active screen, not server configuration. */
export type ApplicationSession = {
    workspace: AppContext;
    /** The scope's resolved process steps. */
    processDefinition: ApplicationProcess;
    navigation: ApplicationNavigation<ApplicationInput>;
    screenId: ApplicationScreenId;
    draft?: Readonly<ApplicationInput>;
    initialSection?: string;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
    submit: (screenId?: ApplicationScreenId) => Promise<{ id: string }>;
    registrationPanels?: Record<ApplicationPanel, boolean>;
    rememberPanels: (panels: Record<ApplicationPanel, boolean>) => void;
    calculatePremium?: PremiumCalculationService;
    premiumCalculation?: PremiumCalculationState;
    setPremiumCalculation: Dispatch<SetStateAction<PremiumCalculationState | undefined>>;
};
const SessionContext = createContext<ApplicationSession | null>(null);
export const WorkflowSessionProvider = SessionContext.Provider;
export function useWorkflowSession(screenId: ApplicationScreenId) {
    const session = useContext(SessionContext);
    if (!session || session.screenId !== screenId) throw Error('Committed screen mismatch');
    return session;
}

const VariantContext = createContext<ApplicationVariant | null>(null);
export const ApplicationVariantProvider = VariantContext.Provider;
export function useApplicationVariant() {
    const variant = useContext(VariantContext);
    if (!variant) throw Error('Product UI bindings required');
    return variant;
}

/** Explicit current-screen facts; no arbitrary component instance access or separate data store. */
export type ApplicationSharedFacts = Readonly<{
    model: Readonly<DeepPartial<ApplicationInput>> | undefined;
    committedModel: Readonly<ApplicationInput> | undefined;
    componentData: Readonly<{ confirmationAccepted?: boolean }>;
    backend: Readonly<{ calculationStatus: string; calculation?: PremiumCalculation }>;
    workflow: Readonly<{
        step: ReviewState<ApplicationInput>['step'];
        screenId: ApplicationScreenId;
        stages: ReturnType<typeof applicationProgress>;
        showReceiptDetails: boolean;
    }>;
}>;
function Progress({
    configId,
    facts,
    compact = false,
}: {
    configId: string;
    facts: ApplicationSharedFacts;
    compact?: boolean;
}) {
    const config = useComponentPresentation(configId);
    const template = useScreenTemplate();
    if (!template.showProgress) return null;
    return (
        <ProgressIndicator
            stages={facts.workflow.stages}
            label={config?.label ?? 'Application progress'}
            compact={compact}
        />
    );
}
const sharedRenderers: Readonly<Record<string, SharedComponentRenderer<ApplicationSharedFacts>>> =
    Object.freeze({
        'workflow.progress': Progress,
        'workflow.progress.compact': (props) => <Progress {...props} compact />,
    });
export function ApplicationSharedRegion({
    screenId,
    model,
    componentData = {},
}: {
    screenId: ApplicationScreenId;
    model?: DeepPartial<ApplicationInput>;
    componentData?: ApplicationSharedFacts['componentData'];
}) {
    const session = useWorkflowSession(screenId);
    const { components, presentation } = useSharedComponentConfiguration();
    const committedModel =
        session.navigation.review.step === 'registration'
            ? session.draft
            : session.navigation.review.snapshot;
    const calculation = session.premiumCalculation;
    const validCalculation =
        calculation?.inputKey &&
        calculation.inputKey === premiumCalculationKey(model ?? committedModel)
            ? calculation
            : undefined;
    const facts: ApplicationSharedFacts = {
        model: model ?? committedModel,
        committedModel,
        componentData,
        backend: {
            calculationStatus: validCalculation?.status ?? 'idle',
            ...(validCalculation?.status === 'ready'
                ? { calculation: validCalculation.result }
                : {}),
        },
        workflow: {
            step: session.navigation.review.step,
            screenId,
            stages: applicationProgress(session.navigation, session.processDefinition),
            showReceiptDetails: session.navigation.showReceiptDetails,
        },
    };
    return (
        <SharedComponents
            components={components}
            renderers={sharedRenderers}
            facts={facts}
            scope={session.workspace}
            ancestry={tenantPath(session.workspace.tenantId)}
            presentation={presentation}
        />
    );
}
/** Subscribe only the shared region, not the whole registration screen, to changing form facts. */
function LiveRegistrationSharedRegion({ control }: { control: Control<ApplicationInput> }) {
    const model = useWatch({ control });
    return <ApplicationSharedRegion screenId={SCREEN_IDS.registration} model={model} />;
}
export function RegistrationSharedRegion({ control }: { control: Control<ApplicationInput> }) {
    const { components, presentation } = useSharedComponentConfiguration();
    if (!components.length) return null;
    // Static progress consumes only committed workflow facts. Other renderers and any
    // authored shared presentation rules can observe the live model in an isolated region.
    const requiresModel =
        presentation?.rules.length ||
        components.some(
            ({ renderer }) =>
                renderer !== 'workflow.progress' && renderer !== 'workflow.progress.compact',
        );
    return requiresModel ? (
        <LiveRegistrationSharedRegion control={control} />
    ) : (
        <ApplicationSharedRegion screenId={SCREEN_IDS.registration} />
    );
}
