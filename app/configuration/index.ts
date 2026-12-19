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
    resolveApplicationEntry,
    resolveApplicationScreen,
    resolveRegistrationChecks,
} from './manager.ts';
export { mainBrand } from './catalogue/main-brand.ts';
