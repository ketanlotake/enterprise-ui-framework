'use client';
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
export { WorkflowSection, PolicyCard, SummaryRows, ConfiguredSummary } from './WorkflowLayout';
export type { WorkflowStep, SectionIcon } from './WorkflowLayout';
export { basicTemplateIds } from './basic-pages';
export type { BasicTemplateProps } from './basic-pages';
export { ConfiguredFormTree } from './ConfiguredFormTree';
