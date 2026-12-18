'use client';
import type { ReactNode } from 'react';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type {
    ComponentConfiguration,
    ResolvedTemplate,
    ComposedSection,
    DeclarativePresentationSpec,
} from '@framework/configuration';
import { ScreenTemplateProvider } from './context';

export type ScreenRendererProps = {
    screenId: string;
    template: ResolvedTemplate;
    components: ComponentConfiguration;
    sharedComponents: readonly ComposedSection[];
    sharedPresentation?: DeclarativePresentationSpec;
    children: ReactNode;
};

/** Bind the active layout and component settings around the screen-owned runtime. */
export function ScreenRenderer({
    screenId,
    template,
    components,
    sharedComponents,
    sharedPresentation,
    children,
}: ScreenRendererProps) {
    return (
        <ComponentConfigurationProvider screenId={screenId} configuration={components}>
            <ScreenTemplateProvider
                configuration={template}
                sharedComponents={sharedComponents}
                sharedPresentation={sharedPresentation}
            >
                {children}
            </ScreenTemplateProvider>
        </ComponentConfigurationProvider>
    );
}
