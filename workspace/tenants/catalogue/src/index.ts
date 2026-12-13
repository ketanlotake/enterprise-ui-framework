// Server configuration entry point; browser code uses @workspace/scope and serializable snapshots.
export * from './scope.ts';
export {
    resolvePresentation,
    resolveScreenTemplate,
    templateDefinitions,
    type TemplateScreenId,
} from './configuration/screen-resolver.ts';
export {
    resolveTenantPolicy,
    type EffectivePolicy,
    resolvePageConfiguration,
    resolveApplicationConfiguration,
    resolveApplicationEntry,
    resolveApplicationScreen,
} from './manager.ts';
export { mainBrand } from './configuration/main-brand.ts';
