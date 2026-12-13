'use client';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@workspace/scope';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { ComponentConfigurationProvider } from '@framework/design-system';
import { ScreenRuntime, lazyScreen, preloadWhenIdle } from '@company/screen-engine';
import {
    startApplication,
    applicationTransition,
    type ApplicationEvent,
} from '@workspace/application-workflow';
import { initialPanels, type Panel } from '@workspace/application-sections';
import { applicationDefaults, type ApplicationVariant } from '@workspace/application-model';
import { registrationDefinition } from '@workspace/screen-registration';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { LoadingState } from '@framework/screen-templates';
import { restoreRegistration } from './workflow-actions';
const confirmation = lazyScreen(SCREEN_IDS.confirmation, () =>
    import('@workspace/screen-confirmation').then((m) => m.confirmationDefinition),
);
const completion = lazyScreen(SCREEN_IDS.completion, () =>
    import('@workspace/screen-completion').then((m) => m.completionDefinition),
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
} from '@workspace/application-model';
export function ApplicationWorkflow({
    workspace,
    variant,
    templates,
}: {
    workspace: AppContext;
    variant: ApplicationVariant;
    templates: ApplicationConfiguration['templates'];
}) {
    const methods = useForm<ApplicationInput>({
        resolver: zodResolver(variant.schema),
        defaultValues: applicationDefaults(variant),
        shouldUnregister: false,
        shouldFocusError: false,
    });
    const [navigation, setNavigation] = useState(() => startApplication<ApplicationInput>());
    const state = navigation.review;
    const [panels, setPanels] = useState(() => initialPanels(variant));
    const [invalid, setInvalid] = useState(false);
    const [initialSection, setInitialSection] = useState<string | undefined>(undefined);
    useEffect(() => {
        if (state.step === 'registration') return preloadWhenIdle(confirmation.preload);
        if (state.step === 'confirmation') return preloadWhenIdle(completion.preload);
    }, [state.step]);
    const openPanel = (panel: Panel) => setPanels((old) => ({ ...old, [panel]: !old[panel] }));
    function dispatch(event: ApplicationEvent<ApplicationInput>) {
        // Navigation side effects are owned here; the transition itself is pure.
        if ((event.type === 'EDIT' || event.type === 'BACK') && state.step === 'confirmation') {
            const sectionId = event.type === 'EDIT' ? event.sectionId : undefined;
            restoreRegistration({
                snapshot: state.snapshot,
                sectionId,
                methods,
                setInvalid,
                setInitialSection,
                setPanels,
            });
        }
        setNavigation((current) => applicationTransition(current, event));
    }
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
