'use client';
import { createContext, useContext, type ComponentType } from 'react';
import { SCREEN_IDS } from '#workspace/screen-identities';
import type { AppContext } from '@workspace/scope';
import type { ApplicationEntryConfiguration } from '@workspace/configuration-types';
import type { ApplicationScreenId } from '#workspace/screen-identities';
import { useFormContext, Controller, type UseFormReturn } from 'react-hook-form';
import { MenuItem } from '@mui/material';
import { AppField } from '@company/design-system';
import {
    configuredDefaults,
    configuredFieldIssues,
    type ComponentConfiguration,
    type FieldIssue,
} from '@framework/configuration';
import { applicationSchema, type ApplicationInput } from '@company/data-access';
import type { ApplicationEvent, ApplicationNavigation, ReviewState } from './workflow';
import type { TemplateSection } from '@company/screen-templates';

export type RegistrationInput = {
    methods: UseFormReturn<ApplicationInput>;
    variant: ApplicationVariant;
    panels: Record<ApplicationPanel, boolean>;
    invalid: boolean;
    initialSection?: string;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
    openPanel: (panel: ApplicationPanel) => void;
    setInvalid: (value: boolean) => void;
    setPanels: (value: Record<ApplicationPanel, boolean>) => void;
};
export type ConfirmationInput = {
    variant: ApplicationVariant;
    state: Exclude<ReviewState<ApplicationInput>, { step: 'registration' }>;
    submissionUnconfirmed?: boolean;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
    submit: () => Promise<{ id: string }>;
    serverPayment?: ApplicationInput['payment'];
};
export type CompletionInput = {
    variant: ApplicationVariant;
    state: Extract<ReviewState<ApplicationInput>, { step: 'completion' }>;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
};
export type WorkflowScreenInput =
    | { screenId: 'A101'; workspace: AppContext; input: RegistrationInput }
    | { screenId: 'A102'; workspace: AppContext; input: ConfirmationInput }
    | { screenId: 'A103'; workspace: AppContext; input: CompletionInput };
const WorkflowScreenContext = createContext<WorkflowScreenInput | null>(null);
export const WorkflowScreenProvider = WorkflowScreenContext.Provider;
export function useWorkflowScreen() {
    const input = useContext(WorkflowScreenContext);
    if (!input) throw Error('Workflow screen provider required');
    return input;
}
export type ProductPresentation = Pick<
    ApplicationEntryConfiguration['policy'],
    'title' | 'coverageOptions' | 'employerRequired' | 'submitLabel'
>;
export type ServerSections = readonly TemplateSection[];

export type CoverageComponent = ComponentType<{ options: readonly string[] }>;
export type RegistrationRenderer = Readonly<{
    label: string;
    labelConfigId?: string;
    Component: ComponentType;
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
export function PaymentSection() {
    const { control } = useFormContext<ApplicationInput>();
    return (
        <Controller
            name="payment"
            control={control}
            render={({ field }) => (
                <AppField select label="Payment frequency" {...field}>
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="annual">Annual</MenuItem>
                </AppField>
            )}
        />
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

/** Mounted journey state shared with the active screen, not server configuration. */
export type ApplicationSession = {
    workspace: AppContext;
    navigation: ApplicationNavigation<ApplicationInput>;
    screenId: ApplicationScreenId;
    draft?: Readonly<ApplicationInput>;
    initialSection?: string;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
    submit: () => Promise<{ id: string }>;
    registrationPanels?: Record<ApplicationPanel, boolean>;
    rememberPanels: (panels: Record<ApplicationPanel, boolean>) => void;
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
