"use client";
import { useRef, useState, type ComponentType } from 'react';
import { useForm, FormProvider, useFormContext, Controller, useWatch, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Box, Button, Checkbox, FormControlLabel, MenuItem, Stack, Typography } from '@mui/material';
import { AppButton, AppField } from '@company/design-system';
import { WorkflowFrame, WorkflowColumns, WorkflowSection, PolicyCard, SummaryRows, WorkflowActions, type SectionIcon } from '@company/screen-templates';
import { beginReview, canSubmit, finishReview, type ReviewState } from './workflow';
import { CustomerSection, AddressSection, InsuredPersonInformation, AgentInformation } from '@company/customer';
import { applicationSchema, createApplication, type ApplicationInput } from '@company/data-access';
import { scopeKey, type AppContext } from '@company/platform-context';
import { defineScreen, type ScreenProps } from '@company/screen-engine';

export interface ApplicationVariantOptions {
    readonly title: string;
    readonly submitLabel: string;
    readonly coverageTitle: string;
    readonly Coverage: ComponentType<{ options: readonly string[] }>;
    readonly Extra?: ComponentType;
    readonly coverageOptions: readonly string[];
    readonly coverageLabel: (value: string) => string;
    readonly employerRequired: boolean;
}
// Compile schema and freeze static options once per variant, outside render.
export function defineApplicationVariant(options: ApplicationVariantOptions) {
    const coverageOptions = Object.freeze([...options.coverageOptions]);
    const employerRequired = options.employerRequired;
    const schema = applicationSchema.superRefine((data, issue) => {
        if (!coverageOptions.includes(data.coverage))
            issue.addIssue({ code: 'custom', path: ['coverage'], message: 'Select valid coverage' });
        if (employerRequired && !data.employer?.trim())
            issue.addIssue({ code: 'custom', path: ['employer'], message: 'Employer is required' });
    });
    return Object.freeze({ ...options, coverageOptions, schema });
}
export type ApplicationVariant = ReturnType<typeof defineApplicationVariant>;
const defaults: Readonly<ApplicationInput> = Object.freeze({ name: '', email: '', address: '',
    insuredPersonName: '', agentCode: '', coverage: '', employer: '', payment: 'monthly' });
export function PaymentSection() {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name="payment" control={control} render={({ field }) =>
        <AppField select label="Payment frequency" {...field}><MenuItem value="monthly">Monthly</MenuItem><MenuItem value="annual">Annual</MenuItem></AppField>}/>;
}
// Stateless browser-side service, shared by all mounted screens.
export const applicationService = Object.freeze({ save: createApplication });
export function useInitialController(ctx: AppContext, variant: ApplicationVariant) {
    const methods = useForm<ApplicationInput>({ resolver: zodResolver(variant.schema), defaultValues: { ...defaults }, shouldUnregister: false, shouldFocusError: false });
    const cache = useQueryClient();
    const mutation = useMutation({ mutationFn: (input: ApplicationInput) => applicationService.save(ctx, input),
        retry: false, onSuccess: () => { void cache.invalidateQueries({ queryKey: ['customers', ...scopeKey(ctx)] }); } });
    return { methods, mutation };
}

type Panel = 'contractor' | 'insured' | 'agent' | 'payment';
const panelTitles: Record<Panel, { title: string; icon: SectionIcon }> = {
    contractor: { title: 'Contractor Information', icon: 'person' },
    insured: { title: 'Insured Person Information', icon: 'people' },
    agent: { title: 'Agent Information', icon: 'agent' },
    payment: { title: 'Payment Information', icon: 'payment' },
};
const panelIds = Object.keys(panelTitles) as Panel[];
const initialPanels = (): Record<Panel, boolean> => ({ contractor: true, insured: false, agent: false, payment: false });
const paymentLabel = (value: ApplicationInput['payment']) => value === 'annual' ? 'Annual' : 'Monthly';

