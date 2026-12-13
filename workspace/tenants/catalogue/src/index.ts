// Server configuration entry point; browser code uses @workspace/scope and serializable snapshots.
export * from './scope.ts';
export {
    resolvePresentation,
    componentCacheStats,
    resolveScreenTemplate,
    templateDefinitions,
    templateCacheStats,
    type TemplateScreenId,
} from './configuration/screen-resolver.ts';
export {
    resolveTenantPolicy,
    policyCacheStats,
    type EffectivePolicy,
    resolvePageConfiguration,
    resolveApplicationConfiguration,
    configurationStats,
} from './manager.ts';
export { mainBrand } from './configuration/main-brand.ts';
