"use client";
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createApplication, type ApplicationInput } from '@company/data-access';
import { scopeKey, resolvePresentation, resolveScreenTemplate, type AppContext } from '@company/platform-context';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import { ScreenRuntime } from '@company/screen-engine';
import { beginReview, canSubmit, finishReview, type ReviewState } from './workflow';
import { initialPanels, type Panel } from './sections';
import { applicationDefaults, type ApplicationVariant } from './model';
import { SCREEN_IDS } from '../../catalogue';
import { registrationDefinition } from '../../A101-information-registration/screen';
import { confirmationDefinition } from '../../A102-confirmation/screen';
import { completionDefinition } from '../../A103-completion/screen';
export { defineApplicationVariant, PaymentSection, type ApplicationVariant } from './model';
// Stateless browser-side service, shared by all mounted screens.
export const applicationService = Object.freeze({ save: createApplication });
export function useInitialController(ctx: AppContext, variant: ApplicationVariant) {
    const methods = useForm<ApplicationInput>({ resolver: zodResolver(variant.schema), defaultValues: applicationDefaults(variant), shouldUnregister: false, shouldFocusError: false });
    const cache = useQueryClient();
    const mutation = useMutation({ mutationFn: (input: ApplicationInput) => applicationService.save(ctx, input),
        retry: false, onSuccess: () => { void cache.invalidateQueries({ queryKey: ['customers', ...scopeKey(ctx)] }); } });
    return { methods, mutation };
}

export function ApplicationWorkflow({ workspace, variant }: { workspace: AppContext; variant: ApplicationVariant }) {
    const { methods, mutation } = useInitialController(workspace, variant);
    const [state, setState] = useState<ReviewState<ApplicationInput>>({ step: 'registration' });
    const [panels, setPanels] = useState(()=>initialPanels(variant));
    const [invalid, setInvalid] = useState(false);
    const [initialSection,setInitialSection]=useState<string|undefined>(undefined);
    const [confirmed, setConfirmed] = useState(false);
    const [showReceiptDetails, setShowReceiptDetails] = useState(false);
    // Synchronous guard handles rapid taps before React has rerendered disabled buttons.
    const submitting = useRef(false);
    const openPanel = (panel: Panel) => setPanels(old => ({ ...old, [panel]: !old[panel] }));
    const edit = (panel?: Panel|'product'|'coverage') => {
        if (submitting.current) return;
        if (state.step === 'confirmation') methods.reset(structuredClone(state.snapshot));
        mutation.reset(); setConfirmed(false); setInvalid(false);
        setInitialSection(panel==='coverage'?'coverage':panel==='product'?(variant.ProductFields?'section.productFields':'coverage'):panel?'section.'+panel:undefined);
        if (panel&&panel!=='product'&&panel!=='coverage') setPanels(old => ({ ...old, [panel]: true }));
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
    const configuration=resolvePresentation(workspace.tenantId,workspace.productId);
    if (state.step === 'registration') return <ComponentConfigurationProvider screenId={registrationDefinition.id} configuration={configuration}><ScreenTemplateProvider configuration={resolveScreenTemplate(workspace.tenantId,workspace.productId,SCREEN_IDS.registration)}><ScreenRuntime key={registrationDefinition.id} definition={registrationDefinition} workspace={workspace} input={{methods,variant,panels,invalid,initialSection,review,openPanel,setInvalid,setPanels}}/></ScreenTemplateProvider></ComponentConfigurationProvider>;
    if (state.step === 'completion' && !showReceiptDetails) return <ComponentConfigurationProvider screenId={completionDefinition.id} configuration={configuration}><ScreenTemplateProvider configuration={resolveScreenTemplate(workspace.tenantId,workspace.productId,SCREEN_IDS.completion)}><ScreenRuntime key={completionDefinition.id} definition={completionDefinition} workspace={workspace} input={{variant,state,setShowReceiptDetails}}/></ScreenTemplateProvider></ComponentConfigurationProvider>;
    return <ComponentConfigurationProvider screenId={confirmationDefinition.id} configuration={configuration}><ScreenTemplateProvider configuration={resolveScreenTemplate(workspace.tenantId,workspace.productId,SCREEN_IDS.confirmation)}><ScreenRuntime key={confirmationDefinition.id} definition={confirmationDefinition} workspace={workspace} input={{variant,state,pending:mutation.isPending,mutationError:mutation.isError,confirmed,edit,setConfirmed,submit,setShowReceiptDetails}}/></ScreenTemplateProvider></ComponentConfigurationProvider>;
}
