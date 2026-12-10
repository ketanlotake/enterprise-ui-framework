import type { CompositionOperation, CompositionRegistry } from '#framework/configuration';
export type CompositionScreenId='A101'|'A102';
export interface ProductScreenDefinition {
    readonly registry:CompositionRegistry;
    readonly requiredSections:readonly string[];
    readonly operations:readonly CompositionOperation[];
}
export interface ProductDefinition {
    readonly businessRules:{readonly coverageOptions:readonly string[]};
    readonly componentIds:readonly string[];
    readonly screens:Readonly<Record<CompositionScreenId,ProductScreenDefinition>>;
}
