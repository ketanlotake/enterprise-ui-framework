// Server configuration entry point; browser code uses #app/configuration/scope.ts and serializable snapshots.
export * from './scope.ts';
export {
    resolvePresentation,
    resolveScreenTemplate,
    templateDefinitions,
    type TemplateScreenId,
} from './catalogue/screen-resolver.ts';
export {
    resolveTenantPolicy,
    type EffectivePolicy,
    resolvePageConfiguration,
    resolveProcessEntry,
    resolveProcessScreen,
    resolveStageChecks,
} from './manager.ts';
export { PROCESS_IDS, isProcessId, type ProcessId } from './catalogue/process-resolver.ts';
export { mainBrand } from './catalogue/main-brand.ts';