/** Only this card subscribes to the coverage field; typing in other sections does not update it. */
function RegistrationPolicy({ control, variant }: { control: Control<ApplicationInput>; variant: ApplicationVariant }) {
    const coverage = useWatch({ control, name: 'coverage' });
    const { Coverage, Extra } = variant;
    return <PolicyCard title={variant.title} subtitle={variant.coverageTitle} valueLabel="Selected coverage" value={coverage ? variant.coverageLabel(coverage) : 'Not selected'}>
        <Stack spacing={2}><Coverage options={variant.coverageOptions}/>{Extra && <Extra/>}</Stack>
    </PolicyCard>;
}
function ConfirmationPolicy({ variant, data, onEdit, disabled }: { variant: ApplicationVariant; data: Readonly<ApplicationInput>; onEdit?: () => void; disabled?: boolean }) {
    return <PolicyCard title={variant.title} subtitle={variant.coverageTitle} valueLabel="Selected coverage" value={variant.coverageLabel(data.coverage)}>
        <SummaryRows rows={[["Payment frequency", paymentLabel(data.payment)], ...(variant.employerRequired ? [['Employer', data.employer ?? ''] as const] : [])]}/>
        {onEdit && <Button type="button" onClick={onEdit} disabled={disabled} sx={{ minHeight: 44, mt: 1 }}>Edit product information</Button>}
    </PolicyCard>;
}
function ReviewSections({ data, edit, pending }: { data: Readonly<ApplicationInput>; edit?: (panel: Panel) => void; pending: boolean }) {
    const rows: Record<Panel, readonly (readonly [string, string])[]> = {
        contractor: [['Full name', data.name], ['Email address', data.email], ['Address', data.address]],
        insured: [['Full name', data.insuredPersonName]],
        agent: [['Agent code', data.agentCode]],
        payment: [['Payment frequency', paymentLabel(data.payment)]],
    };
    return <>{panelIds.map(panel => <WorkflowSection key={panel} {...panelTitles[panel]} onEdit={edit ? () => edit(panel) : undefined} disabled={pending}><SummaryRows rows={rows[panel]}/></WorkflowSection>)}</>;
}
export function ApplicationScreen({ context, input: variant }: ScreenProps<ApplicationVariant>) {
    const { methods, mutation } = useInitialController(context.workspace, variant);
    const [state, setState] = useState<ReviewState<ApplicationInput>>({ step: 'registration' });
    const [panels, setPanels] = useState(initialPanels);
    const [invalid, setInvalid] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [showReceiptDetails, setShowReceiptDetails] = useState(false);
    // Synchronous guard handles rapid taps before React has rerendered disabled buttons.
    const submitting = useRef(false);
    const openPanel = (panel: Panel) => setPanels(old => ({ ...old, [panel]: !old[panel] }));
    const edit = (panel?: Panel) => {
        if (submitting.current) return;
        if (state.step === 'confirmation') methods.reset({ ...state.snapshot });
        mutation.reset(); setConfirmed(false); setInvalid(false);
        if (panel) setPanels(old => ({ ...old, [panel]: true }));
        setState({ step: 'registration' });
    };
    const review = methods.handleSubmit(data => {
        setInvalid(false); setConfirmed(false); setState(beginReview(data));
    }, () => {
        // Reveal invalid fields even when their accordion was closed.
        setPanels({ contractor: true, insured: true, agent: true, payment: true }); setInvalid(true);
    });
    async function submit() {
        if (!canSubmit(state, confirmed, submitting.current)) return;
        submitting.current = true;
        try {
            // Use the exact validated snapshot the agent reviewed, not live editable values.
            const receipt = await mutation.mutateAsync({ ...state.snapshot });
            setState(finishReview(state, receipt.id));
        } catch {
            submitting.current = false; // explicit retry only; no automatic mutation retries
        }
    }
    if (state.step === 'registration') return <WorkflowFrame step={1} title="Information Registration" subtitle="Enter the required information to apply for insurance.">
        <FormProvider {...methods}>
            <Box component="form" noValidate onSubmit={review}>
                <WorkflowColumns main={<>
                    <WorkflowSection {...panelTitles.contractor} open={panels.contractor} onToggle={() => openPanel('contractor')}>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0,1fr) minmax(0,1fr)' }, gap: 2, '& > :first-of-type': { gridColumn: '1 / -1' } }}><CustomerSection/><AddressSection/></Box>
                    </WorkflowSection>
                    <WorkflowSection {...panelTitles.insured} open={panels.insured} onToggle={() => openPanel('insured')}><InsuredPersonInformation/></WorkflowSection>
                    <WorkflowSection {...panelTitles.agent} open={panels.agent} onToggle={() => openPanel('agent')}><AgentInformation/></WorkflowSection>
                    <WorkflowSection {...panelTitles.payment} open={panels.payment} onToggle={() => openPanel('payment')}><PaymentSection/></WorkflowSection>
                </>} aside={<RegistrationPolicy control={methods.control} variant={variant}/>}/>
                {invalid && <Alert severity="error" sx={{ mt: 2 }}>Please complete or correct the required fields before continuing.</Alert>}
                <WorkflowActions>
                    <Button variant="outlined" type="button" onClick={() => { methods.reset({ ...defaults }); setInvalid(false); setPanels(initialPanels()); }}>Clear</Button>
                    <AppButton type="submit">Next: Confirmation →</AppButton>
                </WorkflowActions>
            </Box>
        </FormProvider>
    </WorkflowFrame>;
    if (state.step === 'completion' && !showReceiptDetails) return <WorkflowFrame step={3} title="Completion" subtitle={variant.title}>
        <Stack alignItems="center" spacing={3} sx={{ maxWidth: 660, mx: 'auto', textAlign: 'center', py: { xs: 4, sm: 6 } }}>
            <Box aria-hidden="true" sx={{ width: 72, height: 72, borderRadius: 4, display: 'grid', placeItems: 'center', bgcolor: '#eaf2ff', color: 'primary.main', fontSize: 42 }}>✓</Box>
            <Box><Typography component="h2" sx={{ fontSize: { xs: 30, sm: 42 }, fontWeight: 750, letterSpacing: '-.035em' }}>Application confirmed.</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Your application has been successfully submitted.</Typography></Box>
            <Box sx={{ width: '100%', textAlign: 'left' }}><PolicyCard title={variant.title} subtitle={variant.coverageTitle} valueLabel="Selected coverage" value={variant.coverageLabel(state.snapshot.coverage)}/></Box>
            <Typography color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>Application saved: {state.receiptId}</Typography>
            <AppButton onClick={() => setShowReceiptDetails(true)} sx={{ minHeight: 48, px: 4, borderRadius: 3 }}>View application details →</AppButton>
        </Stack>
    </WorkflowFrame>;
    const complete = state.step === 'completion';
    const pending = mutation.isPending;
    return <WorkflowFrame step={complete ? 3 : 2} title={complete ? 'Application Details' : 'Confirm Your Information'} subtitle={complete ? 'Submitted information for this session.' : 'Please review the details below before submitting your application.'}>
        <WorkflowColumns main={<ReviewSections data={state.snapshot} edit={complete ? undefined : edit} pending={pending}/>} aside={<ConfirmationPolicy variant={variant} data={state.snapshot} onEdit={complete ? undefined : () => edit()} disabled={pending}/>}/>
        {complete ? <WorkflowActions><Button variant="outlined" onClick={() => setShowReceiptDetails(false)}>Back to completion</Button></WorkflowActions> : <>
            {mutation.isError && <Alert severity="error" sx={{ mt: 2 }}>Submission could not be confirmed. Check whether the application was saved before attempting to submit again.</Alert>}
            <WorkflowActions>
                <Box sx={{ flex: '1 1 300px', minWidth: 0, bgcolor: '#fff', borderRadius: 3, px: 1.5 }}><FormControlLabel control={<Checkbox checked={confirmed} disabled={pending} onChange={event => setConfirmed(event.target.checked)}/>} label="I confirm that the information provided is accurate."/></Box>
                <Button type="button" variant="outlined" disabled={pending} onClick={() => edit()}>Back</Button>
                <AppButton type="button" disabled={!confirmed || pending} onClick={() => void submit()}>{pending ? 'Submitting…' : variant.submitLabel}</AppButton>
            </WorkflowActions>
        </>}
    </WorkflowFrame>;
}
export const initialScreenDefinition = defineScreen({ id: 'initial', Component: ApplicationScreen });
