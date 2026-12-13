'use client';
// Input: Consumer imports for business screen templates.
// Flow: Expose template registry, context and shared workflow/page components.
// Output: Public workspace screen-template API.

export { FormSection, LoadingState, ErrorState } from '@framework/screen-templates';
export { ScreenTemplateProvider, useScreenTemplate } from './context';
export {
    WorkflowColumns,
    WorkflowFrame,
    WorkflowActions,
    PageTemplate,
    SearchListTemplate,
    CompletionBody,
    BasicScreenTemplate,
    registeredTemplateIds,
} from './registry';
export type { TemplateSection } from './layouts';
export { WorkflowSection, PolicyCard, SummaryRows } from './WorkflowLayout';
export type { WorkflowStep, SectionIcon } from './WorkflowLayout';
export { basicTemplateIds } from './basic-pages';
export type { BasicTemplateProps } from './basic-pages';
