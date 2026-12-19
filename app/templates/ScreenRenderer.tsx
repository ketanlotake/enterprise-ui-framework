'use client';
import { useMemo, type ReactNode } from 'react';
import { ComponentConfigurationProvider } from '#framework/design-system/index.tsx';
import {
    screenPresentation,
    type BrowserScreenConfiguration,
} from '#app/configuration/snapshot.ts';
import { ScreenTemplateProvider } from './context';

export type ScreenRendererProps = {
    configuration: BrowserScreenConfiguration;
    /** Workflow sections have already been ordered by their owning composition. */
    orderedSections?: boolean;
    children: ReactNode;
};

/** Bind one derived presentation index to the active mounted screen. */
export function ScreenRenderer({ configuration, orderedSections, children }: ScreenRendererProps) {
    const presentation = useMemo(() => screenPresentation(configuration), [configuration]);
    return (
        <ComponentConfigurationProvider
            screenId={configuration.screenId}
            configuration={presentation}
        >
            <ScreenTemplateProvider
                configuration={
                    orderedSections
                        ? { ...configuration.template, sectionOrder: [] }
                        : configuration.template
                }
                sharedComponents={configuration.sharedComponents}
                sharedPresentation={configuration.rules.sharedPresentation}
            >
                {children}
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
