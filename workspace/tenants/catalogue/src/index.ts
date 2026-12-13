// Input: Consumer imports for the platform-context catalogue API.
// Flow: Expose existing scope and configuration helpers.
// Output: Public workspace context and configuration API.

// Server configuration entry point; browser code uses @workspace/scope and serializable snapshots.
export * from './scope.ts';
export { resolveTenantPolicy, policyCacheStats, type EffectivePolicy } from './hierarchy.ts';
export { resolvePresentation, componentCacheStats } from './component-configuration.ts';
export {
    resolveScreenTemplate,
    templateDefinitions,
    templateCacheStats,
    type TemplateScreenId,
} from './template-configuration.ts';
export {
    resolvePageConfiguration,
    resolveApplicationConfiguration,
    configurationStats,
} from './manager.ts';
