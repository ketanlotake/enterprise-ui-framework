'use client';
import { createContext, useContext, type ReactNode } from 'react';
import {
    templateDefaults,
    type ResolvedTemplate,
    type ComposedSection,
    type DeclarativePresentationSpec,
} from '#framework/configuration/index.ts';
const fallback: ResolvedTemplate = Object.freeze({ ...templateDefaults, templateId: '' });
const TemplateContext = createContext<ResolvedTemplate>(fallback);
const emptyShared: readonly ComposedSection[] = Object.freeze([]);
const SharedContext = createContext<{
    components: readonly ComposedSection[];
    presentation?: DeclarativePresentationSpec;
}>({ components: emptyShared });
export function ScreenTemplateProvider({
    configuration,
    sharedComponents = emptyShared,
    sharedPresentation,
    children,
}: {
    configuration: ResolvedTemplate;
    sharedComponents?: readonly ComposedSection[];
    sharedPresentation?: DeclarativePresentationSpec;
    children: ReactNode;
}) {
    return (
        <TemplateContext.Provider value={configuration}>
            <SharedContext.Provider
                value={{ components: sharedComponents, presentation: sharedPresentation }}
            >
                {children}
            </SharedContext.Provider>
        </TemplateContext.Provider>
    );
}
export function useScreenTemplate() {
    return useContext(TemplateContext);
}

export function useSharedComponentConfiguration() {
    return useContext(SharedContext);
}

/** Layout-level interaction policy; no template IDs are checked by individual sections. */
export const SectionExpansionContext = createContext(false);
