import type { CompositionOperation, CompositionRegistry } from '#framework/configuration';
export interface ProductScreenDefinition {
    readonly registry:CompositionRegistry;
    readonly requiredSections:readonly string[];
    readonly operations:readonly CompositionOperation[];
}
export interface ProductDefinition {
    readonly businessRules:{readonly coverageOptions:readonly string[]};
    readonly componentIds:readonly string[];
    readonly screens:Readonly<Record<string,ProductScreenDefinition>>;
}
