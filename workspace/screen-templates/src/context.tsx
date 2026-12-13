'use client';
// Input: Resolved template configuration and React children.
// Flow: Provide template settings through context; expose fallback and expansion context.
// Output: Scoped template settings for descendant components.

import { createContext, useContext, type ReactNode } from 'react';
import { templateDefaults, type ResolvedTemplate } from '@framework/configuration';
const fallback: ResolvedTemplate = Object.freeze({ ...templateDefaults, templateId: '' });
const TemplateContext = createContext<ResolvedTemplate>(fallback);
export function ScreenTemplateProvider({
    configuration,
    children,
}: {
    configuration: ResolvedTemplate;
    children: ReactNode;
}) {
    return <TemplateContext.Provider value={configuration}>{children}</TemplateContext.Provider>;
}
export function useScreenTemplate() {
    return useContext(TemplateContext);
}

/** Layout-level interaction policy; no template IDs are checked by individual sections. */
export const SectionExpansionContext = createContext(false);
