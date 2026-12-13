'use client';
// Input: Workspace context, product variant and per-screen templates.
// Flow: Initialize shared form and navigation; coordinate events and select the active screen.
// Output: A101, A102 or A103 ScreenRuntime under the matching configuration providers.

import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@workspace/scope';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import { ScreenRuntime, lazyScreen, preloadWhenIdle } from '@company/screen-engine';
import { startApplication, applicationTransition, type ApplicationEvent } from './workflow';
import { initialPanels, type Panel } from './sections';
import { applicationDefaults, type ApplicationVariant } from './model';
import { registrationDefinition } from '../../A101-information-registration/screen';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { LoadingState } from '@framework/screen-templates';
const confirmation = lazyScreen(SCREEN_IDS.confirmation, () =>
    import('../../A102-confirmation/screen').then((m) => m.confirmationDefinition),
);
const completion = lazyScreen(SCREEN_IDS.completion, () =>
    import('../../A103-completion/screen').then((m) => m.completionDefinition),
);
const confirmationDefinition = confirmation.definition,
    completionDefinition = completion.definition;
export {
    defineApplicationVariant,
    StandardCoverage,
    type ApplicationVariant,
    type CoverageComponent,
    type ProductDesign,
    type PanelExtensions,
    type PanelExtension,
    type ProductValidation,
} from './model';
export function ApplicationWorkflow({
    workspace,
    variant,
    templates,
}: {
    workspace: AppContext;
    variant: ApplicationVariant;
    templates: ApplicationConfiguration['templates'];
}) {
    // 1. Keep one form instance alive across all steps.
    const methods = useForm<ApplicationInput>({
        resolver: zodResolver(variant.schema),
        defaultValues: applicationDefaults(variant),
        shouldUnregister: false,
        shouldFocusError: false,
    });
    // 2. Initialize workflow and local panel state.
    const [navigation, setNavigation] = useState(() => startApplication<ApplicationInput>());
    const state = navigation.review;
    const [panels, setPanels] = useState(() => initialPanels(variant));
    const [invalid, setInvalid] = useState(false);
    const [initialSection, setInitialSection] = useState<string | undefined>(undefined);
    // 3. Preload only the likely next screen when idle.
    useEffect(() => {
        if (state.step === 'registration') return preloadWhenIdle(confirmation.preload);
        if (state.step === 'confirmation') return preloadWhenIdle(completion.preload);
    }, [state.step]);
    const openPanel = (panel: Panel) => setPanels((old) => ({ ...old, [panel]: !old[panel] }));
    // 4. Handle edit/back side effects before applying the pure transition.
    function dispatch(event: ApplicationEvent<ApplicationInput>) {
        // Navigation side effects are owned here; the transition itself is pure.
        if ((event.type === 'EDIT' || event.type === 'BACK') && state.step === 'confirmation') {
            const sectionId = event.type === 'EDIT' ? event.sectionId : undefined;
            methods.reset(structuredClone(state.snapshot));
            setInvalid(false);
            setInitialSection(sectionId);
            setPanels((old) => {
                const panel = (Object.keys(old) as Panel[]).find(
                    (key) => 'section.' + key === sectionId,
                );
                return panel ? { ...old, [panel]: true } : old;
            });
        }
        setNavigation((current) => applicationTransition(current, event));
    }
    // 5. Render the screen selected by the current workflow state.
    const configuration = variant.configuration ?? {};
    if (state.step === 'registration')
        return (
            <ComponentConfigurationProvider
                screenId={registrationDefinition.id}
                configuration={configuration}
            >
                <ScreenTemplateProvider configuration={templates[SCREEN_IDS.registration]}>
                    <ScreenRuntime
                        key={registrationDefinition.id}
                        definition={registrationDefinition}
                        workspace={workspace}
                        input={{
                            methods,
                            variant,
                            panels,
                            invalid,
                            initialSection,
                            dispatch,
                            openPanel,
                            setInvalid,
                            setPanels,
                        }}
                    />
                </ScreenTemplateProvider>
            </ComponentConfigurationProvider>
        );
    if (state.step === 'completion' && !navigation.showReceiptDetails)
        return (
            <ComponentConfigurationProvider
                screenId={completionDefinition.id}
                configuration={configuration}
            >
                <ScreenTemplateProvider configuration={templates[SCREEN_IDS.completion]}>
                    <Suspense fallback={<LoadingState />}>
                        <ScreenRuntime
                            key={completionDefinition.id}
                            definition={completionDefinition}
                            workspace={workspace}
                            input={{ variant, state, dispatch }}
                        />
                    </Suspense>
                </ScreenTemplateProvider>
            </ComponentConfigurationProvider>
        );
    return (
        <ComponentConfigurationProvider
            screenId={confirmationDefinition.id}
            configuration={configuration}
        >
            <ScreenTemplateProvider configuration={templates[SCREEN_IDS.confirmation]}>
                <Suspense fallback={<LoadingState />}>
                    <ScreenRuntime
                        key={confirmationDefinition.id}
                        definition={confirmationDefinition}
                        workspace={workspace}
                        input={{
                            variant,
                            state,
                            dispatch,
                            submissionUnconfirmed: navigation.submissionUnconfirmed,
                        }}
                    />
                </Suspense>
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
