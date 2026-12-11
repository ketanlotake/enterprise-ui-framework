"use client";
import { Suspense, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createApplication, type ApplicationInput } from '@company/data-access';
import { scopeKey, type AppContext } from '@workspace/scope';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import { ScreenRuntime, lazyScreen, preloadWhenIdle } from '@company/screen-engine';
import { beginReview, canSubmit, finishReview, type ReviewState } from './workflow';
import { initialPanels, type Panel } from './sections';
import { applicationDefaults, type ApplicationVariant } from './model';
import { registrationDefinition } from '../../A101-information-registration/screen';
import { SCREEN_IDS } from '../../catalogue';
import { LoadingState } from '@framework/screen-templates';
const confirmation=lazyScreen(SCREEN_IDS.confirmation,()=>import('../../A102-confirmation/screen').then(m=>m.confirmationDefinition));
const completion=lazyScreen(SCREEN_IDS.completion,()=>import('../../A103-completion/screen').then(m=>m.completionDefinition));
const confirmationDefinition=confirmation.definition,completionDefinition=completion.definition;
export { defineApplicationVariant, StandardCoverage, type ApplicationVariant, type CoverageComponent, type ProductDesign, type PanelExtensions, type PanelExtension, type ProductValidation } from './model';
// Stateless browser-side service, shared by all mounted screens.
const applicationService = Object.freeze({ save: createApplication });
function useInitialController(ctx: AppContext, variant: ApplicationVariant) {
    const methods = useForm<ApplicationInput>({ resolver: zodResolver(variant.schema), defaultValues: applicationDefaults(variant), shouldUnregister: false, shouldFocusError: false });
    const cache = useQueryClient();
    const mutation = useMutation({ mutationFn: (input: ApplicationInput) => applicationService.save(ctx, input),
        retry: false, onSuccess: () => { void cache.invalidateQueries({ queryKey: ['customers', ...scopeKey(ctx)] }); } });
    return { methods, mutation };
}

export function ApplicationWorkflow({ workspace, variant, templates }: { workspace: AppContext; variant: ApplicationVariant;templates:ApplicationConfiguration['templates'] }) {
    const { methods, mutation } = useInitialController(workspace, variant);
    const [state, setState] = useState<ReviewState<ApplicationInput>>({ step: 'registration' });
    const [panels, setPanels] = useState(()=>initialPanels(variant));
    const [invalid, setInvalid] = useState(false);
    const [initialSection,setInitialSection]=useState<string|undefined>(undefined);
    const [confirmed, setConfirmed] = useState(false);
    const [showReceiptDetails, setShowReceiptDetails] = useState(false);
    // Synchronous guard handles rapid taps before React has rerendered disabled buttons.
    const submitting = useRef(false);
    useEffect(()=>{
        if(state.step==='registration')return preloadWhenIdle(confirmation.preload);
        if(state.step==='confirmation')return preloadWhenIdle(completion.preload);
    },[state.step]);
    const openPanel = (panel: Panel) => setPanels(old => ({ ...old, [panel]: !old[panel] }));
    const edit = (sectionId?:string) => {
        if (submitting.current) return;
        if (state.step === 'confirmation') methods.reset(structuredClone(state.snapshot));
        mutation.reset(); setConfirmed(false); setInvalid(false);
        setInitialSection(sectionId);
        setPanels(old=>{
            const panel=(Object.keys(old) as Panel[]).find(key=>'section.'+key===sectionId);
            return panel?{...old,[panel]:true}:old;
        });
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
    const configuration=variant.configuration??{};
    if (state.step === 'registration') return <ComponentConfigurationProvider screenId={registrationDefinition.id} configuration={configuration}><ScreenTemplateProvider configuration={templates[SCREEN_IDS.registration]}><ScreenRuntime key={registrationDefinition.id} definition={registrationDefinition} workspace={workspace} input={{methods,variant,panels,invalid,initialSection,review,openPanel,setInvalid,setPanels}}/></ScreenTemplateProvider></ComponentConfigurationProvider>;
    if (state.step === 'completion' && !showReceiptDetails) return <ComponentConfigurationProvider screenId={completionDefinition.id} configuration={configuration}><ScreenTemplateProvider configuration={templates[SCREEN_IDS.completion]}><Suspense fallback={<LoadingState/>}><ScreenRuntime key={completionDefinition.id} definition={completionDefinition} workspace={workspace} input={{variant,state,setShowReceiptDetails}}/></Suspense></ScreenTemplateProvider></ComponentConfigurationProvider>;
    return <ComponentConfigurationProvider screenId={confirmationDefinition.id} configuration={configuration}><ScreenTemplateProvider configuration={templates[SCREEN_IDS.confirmation]}><Suspense fallback={<LoadingState/>}><ScreenRuntime key={confirmationDefinition.id} definition={confirmationDefinition} workspace={workspace} input={{variant,state,pending:mutation.isPending,mutationError:mutation.isError,confirmed,edit,setConfirmed,submit,setShowReceiptDetails}}/></Suspense></ScreenTemplateProvider></ComponentConfigurationProvider>;
}
